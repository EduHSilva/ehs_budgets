<script setup lang="ts">
import { computed, h, ref } from 'vue'
import SideBar from '~/components/SideBar.vue'
import WorkerModal from '~/components/modais/WorkerModal.vue'
import type { ColumnDef } from '@tanstack/vue-table'
import { UBadge, UButton } from '#components'
import type { Worker } from '~/utils/types'
import { formatCpf } from '~/utils/cpf'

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
        { class: 'flex justify-end space-x-2' },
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
  <div class="flex min-h-screen overflow-hidden">
    <SideBar active="workers" />

    <div class="flex-1 min-w-0 p-4 md:p-8 md:pr-10">
      <div class="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 class="ehs-page-title">
            {{ $t('workers') }}
          </h1>
          <p class="mt-1.5 max-w-2xl text-sm text-muted">
            {{ $t('worker.manage') }}
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <UButton
            icon="i-lucide-refresh-cw"
            color="neutral"
            variant="outline"
            :label="$t('common.refresh')"
            :loading="loading"
            @click="refreshWorkers"
          />
          <UButton
            icon="i-lucide-filter-x"
            color="neutral"
            variant="outline"
            :label="$t('common.clearFilters')"
            @click="clearFilters"
          />
          <UButton
            :label="$t('worker.new')"
            icon="i-lucide-plus"
            class="ehs-btn-primary"
            @click="showNewWorker"
          />
        </div>
      </div>

      <UPageGrid class="mb-5 grid-cols-1 sm:grid-cols-2 xl:grid-cols-4">
        <UPageCard
          :title="$t('worker.totalLoaded')"
          :description="`${cardsCount} ${$t('worker.items')}`"
          icon="i-lucide-hard-hat"
        />
        <UPageCard
          :title="$t('worker.type.FUNCIONARIO')"
          :description="`${employeeCount} ${$t('worker.items')}`"
          icon="i-lucide-user-check"
        />
        <UPageCard
          :title="$t('worker.type.AJUDANTE')"
          :description="`${helperCount} ${$t('worker.items')}`"
          icon="i-lucide-users"
        />
        <UPageCard
          :title="$t('worker.type.TERCEIRO')"
          :description="`${thirdPartyCount} ${$t('worker.items')}`"
          icon="i-lucide-briefcase"
        />
      </UPageGrid>

      <UCard class="mb-6">
        <div class="grid gap-4 md:grid-cols-2">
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

        <div class="mt-3 flex flex-wrap gap-2">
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
        </div>
      </UCard>

      <div class="mt-6">
        <UEmpty
          v-if="!data?.length"
          icon="i-lucide-hard-hat"
          :title="$t('worker.noData')"
          :description="$t('worker.noDataDescription')"
        >
          <template #footer>
            <UButton
              :label="$t('worker.new')"
              class="ehs-btn-primary"
              @click="showNewWorker"
            />
          </template>
        </UEmpty>

        <div
          v-else
          class="space-y-3 md:hidden"
        >
          <div
            v-for="worker in data"
            :key="worker.id"
            class="rounded-lg border border-default p-3"
          >
            <div class="flex items-start justify-between gap-2">
              <div>
                <p class="font-semibold">
                  {{ worker.name }}
                </p>
                <p class="text-sm text-muted">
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

            <div class="mt-3 flex justify-end gap-2">
              <UButton
                size="xs"
                icon="i-lucide-pencil"
                color="primary"
                variant="ghost"
                :aria-label="$t('edit')"
                @click="editWorker(worker)"
              />
              <UButton
                size="xs"
                icon="i-lucide-trash"
                color="error"
                variant="ghost"
                :aria-label="$t('delete')"
                @click="askDelete(worker)"
              />
            </div>
          </div>
        </div>

        <UTable
          class="hidden md:table"
          :columns="columns"
          :data="data"
          :loading="loading"
        >
          <template #loading>
            <div class="flex justify-center py-6">
              <UIcon
                name="i-lucide-loader-circle"
                class="size-5 animate-spin text-muted"
              />
            </div>
          </template>
        </UTable>

        <div class="flex justify-center border-t border-default px-4 pt-4 md:justify-end">
          <UPagination
            :page="pagination.pageIndex + 1"
            :items-per-page="pagination.pageSize"
            :total="totalItems"
            @update:page="changePage"
          />
        </div>
      </div>
    </div>
    <WorkerModal
      ref="modalRef"
      :worker="selectedWorker"
      :mode="edit ? 'edit' : 'create'"
      @saved="refreshWorkers"
    />

    <UModal
      v-model:open="deleteOpen"
      class="max-w-md"
      :title="$t('worker.deleteTitle')"
    >
      <template #body>
        <p class="text-sm text-muted">
          {{ $t('worker.deleteDescription') }}
        </p>
      </template>
      <template #footer>
        <div class="flex w-full justify-end gap-2">
          <UButton
            color="neutral"
            variant="ghost"
            :label="$t('cancel')"
            @click="deleteOpen = false"
          />
          <UButton
            color="error"
            :label="$t('common.confirmDelete')"
            :loading="deleting"
            @click="confirmDelete"
          />
        </div>
      </template>
    </UModal>
  </div>
</template>
