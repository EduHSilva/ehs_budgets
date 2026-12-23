<script setup lang="ts">
import { computed, h, ref } from 'vue'
import SideBar from '~/components/SideBar.vue'
import ClientModal from '~/components/modais/ClientModal.vue'
import type { ColumnDef } from '@tanstack/vue-table'
import { UBadge, UButton } from '#components'
import type { Client } from '~/utils/types'

type ClientRow = Client

const search = ref('')
const filter = ref('')
const loading = ref(false)
const pagination = ref({
  pageIndex: 0,
  pageSize: 10
})
const { $clientService } = useNuxtApp()
const toast = useToast()

const response = await $clientService.find(pagination.value.pageIndex, null, null, pagination.value.pageSize)
const data = ref<ClientRow[]>(response.data.items || [])
const totalItems = ref(response.data.total || 0)
const statusFilter = [
  {
    label: $t('client.filterAll'),
    id: ''
  },
  {
    label: $t('client.new'),
    id: 'NEW'
  },
  {
    label: $t('client.working'),
    id: 'WORKING'
  },
  {
    label: $t('client.done'),
    id: 'DONE'
  }
]

const modalRef = ref<InstanceType<typeof ClientModal> | null>(null)

const edit = ref(false)
const selectedClient = ref<Client | null>(null)
const deleteOpen = ref(false)
const deleteTarget = ref<Client | null>(null)
const deleting = ref(false)
function openModal() {
  modalRef.value?.openModal()
}

async function refreshClients() {
  loading.value = true
  try {
    const res = await $clientService.find(pagination.value.pageIndex, search.value, filter.value, pagination.value.pageSize)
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
  refreshClients()
}

function changePage(page: number) {
  pagination.value.pageIndex = page - 1
  refreshClients()
}

type BadgeColor = 'warning' | 'info' | 'success' | 'neutral' | 'error'

const statusColors: Record<string, BadgeColor> = {
  NEW: 'neutral',
  WORKING: 'warning',
  DONE: 'success'
}

function getStatusColor(value?: string): BadgeColor {
  return (value && statusColors[value]) || 'neutral'
}

const cardsCount = computed(() => data.value.length)
const newCount = computed(() =>
  data.value.filter(client => client.status === 'NEW').length
)
const workingCount = computed(() =>
  data.value.filter(client => client.status === 'WORKING').length
)
const doneCount = computed(() =>
  data.value.filter(client => client.status === 'DONE').length
)

const quickFilterItems = [
  { label: $t('client.filterAll'), id: '' },
  { label: $t('client.new'), id: 'NEW' },
  { label: $t('client.working'), id: 'WORKING' },
  { label: $t('client.done'), id: 'DONE' }
]

function setStatusFilter(statusId: string) {
  filter.value = statusId
  applyFilters()
}

function clearFilters() {
  search.value = ''
  filter.value = ''
  applyFilters()
}

function statusLabel(value: string) {
  if (value === 'WORKING') return $t('client.working')
  if (value === 'DONE') return $t('client.done')
  return $t('client.new')
}

const columns: ColumnDef<ClientRow>[] = [
  { accessorKey: 'name', header: $t('client.name') },
  { accessorKey: 'email', header: $t('client.email') },
  { accessorKey: 'phone', header: $t('client.phone') },
  {
    accessorKey: 'status',
    header: $t('client.status'),
    cell: ({ row }) => {
      const rawStatus = row.original.status || 'NEW'
      return h(
        UBadge,
        { class: 'capitalize', variant: 'subtle', color: getStatusColor(rawStatus) },
        () => statusLabel(rawStatus)
      )
    }
  },
  { accessorKey: 'observations', header: $t('client.observations') },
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
            'onClick': () => editClient(row.original)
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

function editClient(row: ClientRow) {
  selectedClient.value = { ...row }
  edit.value = true
  openModal()
}

function showNewClient() {
  selectedClient.value = null
  edit.value = false
  openModal()
}

function askDelete(client: ClientRow) {
  deleteTarget.value = client
  deleteOpen.value = true
}

async function confirmDelete() {
  const target = deleteTarget.value
  if (!target?.id || deleting.value) return

  deleting.value = true
  try {
    await $clientService.delete(target.id)
    deleteOpen.value = false
    deleteTarget.value = null
    toast.add({
      title: $t('success'),
      description: $t('client.deleted'),
      icon: 'i-lucide-check',
      color: 'success'
    })
    await refreshClients()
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
    <SideBar active="clients" />

    <div class="flex-1 min-w-0 p-4 md:p-8 md:pr-10">
      <div class="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 class="ehs-page-title">
            {{ $t('clients') }}
          </h1>
          <p class="mt-1.5 max-w-2xl text-sm text-muted">
            {{ $t('client.manage') }}
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <UButton
            icon="i-lucide-refresh-cw"
            color="neutral"
            variant="outline"
            :label="$t('common.refresh')"
            :loading="loading"
            @click="refreshClients"
          />
          <UButton
            icon="i-lucide-filter-x"
            color="neutral"
            variant="outline"
            :label="$t('common.clearFilters')"
            @click="clearFilters"
          />
          <UButton
            :label="$t('newClient')"
            icon="i-lucide-plus"
            class="ehs-btn-primary"
            @click="showNewClient"
          />
        </div>
      </div>

      <UPageGrid class="mb-5 grid-cols-1 sm:grid-cols-2 xl:grid-cols-4">
        <UPageCard
          :title="$t('client.totalLoaded')"
          :description="`${cardsCount} ${$t('client.items')}`"
          icon="i-lucide-users"
        />
        <UPageCard
          :title="$t('client.new')"
          :description="`${newCount} ${$t('client.items')}`"
          icon="i-lucide-user-plus"
        />
        <UPageCard
          :title="$t('client.working')"
          :description="`${workingCount} ${$t('client.items')}`"
          icon="i-lucide-hourglass"
        />
        <UPageCard
          :title="$t('client.done')"
          :description="`${doneCount} ${$t('client.items')}`"
          icon="i-lucide-check-circle-2"
        />
      </UPageGrid>

      <UCard class="mb-6">
        <div class="grid gap-4 md:grid-cols-2">
          <UInput
            v-model="search"
            icon="i-lucide-search"
            :placeholder="$t('client.search')"
            @change="applyFilters"
          />
          <USelectMenu
            v-model="filter"
            icon="i-lucide-filter"
            :placeholder="$t('client.filter')"
            :items="statusFilter"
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
            @click="setStatusFilter(item.id)"
          >
            {{ item.label }}
          </UButton>
        </div>
      </UCard>

      <div class="mt-6">
        <UEmpty
          v-if="!data?.length"
          icon="i-lucide-user"
          :title="$t('client.noData')"
          :description="$t('client.noDataDescription')"
        >
          <template #footer>
            <UButton
              :label="$t('newClient')"
              class="ehs-btn-primary"
              @click="showNewClient"
            />
          </template>
        </UEmpty>

        <div
          v-else
          class="space-y-3 md:hidden"
        >
          <div
            v-for="client in data"
            :key="client.id"
            class="rounded-lg border border-default p-3"
          >
            <div class="flex items-start justify-between gap-2">
              <div>
                <p class="font-semibold">
                  {{ client.name }}
                </p>
                <p class="text-sm text-muted">
                  {{ client.email }}
                </p>
                <p class="text-sm text-muted">
                  {{ client.phone }}
                </p>
              </div>
              <UBadge
                :color="getStatusColor(client.status)"
                variant="subtle"
              >
                {{ statusLabel(client.status || 'NEW') }}
              </UBadge>
            </div>

            <p class="mt-2 line-clamp-2 text-sm text-muted">
              {{ client.observations || '-' }}
            </p>

            <div class="mt-3 flex justify-end gap-2">
              <UButton
                size="xs"
                icon="i-lucide-pencil"
                color="primary"
                variant="ghost"
                :aria-label="$t('edit')"
                @click="editClient(client)"
              />
              <UButton
                size="xs"
                icon="i-lucide-trash"
                color="error"
                variant="ghost"
                :aria-label="$t('delete')"
                @click="askDelete(client)"
              />
            </div>
          </div>
        </div>

        <UTable
          ref="table"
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
    <ClientModal
      ref="modalRef"
      :client="selectedClient"
      :mode="edit ? 'edit' : 'create'"
      @saved="refreshClients"
    />

    <UModal
      v-model:open="deleteOpen"
      class="max-w-md"
      :title="$t('client.deleteTitle')"
    >
      <template #body>
        <p class="text-sm text-muted">
          {{ $t('client.deleteDescription') }}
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
