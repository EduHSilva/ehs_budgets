<script setup lang="ts">
import type {
  ConnectAccountStatus,
  FinanceAccountOption,
  FinanceSettings,
  IncomeCategoryOption
} from '~/utils/types'
import { getApiErrorMessage, getApiErrorStatus } from '~/utils/apiFetch'

definePageMeta({ layout: 'app' })

type ConnectAction = 'onboarding' | 'dashboard'

const { t, locale } = useI18n()
const toast = useToast()
const route = useRoute()
const router = useRouter()
const { $paymentsService, $budgetService } = useNuxtApp()

const connect = ref<ConnectAccountStatus | null>(null)
const connectLoading = ref(true)
const connectError = ref('')
const connectAction = ref<ConnectAction | null>(null)

const finance = ref<FinanceSettings | null>(null)
const financeLoading = ref(true)
const financeError = ref('')
const financeSaving = ref(false)
const financeForm = reactive<{
  syncEnabled: boolean
  accountId: string | undefined
  categoryId: string | undefined
}>({
  syncEnabled: false,
  accountId: undefined,
  categoryId: undefined
})

const accounts = ref<FinanceAccountOption[]>([])
const categories = ref<IncomeCategoryOption[]>([])
const optionsLoading = ref(false)
const optionsError = ref('')
const creatingAccount = ref(false)
const showCreateAccount = ref(false)
const newAccountName = ref('')

const numberLocale = computed(() => locale.value === 'en' ? 'en-US' : 'pt-BR')

const feePercentLabel = computed(() => {
  const value = Number(connect.value?.cardFeePercent ?? 0)
  return `${new Intl.NumberFormat(numberLocale.value, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(value)}%`
})

const feeFixedLabel = computed(() =>
  formatCurrency(Number(connect.value?.cardFeeFixedCents ?? 0) / 100)
)

const connectStatus = computed(() => {
  if (!connect.value) {
    return { label: t('paymentsSettings.connect.statusUnavailable'), color: 'neutral' as const }
  }
  if (connect.value.ready) {
    return { label: t('paymentsSettings.connect.statusReady'), color: 'success' as const }
  }
  if (connect.value.accountExists) {
    return { label: t('paymentsSettings.connect.statusPending'), color: 'warning' as const }
  }
  return { label: t('paymentsSettings.connect.statusNotConfigured'), color: 'neutral' as const }
})

const connectDescription = computed(() => {
  if (!connect.value) return ''
  if (connect.value.ready) return t('paymentsSettings.connect.readyDescription')
  if (connect.value.accountExists) return t('paymentsSettings.connect.pendingDescription')
  return t('paymentsSettings.connect.notConfiguredDescription')
})

const pendingRequirementsCount = computed(() => connect.value?.requirementsDue?.length ?? 0)

const accountItems = computed(() => accounts.value.map(account => ({
  label: account.currency && account.currency !== 'BRL'
    ? `${account.name} (${account.currency})`
    : account.name,
  value: account.id
})))

const categoryItems = computed(() => categories.value.map(category => ({
  label: category.title,
  value: category.id
})))

const hasFinanceChanges = computed(() => {
  if (!finance.value) return false
  return financeForm.syncEnabled !== finance.value.syncEnabled
    || (financeForm.accountId || null) !== (finance.value.accountId || null)
    || (financeForm.categoryId || null) !== (finance.value.categoryId || null)
})

const refreshing = computed(() =>
  connectLoading.value || financeLoading.value || optionsLoading.value
)

function errorMessage(error: unknown, fallbackKey: string) {
  const status = getApiErrorStatus(error)
  if (!status || status >= 500) return t(fallbackKey)
  return getApiErrorMessage(error, t(fallbackKey))
}

async function loadConnect() {
  connectLoading.value = true
  connectError.value = ''
  try {
    connect.value = await $paymentsService.getConnectAccount()
  } catch (error) {
    console.error(error)
    connectError.value = errorMessage(error, 'paymentsSettings.connect.loadError')
  } finally {
    connectLoading.value = false
  }
}

async function startConnectAction(action: ConnectAction) {
  if (connectAction.value) return
  connectAction.value = action
  try {
    const response = action === 'onboarding'
      ? await $paymentsService.startConnectOnboarding()
      : await $paymentsService.openConnectDashboard()

    if (!response?.url) {
      throw new Error('URL de redirecionamento ausente')
    }
    if (import.meta.client) {
      window.location.assign(response.url)
    }
  } catch (error) {
    console.error(error)
    connectAction.value = null
    toast.add({
      title: t('attention'),
      description: errorMessage(
        error,
        action === 'onboarding'
          ? 'paymentsSettings.connect.onboardingError'
          : 'paymentsSettings.connect.dashboardError'
      ),
      icon: 'i-lucide-alert-triangle',
      color: 'error'
    })
  }
}

async function loadFinanceOptions() {
  optionsLoading.value = true
  optionsError.value = ''
  try {
    const [accountsResponse, categoriesResponse] = await Promise.all([
      $budgetService.listFinanceAccounts(),
      $budgetService.listFinanceCategories()
    ])
    accounts.value = accountsResponse.data ?? []
    categories.value = categoriesResponse.data ?? []
  } catch (error) {
    console.error(error)
    if (getApiErrorStatus(error) === 402) {
      if (finance.value) {
        finance.value = { ...finance.value, planActive: false }
      }
      return
    }
    optionsError.value = errorMessage(error, 'paymentsSettings.finance.optionsError')
  } finally {
    optionsLoading.value = false
  }
}

async function loadFinance() {
  financeLoading.value = true
  financeError.value = ''
  try {
    const { data } = await $budgetService.getFinanceSettings()
    finance.value = data
    financeForm.syncEnabled = data.syncEnabled
    financeForm.accountId = data.accountId || undefined
    financeForm.categoryId = data.categoryId || undefined

    if (data.planActive) {
      await loadFinanceOptions()
    } else {
      accounts.value = []
      categories.value = []
    }
  } catch (error) {
    console.error(error)
    financeError.value = errorMessage(error, 'paymentsSettings.finance.loadError')
  } finally {
    financeLoading.value = false
  }
}

function openCreateAccount() {
  showCreateAccount.value = true
}

function cancelCreateAccount() {
  if (creatingAccount.value) return
  showCreateAccount.value = false
  newAccountName.value = ''
}

async function createPjAccount() {
  const name = newAccountName.value.trim()
  if (!name || creatingAccount.value) return

  creatingAccount.value = true
  try {
    const { data } = await $budgetService.createFinanceAccount(name)
    accounts.value = [...accounts.value.filter(account => account.id !== data.id), data]
    financeForm.accountId = data.id
    showCreateAccount.value = false
    newAccountName.value = ''

    toast.add({
      title: t('success'),
      description: t('paymentsSettings.finance.accountCreated'),
      icon: 'i-lucide-check-circle-2',
      color: 'success'
    })
  } catch (error) {
    console.error(error)
    if (getApiErrorStatus(error) === 402 && finance.value) {
      finance.value = { ...finance.value, planActive: false }
    }
    toast.add({
      title: t('attention'),
      description: errorMessage(error, 'paymentsSettings.finance.createAccountError'),
      icon: 'i-lucide-alert-triangle',
      color: 'error'
    })
  } finally {
    creatingAccount.value = false
  }
}

async function saveFinanceSettings() {
  if (!finance.value || financeSaving.value) return

  if (financeForm.syncEnabled && (!financeForm.accountId || !financeForm.categoryId)) {
    toast.add({
      title: t('attention'),
      description: t('paymentsSettings.finance.selectRequired'),
      icon: 'i-lucide-alert-triangle',
      color: 'warning'
    })
    return
  }

  financeSaving.value = true
  try {
    const { data } = await $budgetService.updateFinanceSettings({
      syncEnabled: financeForm.syncEnabled,
      accountId: financeForm.accountId || null,
      categoryId: financeForm.categoryId || null
    })

    finance.value = data
    financeForm.syncEnabled = data.syncEnabled
    financeForm.accountId = data.accountId || undefined
    financeForm.categoryId = data.categoryId || undefined

    toast.add({
      title: t('success'),
      description: t('paymentsSettings.finance.saved'),
      icon: 'i-lucide-check-circle-2',
      color: 'success'
    })
  } catch (error) {
    console.error(error)
    if (getApiErrorStatus(error) === 402 && finance.value) {
      finance.value = { ...finance.value, planActive: false }
    }
    toast.add({
      title: t('attention'),
      description: errorMessage(error, 'errors.saveError'),
      icon: 'i-lucide-alert-triangle',
      color: 'error'
    })
  } finally {
    financeSaving.value = false
  }
}

async function refreshAll() {
  if (refreshing.value) return
  await Promise.all([loadConnect(), loadFinance()])
}

async function handleConnectQuery() {
  const value = route.query.connect
  if (value !== 'return' && value !== 'refresh') return

  if (!connectError.value) {
    if (value === 'return') {
      const ready = connect.value?.ready === true
      toast.add({
        title: ready ? t('success') : t('attention'),
        description: ready
          ? t('paymentsSettings.connect.returnReady')
          : t('paymentsSettings.connect.returnPending'),
        icon: ready ? 'i-lucide-check-circle-2' : 'i-lucide-info',
        color: ready ? 'success' : 'neutral'
      })
    } else {
      toast.add({
        title: t('attention'),
        description: t('paymentsSettings.connect.refreshHint'),
        icon: 'i-lucide-refresh-cw',
        color: 'primary'
      })
    }
  }

  const query = { ...route.query }
  delete query.connect
  await router.replace({ path: route.path, query })
}

onMounted(async () => {
  connectAction.value = null
  await Promise.all([loadConnect(), loadFinance()])
  await handleConnectQuery()
})
</script>

<template>
  <div>
    <PageHeader
      :title="$t('paymentsSettings.title')"
      :description="$t('paymentsSettings.description')"
    >
      <template #actions>
        <UButton
          icon="i-lucide-refresh-cw"
          color="neutral"
          variant="outline"
          :aria-label="$t('common.refresh')"
          :loading="refreshing"
          @click="refreshAll"
        />
      </template>
    </PageHeader>

    <div class="space-y-6">
      <UCard>
        <template #header>
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div class="min-w-0">
              <h2 class="ehs-section-title">
                {{ $t('paymentsSettings.connect.title') }}
              </h2>
              <p class="mt-1 text-sm text-muted">
                {{ $t('paymentsSettings.connect.description') }}
              </p>
            </div>
            <UBadge
              :color="connectStatus.color"
              variant="subtle"
            >
              {{ connectStatus.label }}
            </UBadge>
          </div>
        </template>

        <div
          v-if="connectLoading"
          class="flex items-center justify-center gap-2 py-10 text-sm text-muted"
        >
          <UIcon
            name="i-lucide-loader-circle"
            class="size-5 animate-spin"
          />
          {{ $t('paymentsSettings.connect.loading') }}
        </div>

        <div
          v-else-if="connectError"
          class="flex flex-col gap-3 rounded-xl border border-error/30 bg-error/5 p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div class="flex items-start gap-3">
            <UIcon
              name="i-lucide-alert-triangle"
              class="mt-0.5 size-5 shrink-0 text-error"
            />
            <p class="text-sm text-muted">
              {{ connectError }}
            </p>
          </div>
          <UButton
            icon="i-lucide-refresh-cw"
            size="sm"
            color="neutral"
            variant="outline"
            :label="$t('common.refresh')"
            :loading="connectLoading"
            @click="loadConnect"
          />
        </div>

        <div
          v-else-if="connect"
          class="space-y-5"
        >
          <div class="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
            <div class="min-w-0 space-y-3">
              <p class="text-sm text-muted">
                {{ connectDescription }}
              </p>

              <div
                v-if="connect.accountExists"
                class="flex flex-wrap gap-2"
              >
                <UBadge
                  :color="connect.chargesEnabled ? 'success' : 'neutral'"
                  variant="subtle"
                >
                  {{ $t('paymentsSettings.connect.charges') }}:
                  {{ connect.chargesEnabled ? $t('paymentsSettings.connect.enabled') : $t('paymentsSettings.connect.disabled') }}
                </UBadge>
                <UBadge
                  :color="connect.payoutsEnabled ? 'success' : 'neutral'"
                  variant="subtle"
                >
                  {{ $t('paymentsSettings.connect.payouts') }}:
                  {{ connect.payoutsEnabled ? $t('paymentsSettings.connect.enabled') : $t('paymentsSettings.connect.disabled') }}
                </UBadge>
              </div>

              <dl
                v-if="connect.accountExists && (connect.country || pendingRequirementsCount > 0 || connect.disabledReason)"
                class="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted"
              >
                <div
                  v-if="connect.country"
                  class="flex gap-1"
                >
                  <dt class="font-medium">
                    {{ $t('paymentsSettings.connect.countryLabel') }}:
                  </dt>
                  <dd>{{ connect.country }}</dd>
                </div>
                <div
                  v-if="pendingRequirementsCount > 0"
                  class="flex gap-1"
                >
                  <dt class="font-medium">
                    {{ $t('paymentsSettings.connect.requirementsLabel') }}:
                  </dt>
                  <dd>{{ pendingRequirementsCount }}</dd>
                </div>
                <div
                  v-if="connect.disabledReason"
                  class="flex gap-1"
                >
                  <dt class="font-medium">
                    {{ $t('paymentsSettings.connect.reasonLabel') }}:
                  </dt>
                  <dd>{{ connect.disabledReason }}</dd>
                </div>
              </dl>

              <div
                v-if="connect.accountExists && !connect.ready"
                class="rounded-xl border border-warning/30 bg-warning/5 p-4"
              >
                <div class="flex items-start gap-3">
                  <UIcon
                    name="i-lucide-clock-alert"
                    class="mt-0.5 size-5 shrink-0 text-warning"
                  />
                  <div class="min-w-0">
                    <p class="text-sm font-semibold">
                      {{ $t('paymentsSettings.connect.pendingTitle') }}
                    </p>
                    <p class="mt-1 text-sm text-muted">
                      {{ pendingRequirementsCount > 0
                        ? $t('paymentsSettings.connect.pendingRequirements')
                        : $t('paymentsSettings.connect.pendingGeneric') }}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div class="flex shrink-0 flex-wrap gap-2 md:flex-col">
              <UButton
                v-if="!connect.ready"
                icon="i-lucide-external-link"
                :label="connect.accountExists
                  ? $t('paymentsSettings.connect.continueOnboarding')
                  : $t('paymentsSettings.connect.startOnboarding')"
                :loading="connectAction === 'onboarding'"
                :disabled="connectAction !== null && connectAction !== 'onboarding'"
                @click="startConnectAction('onboarding')"
              />
              <UButton
                v-else
                icon="i-lucide-external-link"
                color="neutral"
                variant="outline"
                :label="$t('paymentsSettings.connect.openDashboard')"
                :loading="connectAction === 'dashboard'"
                :disabled="connectAction !== null && connectAction !== 'dashboard'"
                @click="startConnectAction('dashboard')"
              />
              <UButton
                icon="i-lucide-refresh-cw"
                color="neutral"
                variant="ghost"
                :label="$t('common.refresh')"
                :loading="connectLoading"
                :disabled="connectAction !== null"
                @click="loadConnect"
              />
            </div>
          </div>

          <div class="ehs-card-soft p-4">
            <div class="flex items-start gap-3">
              <span class="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <UIcon
                  name="i-lucide-percent"
                  class="size-5"
                />
              </span>
              <div class="min-w-0">
                <p class="text-sm font-semibold">
                  {{ $t('paymentsSettings.fee.title') }}
                </p>
                <p class="mt-1 text-sm text-muted">
                  {{ $t('paymentsSettings.fee.description', {
                    percent: feePercentLabel,
                    fixed: feeFixedLabel
                  }) }}
                </p>
                <p class="mt-1 text-xs text-muted">
                  {{ $t('paymentsSettings.fee.methods') }}
                </p>
              </div>
            </div>
          </div>
        </div>
      </UCard>

      <UCard>
        <template #header>
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div class="min-w-0">
              <h2 class="ehs-section-title">
                {{ $t('paymentsSettings.finance.title') }}
              </h2>
              <p class="mt-1 text-sm text-muted">
                {{ $t('paymentsSettings.finance.description') }}
              </p>
            </div>
            <UBadge
              v-if="finance"
              :color="finance.planActive ? 'success' : 'warning'"
              variant="subtle"
            >
              {{ finance.planActive
                ? $t('paymentsSettings.finance.planActive')
                : $t('paymentsSettings.finance.planLocked') }}
            </UBadge>
          </div>
        </template>

        <div
          v-if="financeLoading"
          class="flex items-center justify-center gap-2 py-10 text-sm text-muted"
        >
          <UIcon
            name="i-lucide-loader-circle"
            class="size-5 animate-spin"
          />
          {{ $t('paymentsSettings.finance.loading') }}
        </div>

        <div
          v-else-if="financeError"
          class="flex flex-col gap-3 rounded-xl border border-error/30 bg-error/5 p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div class="flex items-start gap-3">
            <UIcon
              name="i-lucide-alert-triangle"
              class="mt-0.5 size-5 shrink-0 text-error"
            />
            <p class="text-sm text-muted">
              {{ financeError }}
            </p>
          </div>
          <UButton
            icon="i-lucide-refresh-cw"
            size="sm"
            color="neutral"
            variant="outline"
            :label="$t('common.refresh')"
            :loading="financeLoading"
            @click="loadFinance"
          />
        </div>

        <template v-else-if="finance">
          <div
            v-if="!finance.planActive"
            class="rounded-xl border border-warning/30 bg-warning/5 p-4"
          >
            <div class="flex items-start gap-3">
              <UIcon
                name="i-lucide-lock"
                class="mt-0.5 size-5 shrink-0 text-warning"
              />
              <div class="min-w-0">
                <p class="text-sm font-semibold">
                  {{ $t('paymentsSettings.finance.lockedTitle') }}
                </p>
                <p class="mt-1 text-sm text-muted">
                  {{ $t('paymentsSettings.finance.lockedDescription') }}
                </p>
              </div>
            </div>
          </div>

          <div
            v-else
            class="space-y-5"
          >
            <div class="flex flex-col gap-3 rounded-xl border border-default p-4 sm:flex-row sm:items-center sm:justify-between">
              <div class="min-w-0">
                <p class="text-sm font-medium">
                  {{ $t('paymentsSettings.finance.syncLabel') }}
                </p>
                <p class="mt-0.5 text-sm text-muted">
                  {{ $t('paymentsSettings.finance.syncHint') }}
                </p>
              </div>
              <USwitch
                v-model="financeForm.syncEnabled"
                :disabled="financeSaving"
              />
            </div>

            <div
              v-if="optionsError"
              class="flex flex-col gap-3 rounded-xl border border-error/30 bg-error/5 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div class="flex items-start gap-3">
                <UIcon
                  name="i-lucide-alert-triangle"
                  class="mt-0.5 size-5 shrink-0 text-error"
                />
                <p class="text-sm text-muted">
                  {{ optionsError }}
                </p>
              </div>
              <UButton
                icon="i-lucide-refresh-cw"
                size="sm"
                color="neutral"
                variant="outline"
                :label="$t('common.refresh')"
                :loading="optionsLoading"
                @click="loadFinanceOptions"
              />
            </div>

            <div
              v-else
              class="grid gap-5 md:grid-cols-2"
            >
              <div class="space-y-2">
                <USelectMenu
                  v-model="financeForm.accountId"
                  :items="accountItems"
                  value-key="value"
                  :label="$t('paymentsSettings.finance.accountLabel')"
                  :placeholder="$t('paymentsSettings.finance.accountPlaceholder')"
                  :disabled="optionsLoading || financeSaving"
                  class="w-full"
                />
                <p class="text-xs text-muted">
                  {{ accounts.length
                    ? $t('paymentsSettings.finance.accountHelp')
                    : $t('paymentsSettings.finance.noAccounts') }}
                </p>

                <div
                  v-if="!showCreateAccount"
                  class="pt-1"
                >
                  <UButton
                    size="xs"
                    icon="i-lucide-plus"
                    color="neutral"
                    variant="soft"
                    :label="$t('paymentsSettings.finance.createAccount')"
                    :disabled="optionsLoading || financeSaving"
                    @click="openCreateAccount"
                  />
                </div>

                <div
                  v-else
                  class="flex flex-col gap-2 pt-1 sm:flex-row"
                >
                  <UInput
                    v-model="newAccountName"
                    :placeholder="$t('paymentsSettings.finance.accountNamePlaceholder')"
                    maxlength="120"
                    :disabled="creatingAccount"
                    class="flex-1"
                    @keyup.enter="createPjAccount"
                  />
                  <div class="flex gap-2">
                    <UButton
                      size="sm"
                      icon="i-lucide-check"
                      :label="$t('save')"
                      :loading="creatingAccount"
                      :disabled="!newAccountName.trim()"
                      @click="createPjAccount"
                    />
                    <UButton
                      size="sm"
                      color="neutral"
                      variant="ghost"
                      :label="$t('cancel')"
                      :disabled="creatingAccount"
                      @click="cancelCreateAccount"
                    />
                  </div>
                </div>
              </div>

              <div class="space-y-2">
                <USelectMenu
                  v-model="financeForm.categoryId"
                  :items="categoryItems"
                  value-key="value"
                  :label="$t('paymentsSettings.finance.categoryLabel')"
                  :placeholder="$t('paymentsSettings.finance.categoryPlaceholder')"
                  :disabled="optionsLoading || financeSaving"
                  class="w-full"
                />
                <p class="text-xs text-muted">
                  {{ categories.length
                    ? $t('paymentsSettings.finance.categoryHelp')
                    : $t('paymentsSettings.finance.noCategories') }}
                </p>
              </div>
            </div>

            <div class="flex justify-end border-t border-default pt-4">
              <UButton
                icon="i-lucide-save"
                :label="$t('paymentsSettings.finance.save')"
                :loading="financeSaving"
                :disabled="optionsLoading || !hasFinanceChanges"
                @click="saveFinanceSettings"
              />
            </div>
          </div>
        </template>
      </UCard>
    </div>
  </div>
</template>
