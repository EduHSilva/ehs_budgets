<script setup lang="ts">
import { NuxtLink } from '#components'
import PaymentStatusBadge from '~/components/PaymentStatusBadge.vue'
import ClientModal from '~/components/modais/ClientModal.vue'
import BudgetModal from '~/components/modais/BudgetModal.vue'

definePageMeta({ layout: 'app' })

const clientModalRef = ref<InstanceType<typeof ClientModal> | null>(null)
const budgetModalRef = ref<InstanceType<typeof BudgetModal> | null>(null)

function openClientModal() {
  clientModalRef.value?.openModal()
}

function openBudgetModal() {
  budgetModalRef.value?.openModal()
}

const { $dashboardService } = useNuxtApp()
const { data, refresh, pending } = await useAsyncData('dashboard-main', () =>
  $dashboardService.find()
)

const dashData = computed(() => data.value?.data)
const recentBudgets = computed(() => dashData.value?.recentServices ?? [])

type Shortcut = {
  title: string
  description: string
  icon: string
  to?: string
  action?: () => void
}

const shortcuts = computed<Shortcut[]>(() => [
  {
    title: $t('newClient'),
    description: $t('dash.shortcutNewClient'),
    icon: 'i-lucide-user-plus',
    action: openClientModal
  },
  {
    title: $t('newBudget'),
    description: $t('dash.shortcutNewBudget'),
    icon: 'i-lucide-notebook',
    action: openBudgetModal
  },
  {
    title: $t('newReminder'),
    description: $t('dash.shortcutReminder'),
    icon: 'i-lucide-bell-dot',
    to: '/reminders'
  },
  {
    title: $t('viewKanban'),
    description: $t('dash.shortcutKanban'),
    icon: 'i-lucide-kanban',
    to: '/kanban'
  }
])

const refreshEvent = () => {
  refresh()
}
</script>

<template>
  <div>
    <PageHeader
      :title="$t('dashboard')"
      :description="$t('dash.generalVision')"
    >
      <template #actions>
        <UButton
          icon="i-lucide-refresh-cw"
          color="neutral"
          variant="outline"
          size="sm"
          :aria-label="$t('common.refresh')"
          :loading="pending"
          @click="refreshEvent"
        />
        <UButton
          icon="i-lucide-user-plus"
          color="neutral"
          variant="outline"
          size="sm"
          :label="$t('newClient')"
          @click="openClientModal"
        />
        <UButton
          icon="i-lucide-plus"
          size="sm"
          :label="$t('newBudget')"
          @click="openBudgetModal"
        />
      </template>
    </PageHeader>

    <div class="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard
        :label="$t('dash.totalOfClients')"
        :value="dashData?.totalClients ?? 0"
        icon="i-lucide-users"
        tone="primary"
      />
      <StatCard
        :label="$t('dash.pendingServices')"
        :value="dashData?.pendingServices ?? 0"
        icon="i-lucide-hourglass"
        tone="warning"
      />
      <StatCard
        :label="$t('dash.working')"
        :value="dashData?.workingServices ?? 0"
        icon="i-lucide-briefcase-business"
        tone="neutral"
      />
      <StatCard
        :label="$t('dash.income')"
        :value="formatCurrency(dashData?.totalReceived ?? 0)"
        icon="i-lucide-wallet-cards"
        tone="success"
      />
    </div>

    <div class="grid gap-6 xl:grid-cols-3">
      <UCard class="xl:col-span-2">
        <template #header>
          <div class="flex items-center justify-between gap-3">
            <h2 class="ehs-section-title">
              {{ $t('recentBudgets') }}
            </h2>
            <UButton
              to="/budgets"
              color="neutral"
              variant="ghost"
              size="sm"
              trailing-icon="i-lucide-arrow-right"
              :label="$t('dash.viewAll')"
            />
          </div>
        </template>

        <div
          v-if="!recentBudgets.length"
          class="ehs-empty p-6 text-center text-sm"
        >
          {{ $t('dash.noRecentBudgets') }}
        </div>

        <div
          v-else
          class="space-y-3"
        >
          <NuxtLink
            v-for="item in recentBudgets"
            :key="item.id"
            :to="`/budgets/${item.id}/preview`"
            class="ehs-list-row group"
          >
            <span class="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <UIcon
                name="i-lucide-file-text"
                class="size-[18px]"
              />
            </span>

            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-x-2 gap-y-1">
                <p class="truncate font-semibold text-default">
                  {{ item.title }}
                </p>
                <PaymentStatusBadge
                  v-if="item.paymentStatus && item.paymentStatus !== 'NONE'"
                  :status="item.paymentStatus"
                  size="sm"
                />
              </div>
              <p class="truncate text-sm text-muted">
                {{ item.clientName }}
              </p>
              <p class="mt-0.5 line-clamp-1 text-sm text-muted/85">
                {{ item.description }}
              </p>
            </div>

            <div class="flex shrink-0 items-center gap-2">
              <span class="font-heading text-base font-semibold tracking-[-0.01em] text-highlighted tabular-nums">
                {{ formatCurrency(item.total ?? 0) }}
              </span>
              <UIcon
                name="i-lucide-chevron-right"
                class="hidden size-4 text-muted transition-transform group-hover:translate-x-0.5 md:block"
              />
            </div>
          </NuxtLink>
        </div>
      </UCard>

      <UCard>
        <template #header>
          <h2 class="ehs-section-title">
            {{ $t('shortcuts') }}
          </h2>
        </template>

        <div class="grid gap-3 md:grid-cols-2 xl:grid-cols-1">
          <component
            :is="item.to ? NuxtLink : 'button'"
            v-for="item in shortcuts"
            :key="item.title"
            v-bind="item.to ? { to: item.to } : { type: 'button', onClick: item.action }"
            class="ehs-card-soft flex items-start gap-3.5 p-4 text-left transition hover:border-[var(--ui-ehs-border-strong)] hover:bg-[var(--ui-ehs-surface)]"
          >
            <span class="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <UIcon
                :name="item.icon"
                class="size-[18px]"
              />
            </span>
            <span class="min-w-0">
              <span class="block text-sm font-semibold text-default">{{ item.title }}</span>
              <span class="mt-0.5 block text-xs leading-relaxed text-muted">{{ item.description }}</span>
            </span>
          </component>
        </div>
      </UCard>
    </div>

    <ClientModal
      ref="clientModalRef"
      :client="null"
    />
    <BudgetModal
      ref="budgetModalRef"
      :budget="null"
      @saved="refresh"
    />
  </div>
</template>
