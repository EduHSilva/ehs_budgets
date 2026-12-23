<script setup lang="ts">
import { computed, h, ref } from 'vue'
import WorkerModal from '~/components/modais/WorkerModal.vue'
import ConfirmDialog from '~/components/ConfirmDialog.vue'
import type { ColumnDef } from '@tanstack/vue-table'
import { UBadge, UButton } from '#components'
import type { Worker } from '~/utils/types'
import { formatCpf } from '~/utils/cpf'

definePageMeta({ layout: 'app' })

type WorkerRow = Worker

const search = ref('')
const filter = ref('')
const loading = ref(false)
const pagination = ref({
  pageIndex: 0,
  pageSize: 10
})
const { $workerService } = useNuxtApp()
const toast = useToast()

const response = await $workerService.find(pagination.value.pageIndex, null, null, pagination.value.pageSize)
const data = ref<WorkerRow[]>(response.data.items || [])
const totalItems = ref(response.data.total || 0)
const typeFilter = [
  {
    label: $t('worker.filterAll'),
    id: ''
  },
  {
    label: $t('worker.type.FUNCIONARIO'),
    id: 'FUNCIONARIO'
  },
  {
    label: $t('worker.type.AJUDANTE'),
    id: 'AJUDANTE'
  },
  {
    label: $t('worker.type.TERCEIRO'),
    id: 'TERCEIRO'
  }
]

const modalRef = ref<InstanceType<typeof WorkerModal> | null>(null)

const edit = ref(false)
const selectedWorker = ref<Worker | null>(null)
const deleteOpen = ref(false)
const deleteTarget = ref<Worker | null>(null)
const deleting = ref(false)
function openModal() {
  modalRef.value?.openModal()
}

async function refreshWorkers() {
  loading.value = true
  try {
    const res = await $workerService.find(pagination.value.pageIndex, search.value, filter.value, pagination.value.pageSize)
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
  refreshWorkers()
}

function changePage(page: number) {
  pagination.value.pageIndex = page - 1
  refreshWorkers()
}

type BadgeColor = 'primary' | 'warning' | 'info' | 'success' | 'neutral' | 'error'

const typeColors: Record<string, BadgeColor> = {
  FUNCIONARIO: 'primary',
  AJUDANTE: 'info',
  TERCEIRO: 'warning'
}

function getTypeColor(value?: string): BadgeColor {
  return (value && typeColors[value]) || 'neutral'
}

const cardsCount = computed(() => data.value.length)
const employeeCount = computed(() =>
  data.value.filter(worker => worker.type === 'FUNCIONARIO').length
)
const helperCount = computed(() =>
  data.value.filter(worker => worker.type === 'AJUDANTE').length
)
const thirdPartyCount = computed(() =>
  data.value.filter(worker => worker.type === 'TERCEIRO').length
)

const hasFilters = computed(() => Boolean(search.value || filter.value))

const quickFilterItems = [
  { label: $t('worker.filterAll'), id: '' },
  { label: $t('worker.type.FUNCIONARIO'), id: 'FUNCIONARIO' },
  { label: $t('worker.type.AJUDANTE'), id: 'AJUDANTE' },
  { label: $t('worker.type.TERCEIRO'), id: 'TERCEIRO' }
]

function setTypeFilter(typeId: string) {
  filter.value = typeId
  applyFilters()
}

function clearFilters() {
  search.value = ''
  filter.value = ''
  applyFilters()
}

function typeLabel(value: string) {
  if (value === 'AJUDANTE') return $t('worker.type.AJUDANTE')
  if (value === 'TERCEIRO') return $t('worker.type.TERCEIRO')
  return $t('worker.type.FUNCIONARIO')
}

const columns: ColumnDef<WorkerRow>[] = [
  { accessorKey: 'name', header: $t('worker.name') },
  { accessorKey: 'email', header: $t('worker.email') },
  { accessorKey: 'phone', header: $t('worker.phone') },
  {
    accessorKey: 'cpf',
    header: $t('worker.cpf'),
    cell: ({ row }) => formatCpf(row.original.cpf)
  },
  {
    accessorKey: 'type',
    header: $t('worker.typeLabel'),
    cell: ({ row }) => {
      const rawType = row.original.type || 'FUNCIONARIO'
      return h(
        UBadge,
        { class: 'capitalize', variant: 'subtle', color: getTypeColor(rawType) },
        () => typeLabel(rawType)
      )
    }
  },
  {
    id: 'actions',
    cell: ({ row }) =>
      h(
        'div',
        { class: 'flex justify-end space-x-1' },
        [
          h(UButton, {
            'icon': 'i-lucide-pencil',
            'color': 'primary',
            'variant': 'ghost',
            'aria-label': $t('edit'),
            'onClick': () => editWorker(row.original)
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

function editWorker(row: WorkerRow) {
  selectedWorker.value = { ...row }
  edit.value = true
  openModal()
}

function showNewWorker() {
  selectedWorker.value = null
  edit.value = false
  openModal()
}

function askDelete(worker: WorkerRow) {
  deleteTarget.value = worker
  deleteOpen.value = true
}

async function confirmDelete() {
  const target = deleteTarget.value
  if (!target?.id || deleting.value) return

  deleting.value = true
  try {
    await $workerService.delete(target.id)
    deleteOpen.value = false
    deleteTarget.value = null
    toast.add({
      title: $t('success'),
      description: $t('worker.deleted'),
      icon: 'i-lucide-check',
      color: 'success'
    })
    await refreshWorkers()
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
      :title="$t('workers')"
      :description="$t('worker.manage')"
    >
      <template #actions>
        <UButton
          icon="i-lucide-refresh-cw"
          color="neutral"
          variant="outline"
          :aria-label="$t('common.refresh')"
          :loading="loading"
          @click="refreshWorkers"
        />
        <UButton
          :label="$t('worker.new')"
          icon="i-lucide-plus"
          @click="showNewWorker"
        />
      </template>
    </PageHeader>

    <div class="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard
        :label="$t('worker.totalLoaded')"
        :value="`${cardsCount} ${$t('worker.items')}`"
        icon="i-lucide-hard-hat"
        tone="primary"
      />
      <StatCard
        :label="$t('worker.type.FUNCIONARIO')"
        :value="`${employeeCount} ${$t('worker.items')}`"
        icon="i-lucide-user-check"
        tone="neutral"
      />
      <StatCard
        :label="$t('worker.type.AJUDANTE')"
        :value="`${helperCount} ${$t('worker.items')}`"
        icon="i-lucide-users"
        tone="warning"
      />
      <StatCard
        :label="$t('worker.type.TERCEIRO')"
        :value="`${thirdPartyCount} ${$t('worker.items')}`"
        icon="i-lucide-briefcase"
        tone="success"
      />
    </div>

    <UCard class="mb-6">
      <div class="grid gap-3 md:grid-cols-[1fr_14rem]">
        <UInput
          v-model="search"
          icon="i-lucide-search"
          :placeholder="$t('worker.search')"
          @change="applyFilters"
        />
        <USelectMenu
          v-model="filter"
          icon="i-lucide-filter"
          :placeholder="$t('worker.filter')"
          :items="typeFilter"
          value-key="id"
          @change="applyFilters"
        />
      </div>

      <div class="mt-4 flex flex-wrap items-center gap-2 border-t border-default/70 pt-4">
        <span class="mr-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
          {{ $t('worker.typeLabel') }}
        </span>
        <UButton
          v-for="item in quickFilterItems"
          :key="item.id || 'ALL'"
          size="xs"
          color="neutral"
          :variant="filter === item.id ? 'solid' : 'soft'"
          @click="setTypeFilter(item.id)"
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
      icon="i-lucide-hard-hat"
      :title="$t('worker.noData')"
      :description="$t('worker.noDataDescription')"
    >
      <template #footer>
        <UButton
          :label="$t('worker.new')"
          icon="i-lucide-plus"
          @click="showNewWorker"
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
          v-for="worker in data"
          :key="worker.id"
          class="ehs-card-soft p-4"
        >
          <div class="flex items-start justify-between gap-3">
            <div class="min-w-0">
              <p class="truncate font-semibold">
                {{ worker.name }}
              </p>
              <p class="truncate text-sm text-muted">
                {{ worker.email }}
              </p>
              <p class="text-sm text-muted">
                {{ worker.phone }}
              </p>
              <p class="text-sm text-muted">
                {{ formatCpf(worker.cpf) }}
              </p>
            </div>
            <UBadge
              :color="getTypeColor(worker.type)"
              variant="subtle"
            >
              {{ typeLabel(worker.type || 'FUNCIONARIO') }}
            </UBadge>
          </div>

          <div class="mt-3 flex justify-end gap-1.5 border-t border-default/70 pt-3">
            <UButton
              size="xs"
              icon="i-lucide-pencil"
              color="primary"
              variant="soft"
              :label="$t('edit')"
              @click="editWorker(worker)"
            />
            <UButton
              size="xs"
              icon="i-lucide-trash"
              color="error"
              variant="soft"
              :label="$t('delete')"
              @click="askDelete(worker)"
            />
          </div>
        </div>
      </div>

      <div class="flex flex-col items-center justify-between gap-3 border-t border-default px-4 py-3 sm:flex-row">
        <p class="text-xs text-muted">
          {{ totalItems }} {{ $t('worker.items') }}
        </p>
        <UPagination
          :page="pagination.pageIndex + 1"
          :items-per-page="pagination.pageSize"
          :total="totalItems"
          @update:page="changePage"
        />
      </div>
    </div>

    <WorkerModal
      ref="modalRef"
      :worker="selectedWorker"
      :mode="edit ? 'edit' : 'create'"
      @saved="refreshWorkers"
    />

    <ConfirmDialog
      v-model:open="deleteOpen"
      :title="$t('worker.deleteTitle')"
      :description="$t('worker.deleteDescription')"
      :loading="deleting"
      @confirm="confirmDelete"
    />
  </div>
</template>
