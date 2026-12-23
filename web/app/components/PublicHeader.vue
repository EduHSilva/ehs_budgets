<script setup lang="ts">
defineProps<{
  showAuthCta?: boolean
}>()
</script>

<template>
  <header class="sticky top-0 z-40 border-b border-default/80 bg-[color-mix(in_srgb,var(--ui-ehs-bg)_82%,transparent)] backdrop-blur-md print:hidden">
    <div class="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-4">
      <NuxtLink
        to="/"
        class="flex min-w-0 items-center gap-2.5"
      >
        <span class="ehs-brand-icon flex size-9 shrink-0 items-center justify-center rounded-[10px]">
          <UIcon
            name="i-lucide-shield-check"
            class="size-[18px]"
          />
        </span>
        <span class="min-w-0 leading-tight">
          <span class="block text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">EHS Solutions</span>
          <span class="block truncate font-heading text-[17px] font-semibold tracking-[-0.01em]">Orçamentos</span>
        </span>
      </NuxtLink>

      <div class="flex shrink-0 items-center gap-2">
        <LocaleSwitch class="hidden sm:inline-flex" />
        <UColorModeButton
          size="sm"
          color="neutral"
          variant="ghost"
        />
        <template v-if="showAuthCta">
          <UButton
            to="/auth/login"
            color="neutral"
            variant="ghost"
            size="sm"
          >
            {{ $t('login') }}
          </UButton>
          <UButton
            to="/auth/register"
            size="sm"
          >
            {{ $t('register') }}
          </UButton>
        </template>
      </div>
    </div>
  </header>
</template>
