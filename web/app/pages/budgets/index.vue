<script setup lang="ts">
import { computed, h, ref } from 'vue'
import PaymentStatusBadge from '~/components/PaymentStatusBadge.vue'
import { UBadge, UButton } from '#components'
import BudgetModal from '~/components/modais/BudgetModal.vue'
import ConfirmDialog from '~/components/ConfirmDialog.vue'
import type { ColumnDef } from '@tanstack/vue-table'

definePageMeta({ layout: 'app' })

type BudgetRow = Budget & { status?: string }

const search = ref('')
const filter = ref('')
const paymentFilter = ref('')
const loading = ref(false)
const pagination = ref({
  pageIndex: 0,
  pageSize: 10
})
const { $budgetService } = useNuxtApp()
const toast = useToast()

const response = await $budgetService.find(pagination.value.pageIndex, null, null, pagination.value.pageSize, null)
const data = ref<BudgetRow[]>(response.data.items || [])
const totalItems = ref(response.data.total || 0)
const statusFilter = [
  {
    label: $t('budget.filterAll'),
    id: ''
  },
  {
    label: $t('budget.draft'),
    id: 'DRAFT'
  },
  {
    label: $t('budget.waiting'),
    id: 'WAITING'
  },
  {
    label: $t('budget.approved'),
    id: 'APPROVED'
  },
  {
    label: $t('budget.working'),
    id: 'WORKING'
  },
  {
    label: $t('budget.done'),
    id: 'DONE'
  },
  {
    label: $t('budget.cancel'),
    id: 'CANCEL'
  },
  {
    label: $t('budget.deny'),
    id: 'DENY'
  }
]

const paymentStatusFilter = [
  { label: $t('payment.filterAll'), id: '' },
  { label: $t('payment.status.NONE'), id: 'NONE' },
  { label: $t('payment.status.PENDING'), id: 'PENDING' },
  { label: $t('payment.status.PAID'), id: 'PAID' },
  { label: $t('payment.status.CANCELED'), id: 'CANCELED' },
  { label: $t('payment.status.EXPIRED'), id: 'EXPIRED' }
]

const modalRef = ref<InstanceType<typeof BudgetModal> | null>(null)

const edit = ref(false)
const selectedBudget = ref<Budget | null>(null)
const deleteOpen = ref(false)
const deleteTarget = ref<BudgetRow | null>(null)
const deleting = ref(false)

function openModal() {
  modalRef.value?.openModal()
}

async function refresh() {
  loading.value = true
  try {
    const res = await $budgetService.find(pagination.value.pageIndex, search.value, filter.value, pagination.value.pageSize, paymentFilter.value)
    totalItems.value = res.data.total ?? 0
    data.value = res.data.items
  } catch (e) {
    console.error(e)
    toast.add({
      title: $t('attention'),
      description: $t('errors.saveError'),
      icon: 'i-lucide-alert-triangle',
      color: 'error'
    })
  } finally {
    loading.value = false
  }
}

function applyFilters() {
  pagination.value.pageIndex = 0
  refresh()
}

function changePage(page: number) {
  pagination.value.pageIndex = page - 1
  refresh()
}

type BadgeColor = 'warning' | 'info' | 'success' | 'neutral' | 'error'

const statusColors: Record<string, BadgeColor> = {
  DRAFT: 'warning',
  WAITING: 'warning',
  SEND: 'info',
  WORKING: 'neutral',
  APPROVED: 'success',
  DONE: 'success',
  CANCEL: 'error',
  DENY: 'error'
}

function getStatusColor(value?: string): BadgeColor {
  return (value && statusColors[value]) || 'neutral'
}

const cardsCount = computed(() => data.value.length)
const approvedCount = computed(() =>
  data.value.filter(item => item.status === 'APPROVED').length
)
const workingCount = computed(() =>
  data.value.filter(item => item.status === 'WORKING').length
)
const pipelineValue = computed(() =>
  data.value.reduce((acc, item) => acc + (item.total ?? 0), 0)
)

const hasFilters = computed(() => Boolean(search.value || filter.value || paymentFilter.value))

const quickFilterItems = [
  { label: $t('budget.filterAll'), id: '' },
  { label: $t('budget.draft'), id: 'DRAFT' },
  { label: $t('budget.waiting'), id: 'WAITING' },
  { label: $t('budget.approved'), id: 'APPROVED' },
  { label: $t('budget.working'), id: 'WORKING' },
  { label: $t('budget.done'), id: 'DONE' }
]

function setStatusFilter(statusId: string) {
  filter.value = statusId
  applyFilters()
}

function clearFilters() {
  search.value = ''
  filter.value = ''
  paymentFilter.value = ''
  applyFilters()
}

function statusLabel(value: string) {
  switch (value) {
    case 'DRAFT': return $t('budget.draft')
    case 'SEND': return $t('budget.send')
    case 'WAITING': return $t('budget.waiting')
    case 'APPROVED': return $t('budget.approved')
    case 'WORKING': return $t('budget.working')
    case 'DONE': return $t('budget.done')
    case 'CANCEL': return $t('budget.cancel')
    case 'DENY': return $t('budget.deny')
    default: return value
  }
}

const columns: ColumnDef<BudgetRow>[] = [
  { accessorKey: 'title', header: $t('budget.title') },
  { accessorKey: 'description', header: $t('budget.description') },
  { accessorKey: 'clientName', header: $t('budget.client') },
  {
    accessorKey: 'total',
    header: $t('budget.total'),
    cell: ({ row }) => {
      const v = row.getValue('total') as number
      return formatCurrency(v)
    }
  },
  {
    accessorKey: 'status',
    header: $t('budget.status'),
    cell: ({ row }) => {
      const rawStatus = row.original.status || 'DRAFT'
      return h(
        UBadge,
        { class: 'capitalize', variant: 'subtle', color: getStatusColor(rawStatus) },
        () => statusLabel(rawStatus)
      )
    }
  },
  {
    id: 'paymentStatus',
    header: $t('payment.column'),
    cell: ({ row }) =>
      h(PaymentStatusBadge, {
        status: row.original.paymentStatus,
        showNone: true,
        size: 'sm'
      })
  },
  { accessorKey: 'observations', header: $t('budget.observations') },
  {
    id: 'actions',
    cell: ({ row }) =>
      h(
        'div',
        { class: 'flex justify-end space-x-1' },
        [
          h(UButton, {
            'icon': 'i-lucide-eye',
            'color': 'neutral',
            'variant': 'ghost',
            'aria-label': $t('view'),
            'onClick': () => viewBudget(row.original)
          }),
          h(UButton, {
            'icon': 'i-lucide-pencil',
            'color': 'primary',
            'variant': 'ghost',
            'aria-label': $t('edit'),
            'onClick': () => editBudget(row.original)
          }),
          h(UButton, {
            'icon': 'i-lucide-trash',
            'color': 'error',
            'variant': 'ghost',
            'aria-label': $t('delete'),
            'onClick': () => askDelete(row.original)
          })
        ]
      )
  }
]
const router = useRouter()

function viewBudget(budget: BudgetRow) {
  router.push(`/budgets/${budget.id}/preview`)
}

function editBudget(row: BudgetRow) {
  selectedBudget.value = { ...row }
  edit.value = true
  openModal()
}

function showModal() {
  selectedBudget.value = null
  edit.value = false
  openModal()
}

function askDelete(budget: BudgetRow) {
  deleteTarget.value = budget
  deleteOpen.value = true
}

async function confirmDelete() {
  const target = deleteTarget.value
  if (!target?.id || deleting.value) return

  deleting.value = true
  try {
    await $budgetService.delete(target.id)
    deleteOpen.value = false
    deleteTarget.value = null
    toast.add({
      title: $t('success'),
      description: $t('budget.deletedSuccess'),
      icon: 'i-lucide-check',
      color: 'success'
    })
    await refresh()
  } catch (e) {
    console.error(e)
    toast.add({
      title: $t('attention'),
      description: $t('errors.saveError'),
      icon: 'i-lucide-alert-triangle',
      color: 'error'
    })
  } finally {
    deleting.value = false
  }
}
</script>

<template>
  <div>
    <PageHeader
      :title="$t('budgets')"
      :description="$t('budget.manage')"
    >
      <template #actions>
        <UButton
          icon="i-lucide-refresh-cw"
          color="neutral"
          variant="outline"
          :aria-label="$t('common.refresh')"
          :loading="loading"
          @click="refresh"
        />
        <UButton
          :label="$t('newBudget')"
          icon="i-lucide-plus"
          @click="showModal"
        />
      </template>
    </PageHeader>

    <div class="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard
        :label="$t('budget.totalLoaded')"
        :value="`${cardsCount} ${$t('budget.itemsLabel')}`"
        icon="i-lucide-file-stack"
        tone="primary"
      />
      <StatCard
        :label="$t('budget.approved')"
        :value="`${approvedCount} ${$t('budget.itemsLabel')}`"
        icon="i-lucide-badge-check"
        tone="success"
      />
      <StatCard
        :label="$t('budget.working')"
        :value="`${workingCount} ${$t('budget.itemsLabel')}`"
        icon="i-lucide-timer"
        tone="warning"
      />
      <StatCard
        :label="$t('budget.pipelineValue')"
        :value="formatCurrency(pipelineValue)"
        icon="i-lucide-wallet-cards"
        tone="neutral"
      />
    </div>

    <UCard class="mb-6">
      <div class="grid gap-3 md:grid-cols-3">
        <UInput
          v-model="search"
          icon="i-lucide-search"
          :placeholder="$t('budget.search')"
          @change="applyFilters"
        />
        <USelectMenu
          v-model="filter"
          icon="i-lucide-filter"
          :placeholder="$t('budget.filter')"
          :items="statusFilter"
          value-key="id"
          @change="applyFilters"
        />
        <USelectMenu
          v-model="paymentFilter"
          icon="i-lucide-credit-card"
          :placeholder="$t('payment.filter')"
          :items="paymentStatusFilter"
          value-key="id"
          @change="applyFilters"
        />
      </div>

      <div class="mt-4 flex flex-wrap items-center gap-2 border-t border-default/70 pt-4">
        <span class="mr-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
          {{ $t('budget.status') }}
        </span>
        <UButton
          v-for="item in quickFilterItems"
          :key="item.id || 'ALL'"
          size="xs"
          color="neutral"
          :variant="filter === item.id ? 'solid' : 'soft'"
          @click="setStatusFilter(item.id)"
        >
          {{ item.label }}
        </UButton>
        <UButton
          v-if="hasFilters"
          class="ml-auto"
          size="xs"
          color="neutral"
          variant="ghost"
          icon="i-lucide-filter-x"
          :label="$t('common.clearFilters')"
          @click="clearFilters"
        />
      </div>
    </UCard>

    <UEmpty
      v-if="!data?.length"
      icon="i-lucide-notebook"
      :title="$t('budget.noData')"
      :description="$t('budget.noDataDescription')"
    >
      <template #footer>
        <UButton
          :label="$t('newBudget')"
          icon="i-lucide-plus"
          @click="showModal"
        />
      </template>
    </UEmpty>

    <div
      v-else
      class="ehs-card overflow-hidden"
    >
      <div class="hidden md:block">
        <UTable
          :columns="columns"
          :data="data"
          :loading="loading"
        >
          <template #loading>
            <div class="flex justify-center py-8">
              <UIcon
                name="i-lucide-loader-circle"
                class="size-5 animate-spin text-muted"
              />
            </div>
          </template>
        </UTable>
      </div>

      <div class="space-y-3 p-3 md:hidden">
        <div
          v-for="budgetRow in data"
          :key="budgetRow.id"
          class="ehs-card-soft p-4"
        >
          <div class="flex items-start justify-between gap-3">
            <div class="min-w-0">
              <p class="truncate font-semibold">
                {{ budgetRow.title }}
              </p>
              <p class="truncate text-sm text-muted">
                {{ budgetRow.clientName || budgetRow.client }}
              </p>
            </div>
            <UBadge
              :color="getStatusColor(budgetRow.status)"
              variant="subtle"
            >
              {{ statusLabel(budgetRow.status || 'DRAFT') }}
            </UBadge>
          </div>
          <p class="mt-2 line-clamp-2 text-sm text-muted">
            {{ budgetRow.description }}
          </p>
          <div class="mt-3 flex flex-wrap items-center gap-2">
            <span class="font-heading text-base font-semibold tracking-[-0.01em] tabular-nums">
              {{ formatCurrency(budgetRow.total ?? 0) }}
            </span>
            <PaymentStatusBadge
              :status="budgetRow.paymentStatus"
              :show-none="true"
              size="sm"
            />
          </div>
          <div class="mt-3 flex flex-wrap justify-end gap-1.5 border-t border-default/70 pt-3">
            <UButton
              size="xs"
              icon="i-lucide-eye"
              color="neutral"
              variant="soft"
              :label="$t('view')"
              @click="viewBudget(budgetRow)"
            />
            <UButton
              size="xs"
              icon="i-lucide-pencil"
              color="primary"
              variant="soft"
              :label="$t('edit')"
              @click="editBudget(budgetRow)"
            />
            <UButton
              size="xs"
              icon="i-lucide-trash"
              color="error"
              variant="soft"
              :label="$t('delete')"
              @click="askDelete(budgetRow)"
            />
          </div>
        </div>
      </div>

      <div class="flex flex-col items-center justify-between gap-3 border-t border-default px-4 py-3 sm:flex-row">
        <p class="text-xs text-muted">
          {{ totalItems }} {{ $t('budget.itemsLabel') }}
        </p>
        <UPagination
          :page="pagination.pageIndex + 1"
          :items-per-page="pagination.pageSize"
          :total="totalItems"
          @update:page="changePage"
        />
      </div>
    </div>

    <BudgetModal
      ref="modalRef"
      :budget="selectedBudget"
      :mode="edit ? 'edit' : 'create'"
      @saved="refresh"
    />

    <ConfirmDialog
      v-model:open="deleteOpen"
      :title="$t('budget.deleteTitle')"
      :description="$t('budget.deleteDescription')"
      :loading="deleting"
      @confirm="confirmDelete"
    />
  </div>
</template>
