<script setup lang="ts">
const props = withDefaults(defineProps<{
  label: string
  value: string | number
  icon?: string
  tone?: 'primary' | 'success' | 'warning' | 'danger' | 'neutral'
  hint?: string
}>(), {
  tone: 'primary'
})

const toneClasses: Record<string, string> = {
  primary: 'bg-primary/10 text-primary',
  success: 'bg-success/10 text-success',
  warning: 'bg-warning/10 text-warning',
  danger: 'bg-error/10 text-error',
  neutral: 'bg-elevated text-muted'
}

const chipClasses = computed(() => toneClasses[props.tone] || toneClasses.primary)
</script>

<template>
  <div class="ehs-card relative overflow-hidden p-5">
    <div class="flex items-start justify-between gap-3">
      <p class="pt-1 text-[11px] font-semibold uppercase tracking-[0.09em] text-muted">
        {{ label }}
      </p>
      <span
        v-if="icon"
        class="flex size-9 shrink-0 items-center justify-center rounded-xl"
        :class="chipClasses"
      >
        <UIcon
          :name="icon"
          class="size-[18px]"
        />
      </span>
    </div>

    <p class="mt-3 font-heading text-[30px] font-semibold leading-none tracking-[-0.025em] text-highlighted tabular-nums">
      {{ value }}
    </p>

    <p
      v-if="hint"
      class="mt-2 text-xs text-muted"
    >
      {{ hint }}
    </p>
  </div>
</template>
