<script setup lang="ts">
import { VueDraggableNext as Draggable, type DragChangeEvent } from 'vue-draggable-next'
import PaymentStatusBadge from '~/components/PaymentStatusBadge.vue'
import type { Budget } from '~/utils/types'

const props = defineProps<{
  list: Budget[]
  handleChange: (evt: DragChangeEvent<Budget>, status: string) => Promise<void>
  title: string
  description: string
  color: 'orange' | 'blue' | 'green'
}>()

// Cor só na exceção: coluna inicial usa o accent, "em andamento" usa warning e
// "concluído" usa success — sempre tokens semânticos, nunca cor crua.
const colorMap = {
  orange: {
    dot: 'bg-primary',
    ring: 'ring-primary/15',
    border: 'border-primary/20'
  },
  blue: {
    dot: 'bg-warning',
    ring: 'ring-warning/15',
    border: 'border-warning/20'
  },
  green: {
    dot: 'bg-success',
    ring: 'ring-success/15',
    border: 'border-success/20'
  }
}

function budgetValue(item: Budget) {
  return formatCurrency(item.total ?? 0)
}
</script>

<template>
  <div
    class="ehs-card flex min-h-[26rem] flex-col xl:h-[calc(100dvh-19rem)]"
    :class="[
      colorMap[color].border,
      colorMap[color].ring,
      'ring-1'
    ]"
  >
    <div class="border-b border-default px-4 py-4">
      <div class="flex items-center gap-2.5">
        <span
          class="size-2.5 rounded-full"
          :class="colorMap[color].dot"
        />
        <h3 class="font-heading text-[17px] font-semibold">
          {{ props.title }}
        </h3>
        <span class="ml-auto rounded-full border border-default bg-[var(--ui-ehs-surface-2)] px-2 py-0.5 text-xs font-medium tabular-nums text-muted">
          {{ props.list.length }}
        </span>
      </div>
      <p class="mt-1.5 text-sm leading-relaxed text-muted">
        {{ props.description }}
      </p>
    </div>

    <ClientOnly>
      <Draggable
        :list="props.list"
        group="kanban"
        class="flex-1 space-y-3 overflow-y-auto p-3"
        ghost-class="ghost"
        chosen-class="chosen"
        :animation="180"
        @change="handleChange"
      >
        <div
          v-for="item in list"
          :key="item.id"
          class="cursor-grab rounded-xl border border-default bg-[var(--ui-ehs-surface)] p-3.5 shadow-[0_1px_2px_rgba(38,34,28,.05)] transition hover:-translate-y-0.5 hover:border-[var(--ui-ehs-border-strong)] hover:shadow-[var(--ui-ehs-shadow-card)] active:cursor-grabbing"
        >
          <div class="flex items-start justify-between gap-2">
            <h4 class="text-sm font-semibold leading-snug">
              {{ item.title }}
            </h4>
            <UBadge
              color="neutral"
              variant="subtle"
              size="sm"
            >
              #{{ item.id?.slice?.(-4) || item.id }}
            </UBadge>
          </div>

          <p class="mt-2 text-sm text-muted">
            {{ item.clientName || item.client || $t('kanban.unknownClient') }}
          </p>

          <div class="mt-3 flex flex-wrap items-center gap-2">
            <UBadge
              icon="i-lucide-wallet"
              color="neutral"
              variant="subtle"
              size="sm"
            >
              {{ budgetValue(item) }}
            </UBadge>
            <UBadge
              icon="i-lucide-calendar-days"
              color="neutral"
              variant="subtle"
              size="sm"
            >
              {{ item.validate }}d
            </UBadge>
            <PaymentStatusBadge
              v-if="item.paymentStatus && item.paymentStatus !== 'NONE'"
              :status="item.paymentStatus"
              size="sm"
            />
          </div>
        </div>

        <template #footer>
          <div
            v-if="!list.length"
            class="ehs-empty rounded-lg p-4 text-center text-sm text-muted"
          >
            {{ $t('kanban.emptyColumn') }}
          </div>
        </template>
      </Draggable>
    </ClientOnly>

    <div class="border-t border-default px-4 py-2.5 text-xs text-muted">
      {{ $t('kanban.dragHint') }}
    </div>
  </div>
</template>
