<script setup lang="ts">
import type { NavigationMenuItem } from '@nuxt/ui'

const { t } = useI18n()
const route = useRoute()
const appBase = useRuntimeConfig().app.baseURL

const isActive = (path: string) => route.path === path || route.path.startsWith(`${path}/`)

const mainItems = computed<NavigationMenuItem[]>(() => [
  { label: t('dashboard'), icon: 'i-lucide-house', to: '/dashboard', active: isActive('/dashboard') },
  { label: t('clients'), icon: 'i-lucide-users', to: '/clients', active: isActive('/clients') },
  { label: t('workers'), icon: 'i-lucide-hard-hat', to: '/workers', active: isActive('/workers') },
  { label: t('budgets'), icon: 'i-lucide-notebook', to: '/budgets', active: isActive('/budgets') },
  { label: t('kanban.title'), icon: 'i-lucide-kanban', to: '/kanban', active: isActive('/kanban') },
  { label: t('reminders'), icon: 'i-lucide-bell-dot', to: '/reminders', active: isActive('/reminders') }
])

const accountItems = computed<NavigationMenuItem[]>(() => [
  { label: t('account'), icon: 'i-lucide-circle-user', to: '/settings/account', active: isActive('/settings/account') },
  { label: t('nav.payments'), icon: 'i-lucide-wallet', to: '/settings/payments', active: isActive('/settings/payments') }
])

// Sidebar escura nos dois temas (tokens ehs-sidebar-*); o item ativo ganha
// barra de accent + gradiente suave em vez do preenchimento neutro do NU.
const navUi = {
  label: 'text-sidebar-muted',
  item: 'mb-0.5',
  link: 'h-10 rounded-lg px-3 text-[13.5px] font-medium text-sidebar-muted hover:text-sidebar-text hover:before:bg-white/6 data-[active=true]:text-sidebar-text',
  linkLeadingIcon: 'size-[18px] text-sidebar-muted group-hover:text-sidebar-text group-data-[state=open]:text-sidebar-text',
  linkTrailingBadge: '!ring-0 !bg-white/10 !text-sidebar-muted',
  linkTrailingIcon: 'text-sidebar-muted',
  childList: 'border-white/10',
  childLink: 'h-9 text-[13px] text-sidebar-muted hover:text-sidebar-text data-[active=true]:text-sidebar-text data-[active=true]:before:bg-white/6 hover:before:bg-white/6'
}

const privacyHref = computed(() => {
  const base = appBase || '/'
  return `${base.endsWith('/') ? base : `${base}/`}privacidade/`
})
const year = new Date().getFullYear()
</script>

<template>
  <UDashboardSidebar
    collapsible
    resizable
    :ui="{
      root: 'ehs-sidebar sticky top-0 hidden h-dvh shrink-0 lg:flex !border-e-0',
      header: 'border-b border-white/5',
      body: 'gap-2 px-3 py-5',
      footer: 'border-t border-white/5 px-4 py-4',
      handle: 'print:hidden'
    }"
  >
    <template #header="{ collapsed }">
      <NuxtLink
        to="/dashboard"
        class="flex min-w-0 items-center gap-2.5"
      >
        <span class="ehs-brand-icon flex size-9 shrink-0 items-center justify-center rounded-[10px]">
          <UIcon
            name="i-lucide-shield-check"
            class="size-[18px]"
          />
        </span>
        <span
          v-if="!collapsed"
          class="min-w-0 leading-tight"
        >
          <span class="block text-[10px] font-semibold uppercase tracking-[0.14em] text-sidebar-muted">EHS Solutions</span>
          <span class="block truncate font-heading text-[17px] font-semibold tracking-[-0.01em] text-sidebar-text">Orçamentos</span>
        </span>
      </NuxtLink>
    </template>

    <template #default="{ collapsed }">
      <p
        v-if="!collapsed"
        class="ehs-nav-caption"
      >
        {{ $t('nav.menu') }}
      </p>
      <UNavigationMenu
        :collapsed="collapsed"
        :items="mainItems"
        orientation="vertical"
        variant="pill"
        :ui="navUi"
      />

      <p
        v-if="!collapsed"
        class="ehs-nav-caption mt-4 border-t border-white/5 pt-4"
      >
        {{ $t('nav.account') }}
      </p>
      <UNavigationMenu
        :collapsed="collapsed"
        :items="accountItems"
        orientation="vertical"
        variant="pill"
        :class="collapsed ? 'mt-auto' : ''"
        :ui="navUi"
      />
    </template>

    <template #footer="{ collapsed }">
      <div
        v-if="!collapsed"
        class="flex flex-col gap-1 text-[11px] leading-relaxed text-sidebar-muted"
      >
        <a
          :href="privacyHref"
          class="transition-colors hover:text-sidebar-text"
        >{{ $t('privacyPolicy') }}</a>
        <span class="opacity-70">© {{ year }} EHS Solutions</span>
      </div>
      <div
        v-else
        class="flex justify-center"
      >
        <UIcon
          name="i-lucide-shield-check"
          class="size-4 text-sidebar-muted"
        />
      </div>
    </template>
  </UDashboardSidebar>
</template>
