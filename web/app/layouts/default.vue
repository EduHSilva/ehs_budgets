<script setup lang="ts">
const route = useRoute()
const runtimeConfig = useRuntimeConfig()
const showAuthCta = computed(() => !route.path.startsWith('/auth'))
const privacyUrl = computed(() => {
  const base = runtimeConfig.app.baseURL || '/'
  return `${base.endsWith('/') ? base : `${base}/`}privacidade/`
})
</script>

<template>
  <div class="flex min-h-dvh flex-col">
    <PublicHeader :show-auth-cta="showAuthCta" />
    <main class="flex-1">
      <slot />
    </main>
    <footer class="mt-auto border-t border-default/80 bg-[color-mix(in_srgb,var(--ui-ehs-surface)_70%,transparent)] px-4 py-5 text-sm text-muted backdrop-blur">
      <div class="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-2.5">
          <span class="ehs-brand-icon flex size-6 shrink-0 items-center justify-center rounded-md">
            <UIcon
              name="i-lucide-shield-check"
              class="size-3.5"
            />
          </span>
          <span>Orçamentos • EHS Solutions • © {{ new Date().getFullYear() }}</span>
        </div>
        <a
          :href="privacyUrl"
          class="text-primary hover:underline"
        >
          {{ $t('privacyPolicy') }}
        </a>
      </div>
    </footer>
  </div>
</template>
