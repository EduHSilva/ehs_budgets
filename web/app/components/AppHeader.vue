<script setup lang="ts">
import type { DropdownMenuItem, NavigationMenuItem } from '@nuxt/ui'
import { useUser } from '~/plugins/userService'
import { clearSessionState } from '~/utils/util'

const { t } = useI18n()
const route = useRoute()
const user = useUser()
const appBase = useRuntimeConfig().app.baseURL

const menuOpen = ref(false)

watch(() => route.fullPath, () => {
  menuOpen.value = false
})

const initials = computed(() => {
  const name = user.value?.username || ''
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(part => part.charAt(0).toUpperCase())
    .join('') || '?'
})

const isActive = (path: string) => route.path === path || route.path.startsWith(`${path}/`)

const navigation = computed<NavigationMenuItem[]>(() => [
  { label: t('dashboard'), to: '/dashboard', icon: 'i-lucide-house' },
  { label: t('clients'), to: '/clients', icon: 'i-lucide-users' },
  { label: t('workers'), to: '/workers', icon: 'i-lucide-hard-hat' },
  { label: t('budgets'), to: '/budgets', icon: 'i-lucide-notebook' },
  { label: t('kanban.title'), to: '/kanban', icon: 'i-lucide-kanban' },
  { label: t('reminders'), to: '/reminders', icon: 'i-lucide-bell-dot' },
  { label: t('account'), to: '/settings/account', icon: 'i-lucide-circle-user' },
  { label: t('nav.payments'), to: '/settings/payments', icon: 'i-lucide-wallet' }
])

const section = computed(() => {
  const path = route.path
  if (path.startsWith('/clients')) return { label: t('clients'), icon: 'i-lucide-users' }
  if (path.startsWith('/workers')) return { label: t('workers'), icon: 'i-lucide-hard-hat' }
  if (path.startsWith('/budgets')) return { label: t('budgets'), icon: 'i-lucide-notebook' }
  if (path.startsWith('/kanban')) return { label: t('kanban.title'), icon: 'i-lucide-kanban' }
  if (path.startsWith('/reminders')) return { label: t('reminders'), icon: 'i-lucide-bell-dot' }
  if (path.startsWith('/settings/payments')) return { label: t('nav.payments'), icon: 'i-lucide-wallet' }
  if (path.startsWith('/settings')) return { label: t('accountPage.title'), icon: 'i-lucide-circle-user' }
  return { label: t('dashboard'), icon: 'i-lucide-house' }
})

async function handleLogout() {
  menuOpen.value = false
  user.value = null
  clearSessionState()
  await navigateTo('/auth/login', { replace: true })
}

function openPrivacy() {
  const base = appBase || '/'
  window.location.href = `${base.endsWith('/') ? base : `${base}/`}privacidade/`
}

const userMenuItems = computed<DropdownMenuItem[]>(() => [
  { label: t('account'), icon: 'i-lucide-circle-user', to: '/settings/account' },
  { label: t('nav.payments'), icon: 'i-lucide-wallet', to: '/settings/payments' },
  { label: t('privacyPolicy'), icon: 'i-lucide-shield-check', onSelect: openPrivacy },
  { type: 'separator' },
  { label: t('logout'), icon: 'i-lucide-log-out', color: 'error', onSelect: handleLogout }
])
</script>

<template>
  <header class="sticky top-0 z-30 border-b border-default/75 bg-[color-mix(in_srgb,var(--ui-ehs-bg)_82%,transparent)] backdrop-blur-md">
    <div class="flex h-16 items-center justify-between gap-3 px-4 md:px-8">
      <div class="flex min-w-0 items-center gap-3">
        <UButton
          class="lg:hidden"
          color="neutral"
          variant="ghost"
          size="sm"
          icon="i-lucide-menu"
          :aria-label="$t('openMenu')"
          :aria-expanded="menuOpen"
          aria-controls="mobile-nav"
          @click="menuOpen = true"
        />

        <NuxtLink
          to="/dashboard"
          class="flex min-w-0 items-center gap-2 lg:hidden"
        >
          <span class="ehs-brand-icon flex size-8 shrink-0 items-center justify-center rounded-lg">
            <UIcon
              name="i-lucide-shield-check"
              class="size-4"
            />
          </span>
          <span class="truncate font-heading text-base font-semibold tracking-[-0.01em]">Orçamentos</span>
        </NuxtLink>

        <div class="hidden min-w-0 items-center gap-2.5 lg:flex">
          <span class="flex size-9 shrink-0 items-center justify-center rounded-xl border border-default bg-[var(--ui-ehs-surface)] text-primary shadow-[var(--ui-ehs-shadow-card)]">
            <UIcon
              :name="section.icon"
              class="size-[18px]"
            />
          </span>
          <div class="min-w-0 leading-tight">
            <p class="ehs-eyebrow text-[10px]">
              EHS Solutions
            </p>
            <p class="truncate text-sm font-semibold text-default">
              {{ section.label }}
            </p>
          </div>
        </div>
      </div>

      <div class="flex shrink-0 items-center gap-1.5 sm:gap-2">
        <LocaleSwitch class="hidden sm:inline-flex" />
        <UColorModeButton
          size="sm"
          color="neutral"
          variant="ghost"
        />

        <span class="mx-0.5 hidden h-5 w-px bg-border sm:block" />

        <UDropdownMenu
          :items="userMenuItems"
          :ui="{ content: 'w-56' }"
        >
          <button
            type="button"
            class="inline-flex items-center gap-2 rounded-lg px-1.5 py-1 transition-colors hover:bg-elevated/70"
            :aria-label="$t('account')"
          >
            <span class="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/12 text-[11px] font-semibold text-primary">
              {{ initials }}
            </span>
            <span class="hidden max-w-[9rem] truncate text-[13px] font-medium text-default md:inline">
              {{ user?.username }}
            </span>
            <UIcon
              name="i-lucide-chevron-down"
              class="hidden size-3.5 text-muted md:block"
            />
          </button>
        </UDropdownMenu>
      </div>
    </div>

    <USlideover
      v-model:open="menuOpen"
      side="left"
      title="Orçamentos"
      description="EHS Solutions"
      :ui="{
        content: 'max-w-[19rem] bg-[var(--ui-ehs-surface)]',
        body: 'flex flex-col gap-1 p-3'
      }"
    >
      <template #body>
        <nav
          id="mobile-nav"
          class="flex flex-col gap-0.5"
        >
          <NuxtLink
            v-for="item in navigation"
            :key="String(item.to)"
            :to="item.to"
            class="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors"
            :class="isActive(String(item.to))
              ? 'bg-primary/10 text-primary'
              : 'text-default hover:bg-elevated/60'"
          >
            <UIcon
              :name="item.icon"
              class="size-[18px] shrink-0"
            />
            <span class="truncate">{{ item.label }}</span>
          </NuxtLink>
        </nav>

        <USeparator class="my-3" />

        <div class="mt-auto space-y-3 px-1 pb-1">
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs font-medium text-muted">{{ $t('accountPage.language') }}</span>
            <LocaleSwitch />
          </div>
          <div class="flex items-center gap-2.5 rounded-xl border border-default bg-elevated/40 p-2.5">
            <span class="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/12 text-xs font-semibold text-primary">
              {{ initials }}
            </span>
            <div class="min-w-0 flex-1">
              <p class="truncate text-sm font-medium">
                {{ user?.username }}
              </p>
              <p class="truncate text-xs text-muted">
                {{ user?.email }}
              </p>
            </div>
          </div>
          <UButton
            block
            color="error"
            variant="soft"
            size="sm"
            icon="i-lucide-log-out"
            :label="$t('logout')"
            @click="handleLogout"
          />
        </div>
      </template>
    </USlideover>
  </header>
</template>
