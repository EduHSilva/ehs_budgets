<script setup lang="ts">
import WorkerForm from '~/components/forms/WorkerForm.vue'
import type { Worker } from '~/utils/types'

const open = ref(false)

const props = defineProps<{
  worker: Worker | null
  mode?: 'create' | 'edit'
}>()

const emit = defineEmits<{
  (e: 'saved'): void
}>()

const loading = ref(false)
const toast = useToast()

function openModal() {
  open.value = true
}

function closeModal() {
  open.value = false
}

async function handleSubmit(data: Worker) {
  const { $workerService } = useNuxtApp()
  loading.value = true

  try {
    if (props.mode === 'edit' && props.worker?.id) {
      await $workerService.update(props.worker.id, data)
    } else {
      await $workerService.add(data)
    }

    open.value = false
    emit('saved')

    toast.add({
      title: $t('success'),
      description: props.mode === 'edit'
        ? $t('worker.updated')
        : $t('worker.created'),
      icon: 'i-lucide-check',
      color: 'success'
    })
  } catch (e) {
    console.error(e)
    const error = e as { statusCode?: number, status?: number, response?: { status?: number } }
    const status = error?.statusCode ?? error?.response?.status ?? error?.status

    let description = $t('errors.saveError')
    if (status === 409) description = $t('worker.errors.duplicateCpf')
    else if (status === 400) description = $t('worker.errors.invalidData')

    toast.add({
      title: $t('attention'),
      description,
      icon: 'i-lucide-alert-triangle',
      color: 'error'
    })
  } finally {
    loading.value = false
  }
}

defineExpose({ openModal, closeModal })
</script>

<template>
  <UModal
    v-model:open="open"
    prevent-close
    class="max-w-5xl"
    fullscreen
    :title="mode === 'edit' ? $t('worker.edit') : $t('worker.new')"
  >
    <template #body>
      <WorkerForm
        :worker="worker"
        :mode="mode"
        @submitted="handleSubmit"
      >
        <USeparator class="my-4" />

        <UButton
          type="submit"
          block
          :loading="loading"
          class="ehs-btn-primary"
        >
          {{ mode === 'edit' ? $t('update') : $t('save') }}
        </UButton>
      </WorkerForm>
    </template>
  </UModal>
</template>
