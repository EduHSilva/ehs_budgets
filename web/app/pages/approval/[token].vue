<script setup lang="ts">
import PaymentStatusBadge from '~/components/PaymentStatusBadge.vue'
import type { Budget, PaymentStatus } from '~/utils/types'
import { buildBudgetPdf, getBudgetPdfFileName } from '~/utils/budgetPdf'

const route = useRoute()
const { $budgetService } = useNuxtApp()
const toast = useToast()

const token = String(route.params.token || '')
const budget = ref<Budget | null>(null)
const loading = ref(true)
const loadFailed = ref(false)
const linkExpired = ref(false)
const deciding = ref(false)
const refreshing = ref(false)
const exportingPdf = ref(false)

function getErrorStatus(e: unknown) {
  const error = e as { statusCode?: number, status?: number, response?: { status?: number } }
  return error?.statusCode ?? error?.response?.status ?? error?.status
}

async function loadBudget() {
  try {
    const { data } = await $budgetService.findPublic(token)
    budget.value = data
  } catch (e) {
    console.error(e)
    if (getErrorStatus(e) === 410) {
      linkExpired.value = true
    } else {
      loadFailed.value = true
    }
  } finally {
    loading.value = false
  }
}

async function refreshBudget(silent = true) {
  if (refreshing.value || loadFailed.value || linkExpired.value) return
  refreshing.value = true
  try {
    const { data } = await $budgetService.findPublic(token)
    budget.value = data
  } catch (e) {
    console.error(e)
    if (getErrorStatus(e) === 410) {
      linkExpired.value = true
      budget.value = null
      return
    }
    if (!silent) {
      toast.add({
        title: $t('attention'),
        description: $t('payment.refreshError'),
        icon: 'i-lucide-alert-triangle',
        color: 'error'
      })
    }
  } finally {
    refreshing.value = false
  }
}

function handleFocus() {
  refreshBudget()
}

function handleVisibilityChange() {
  if (document.visibilityState === 'visible') {
    refreshBudget()
  }
}

onMounted(() => {
  loadBudget()
  window.addEventListener('focus', handleFocus)
  document.addEventListener('visibilitychange', handleVisibilityChange)
})

onBeforeUnmount(() => {
  window.removeEventListener('focus', handleFocus)
  document.removeEventListener('visibilitychange', handleVisibilityChange)
})

type BadgeColor = 'warning' | 'info' | 'success' | 'neutral' | 'error'

const statusColors: Record<string, BadgeColor> = {
  DRAFT: 'warning',
  SEND: 'info',
  WAITING: 'warning',
  APPROVED: 'success',
  WORKING: 'neutral',
  DONE: 'success',
  CANCEL: 'error',
  DENY: 'error',
  DELETED: 'error'
}

function statusLabel(value?: string) {
  switch (value) {
    case 'DRAFT': return $t('budget.draft')
    case 'SEND': return $t('budget.send')
    case 'WAITING': return $t('budget.waiting')
    case 'APPROVED': return $t('budget.approved')
    case 'WORKING': return $t('budget.working')
    case 'DONE': return $t('budget.done')
    case 'CANCEL': return $t('budget.cancel')
    case 'DENY': return $t('budget.deny')
    default: return value || '-'
  }
}

function getStatusColor(value?: string): BadgeColor {
  return (value && statusColors[value]) || 'neutral'
}

function itemTotal(quantity: number, price: number) {
  return quantity * price
}

const subtotal = computed(() =>
  (budget.value?.items ?? []).reduce((acc, item) => acc + itemTotal(item.quantity, item.price), 0)
)

// O cliente só decide enquanto o orçamento está aguardando (SEND é legado).
const canDecide = computed(() => ['WAITING', 'SEND'].includes(budget.value?.status || ''))
const decisionNotice = computed(() => {
  if (budget.value?.status === 'APPROVED') return $t('approval.approvedNotice')
  if (budget.value?.status === 'DENY') return $t('approval.deniedNotice')
  return $t('approval.closedNotice')
})

const paymentStatus = computed<PaymentStatus>(() => budget.value?.paymentStatus || 'NONE')
const isPaid = computed(() => paymentStatus.value === 'PAID')
const canPay = computed(() =>
  !!budget.value?.paymentUrl && ['NONE', 'PENDING'].includes(paymentStatus.value)
)
const showPaymentSection = computed(() => {
  const status = budget.value?.status || ''
  return isPaid.value
    || paymentStatus.value !== 'NONE'
    || ['APPROVED', 'WORKING'].includes(status)
})
const paidConfirmationAmount = computed(() => {
  const cents = budget.value?.paymentAmountCents
  if (typeof cents === 'number' && cents > 0) return cents / 100
  return budget.value?.total ?? subtotal.value
})

const paidAtLabel = computed(() => {
  if (!budget.value?.paidAt) return ''
  const date = new Date(budget.value.paidAt)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'short', timeStyle: 'short' }).format(date)
})

const publicFeeAmount = computed(() => {
  if (!canPay.value) return 0
  const cents = budget.value?.paymentFeeAmountCents
  return typeof cents === 'number' ? cents / 100 : 0
})

const publicTotalAmount = computed(() => {
  const cents = budget.value?.paymentAmountCents
  if (typeof cents === 'number') return cents / 100
  return budget.value?.total ?? subtotal.value
})

function goToPayment() {
  if (budget.value?.paymentUrl && import.meta.client) {
    window.location.href = budget.value.paymentUrl
  }
}

async function handleGeneratePdf() {
  if (!budget.value) return
  exportingPdf.value = true
  try {
    const pdf = await buildBudgetPdf({
      budget: budget.value,
      budgetId: budget.value.id || 'orcamento',
      t: $t,
      approvalUrl: import.meta.client ? window.location.href : undefined,
      paymentUrl: budget.value.paymentUrl || undefined
    })
    pdf.save(getBudgetPdfFileName(budget.value, budget.value.id || 'orcamento'))
    toast.add({
      title: $t('success'),
      description: $t('budget.pdfGenerated'),
      icon: 'i-lucide-file-down',
      color: 'success'
    })
  } catch (e) {
    console.error(e)
    toast.add({
      title: $t('attention'),
      description: $t('budget.pdfError'),
      icon: 'i-lucide-alert-triangle',
      color: 'error'
    })
  } finally {
    exportingPdf.value = false
  }
}

async function decide(status: 'APPROVED' | 'DENY') {
  deciding.value = true
  try {
    const { data } = await $budgetService.decidePublic(token, status)
    budget.value = { ...budget.value, ...data }

    toast.add({
      title: $t('success'),
      description: status === 'APPROVED'
        ? $t('approval.approveSuccess')
        : $t('approval.denySuccess'),
      icon: status === 'APPROVED' ? 'i-lucide-check-circle-2' : 'i-lucide-x-circle',
      color: status === 'APPROVED' ? 'success' : 'error'
    })
  } catch (e) {
    console.error(e)
    if (getErrorStatus(e) === 410) {
      linkExpired.value = true
      budget.value = null
      return
    }
    toast.add({
      title: $t('attention'),
      description: $t('approval.decisionError'),
      icon: 'i-lucide-alert-triangle',
      color: 'error'
    })
  } finally {
    deciding.value = false
  }
}
</script>

<template>
  <div class="mx-auto w-full max-w-4xl px-4 py-6 md:py-10">
    <div
      v-if="loading"
      class="ehs-card flex items-center justify-center gap-3 p-10 text-sm text-muted"
    >
      <UIcon
        name="i-lucide-loader-circle"
        class="size-5 animate-spin"
      />
      {{ $t('approval.loading') }}
    </div>

    <div
      v-else-if="loadFailed || linkExpired || !budget"
      class="ehs-card p-8 text-center md:p-12"
    >
      <div class="mx-auto flex size-12 items-center justify-center rounded-full bg-elevated">
        <UIcon
          :name="linkExpired ? 'i-lucide-clock-alert' : 'i-lucide-link-2-off'"
          class="size-6 text-muted"
        />
      </div>
      <h1 class="mt-4 ehs-page-title">
        {{ linkExpired ? $t('approval.expiredTitle') : $t('approval.invalidTitle') }}
      </h1>
      <p class="mx-auto mt-2 max-w-md text-sm text-muted">
        {{ linkExpired ? $t('approval.expiredDescription') : $t('approval.invalidDescription') }}
      </p>
    </div>

    <template v-else>
      <section class="ehs-card p-5 md:p-8">
        <div class="flex flex-wrap items-start justify-between gap-4 border-b border-default pb-5">
          <div class="min-w-0">
            <p class="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
              {{ $t('approval.badge') }}
            </p>
            <h1 class="mt-2 ehs-page-title">
              {{ budget.title }}
            </h1>
            <p class="mt-1 text-sm text-muted">
              {{ budget.clientName || budget.client }}
            </p>
          </div>

          <div class="text-left text-sm sm:text-right">
            <UBadge
              :color="getStatusColor(budget.status)"
              variant="subtle"
            >
              {{ statusLabel(budget.status) }}
            </UBadge>
            <p class="mt-2 text-muted">
              {{ $t('budget.validate') }}: {{ budget.validate ?? 0 }} {{ $t('budget.validForDays') }}
            </p>
            <UButton
              class="mt-3"
              icon="i-lucide-file-down"
              color="neutral"
              variant="outline"
              :label="$t('budget.generatePdf')"
              :loading="exportingPdf"
              @click="handleGeneratePdf"
            />
          </div>
        </div>

        <div
          v-if="canDecide"
          class="mt-5 rounded-xl border border-primary/20 bg-primary/5 p-4 md:p-5"
        >
          <p class="font-heading text-lg font-semibold">
            {{ $t('approval.title') }}
          </p>
          <p class="mt-1 text-sm text-muted">
            {{ $t('approval.subtitle') }}
          </p>

          <div class="mt-4 grid gap-2 sm:flex sm:flex-wrap">
            <UButton
              icon="i-lucide-check"
              :label="$t('approval.approve')"
              :loading="deciding"
              class="justify-center"
              @click="decide('APPROVED')"
            />
            <UButton
              icon="i-lucide-x"
              color="error"
              variant="outline"
              :label="$t('approval.deny')"
              :disabled="deciding"
              class="justify-center"
              @click="decide('DENY')"
            />
          </div>
        </div>

        <div
          v-else
          class="mt-5 flex items-start gap-3 rounded-xl border border-default bg-elevated/40 p-4"
        >
          <UIcon
            :name="budget.status === 'APPROVED' ? 'i-lucide-check-circle-2' : budget.status === 'DENY' ? 'i-lucide-x-circle' : 'i-lucide-info'"
            class="mt-0.5 size-5 shrink-0"
            :class="budget.status === 'APPROVED' ? 'text-success' : budget.status === 'DENY' ? 'text-error' : 'text-muted'"
          />
          <p class="text-sm">
            {{ decisionNotice }}
          </p>
        </div>
      </section>

      <section
        v-if="showPaymentSection"
        class="ehs-card mt-4 p-5 md:p-8"
      >
        <div class="flex flex-wrap items-start justify-between gap-4">
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2">
              <h2 class="ehs-section-title">
                {{ $t('payment.title') }}
              </h2>
              <PaymentStatusBadge
                :status="paymentStatus"
                :show-none="true"
              />
            </div>

            <p
              v-if="isPaid"
              class="mt-2 text-sm text-muted"
            >
              {{ $t('payment.paidConfirmation', { total: formatCurrency(paidConfirmationAmount) }) }}
            </p>
            <p
              v-else-if="canPay"
              class="mt-2 text-sm text-muted"
            >
              {{ $t('payment.publicHint') }}
            </p>
            <p
              v-else-if="['CANCELED', 'EXPIRED'].includes(paymentStatus)"
              class="mt-2 text-sm text-muted"
            >
              {{ $t('payment.linkUnavailable') }}
            </p>
            <p
              v-else
              class="mt-2 text-sm text-muted"
            >
              {{ $t('payment.awaitingLink') }}
            </p>

            <p
              v-if="canPay && publicFeeAmount > 0"
              class="mt-1 text-sm text-muted"
            >
              {{ $t('payment.publicFeeHint', {
                fee: formatCurrency(publicFeeAmount),
                total: formatCurrency(publicTotalAmount)
              }) }}
            </p>

            <p
              v-if="isPaid && paidAtLabel"
              class="mt-1 text-sm font-medium text-success"
            >
              {{ $t('payment.paidAtLabel') }}: {{ paidAtLabel }}
            </p>
          </div>

          <div class="flex shrink-0 flex-wrap gap-2">
            <UButton
              v-if="canPay"
              icon="i-lucide-credit-card"
              :label="$t('payment.payNow')"
              @click="goToPayment"
            />
            <UButton
              v-if="!isPaid"
              icon="i-lucide-refresh-cw"
              color="neutral"
              variant="outline"
              :label="$t('payment.refreshStatus')"
              :loading="refreshing"
              @click="refreshBudget(false)"
            />
          </div>
        </div>
      </section>

      <section class="ehs-card mt-4 p-5 md:p-8">
        <h2 class="ehs-section-title">
          {{ $t('budget.previewTitle') }}
        </h2>

        <p
          v-if="budget.description"
          class="mt-3 whitespace-pre-line text-sm text-muted"
        >
          {{ budget.description }}
        </p>

        <div
          v-if="!budget.items?.length"
          class="ehs-empty mt-4 p-4 text-sm"
        >
          {{ $t('budget.noItems') }}
        </div>

        <div
          v-else
          class="mt-4 overflow-x-auto"
        >
          <table class="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr class="border-b border-default">
                <th class="py-2 pr-3 font-semibold">
                  {{ $t('budget.itemName') }}
                </th>
                <th class="py-2 pr-3 font-semibold">
                  {{ $t('budget.itemDescription') }}
                </th>
                <th class="py-2 pr-3 text-right font-semibold">
                  {{ $t('budget.quantity') }}
                </th>
                <th class="py-2 pr-3 text-right font-semibold">
                  {{ $t('budget.price') }}
                </th>
                <th class="py-2 text-right font-semibold">
                  {{ $t('budget.total') }}
                </th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="(item, index) in budget.items"
                :key="`${item.name}-${index}`"
                class="border-b border-default/60"
              >
                <td class="py-3 pr-3 font-medium">
                  {{ item.name }}
                </td>
                <td class="py-3 pr-3 text-muted">
                  {{ item.description }}
                </td>
                <td class="py-3 pr-3 text-right">
                  {{ item.quantity }}
                </td>
                <td class="py-3 pr-3 text-right">
                  {{ formatCurrency(item.price) }}
                </td>
                <td class="py-3 text-right font-semibold">
                  {{ formatCurrency(itemTotal(item.quantity, item.price)) }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="mt-4 flex items-center justify-between border-t border-default pt-4">
          <span class="font-semibold">{{ $t('budget.total') }}</span>
          <span class="text-xl font-bold">
            {{ formatCurrency(budget.total ?? subtotal) }}
          </span>
        </div>
      </section>

      <div class="mt-4 grid gap-4 md:grid-cols-2">
        <UCard>
          <template #header>
            <h2 class="ehs-section-title">
              {{ $t('budget.terms') }}
            </h2>
          </template>

          <p class="whitespace-pre-line text-sm text-muted">
            {{ budget.terms || $t('budget.noTerms') }}
          </p>
        </UCard>

        <UCard>
          <template #header>
            <h2 class="ehs-section-title">
              {{ $t('budget.observations') }}
            </h2>
          </template>

          <p class="whitespace-pre-line text-sm text-muted">
            {{ budget.observations || $t('budget.noObservations') }}
          </p>
        </UCard>
      </div>
    </template>
  </div>
</template>
