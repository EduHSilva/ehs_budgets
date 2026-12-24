<script setup lang="ts">
const open = defineModel<boolean>('open', { default: false })

withDefaults(defineProps<{
  title: string
  description: string
  confirmLabel?: string
  confirmColor?: 'primary' | 'error'
  loading?: boolean
  icon?: string
}>(), {
  icon: 'i-lucide-triangle-alert',
  confirmColor: 'error'
})

const emit = defineEmits<{
  (e: 'confirm'): void
}>()
</script>

<template>
  <UModal
    v-model:open="open"
    class="max-w-md"
    :title="title"
  >
    <template #body>
      <div class="flex items-start gap-3.5">
        <span class="flex size-10 shrink-0 items-center justify-center rounded-xl bg-error/10 text-error">
          <UIcon
            :name="icon"
            class="size-5"
          />
        </span>
        <p class="pt-1 text-sm leading-relaxed text-muted">
          {{ description }}
        </p>
      </div>
    </template>

    <template #footer>
      <div class="flex w-full justify-end gap-2">
        <UButton
          color="neutral"
          variant="ghost"
          :label="$t('cancel')"
          :disabled="loading"
          @click="open = false"
        />
        <UButton
          :color="confirmColor"
          :label="confirmLabel || $t('common.confirmDelete')"
          :loading="loading"
          @click="emit('confirm')"
        />
      </div>
    </template>
  </UModal>
</template>
