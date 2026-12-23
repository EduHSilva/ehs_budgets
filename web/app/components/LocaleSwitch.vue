<script setup lang="ts">
const { locale, setLocale } = useI18n()

const options = [
  { value: 'pt', label: 'PT' },
  { value: 'en', label: 'EN' }
] as const
</script>

<template>
  <div
    class="inline-flex items-center gap-0.5 rounded-lg border border-default bg-[color-mix(in_srgb,var(--ui-ehs-surface-2)_55%,transparent)] p-0.5"
    role="group"
    :aria-label="$t('accountPage.language')"
  >
    <button
      v-for="option in options"
      :key="option.value"
      type="button"
      class="rounded-md px-2 py-1 text-[11px] font-semibold tracking-wide transition-colors"
      :class="locale === option.value
        ? 'bg-[var(--ui-ehs-surface)] text-default shadow-sm ring-1 ring-[var(--ui-ehs-border)]'
        : 'text-muted hover:text-default'"
      :aria-pressed="locale === option.value"
      @click="setLocale(option.value)"
    >
      {{ option.label }}
    </button>
  </div>
</template>
