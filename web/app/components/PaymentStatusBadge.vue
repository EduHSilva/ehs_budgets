<script setup lang="ts">
import type { PaymentStatus } from '~/utils/types'

const props = defineProps<{
  status?: PaymentStatus | string | null
  showNone?: boolean
  size?: 'sm' | 'md' | 'lg'
}>()

type BadgeColor = 'warning' | 'info' | 'success' | 'neutral' | 'error'

const colors: Record<string, BadgeColor> = {
  NONE: 'neutral',
  PENDING: 'warning',
  PAID: 'success',
  CANCELED: 'error',
  EXPIRED: 'neutral'
}

const normalized = computed(() => {
  const value = props.status || 'NONE'
  return ['NONE', 'PENDING', 'PAID', 'CANCELED', 'EXPIRED'].includes(value) ? value : 'NONE'
})

const visible = computed(() => props.showNone || normalized.value !== 'NONE')
const label = computed(() => $t(`payment.status.${normalized.value}`))
</script>

<template>
  <UBadge
    v-if="visible"
    :color="colors[normalized] || 'neutral'"
    variant="subtle"
    :size="size || 'md'"
  >
    {{ label }}
  </UBadge>
</template>
