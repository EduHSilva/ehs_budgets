<script setup lang="ts">
defineProps<{
  title: string
  description?: string
}>()
</script>

<template>
  <header class="mb-7 flex flex-wrap items-end justify-between gap-4 md:mb-8">
    <div class="min-w-0">
      <span class="ehs-title-rule" />
      <h1 class="ehs-page-title">
        {{ title }}
      </h1>
      <p
        v-if="description"
        class="mt-2 max-w-2xl text-sm leading-relaxed text-muted"
      >
        {{ description }}
      </p>
    </div>

    <div
      v-if="$slots.actions"
      class="flex flex-wrap items-center gap-2"
    >
      <slot name="actions" />
    </div>
  </header>
</template>
