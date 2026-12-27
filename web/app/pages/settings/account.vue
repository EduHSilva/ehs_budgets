<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import ConfirmDialog from '~/components/ConfirmDialog.vue'
import { useUser } from '~/plugins/userService'
import type { UserDetails } from '~/utils/types'
import { getTokenCookie } from '~/utils/util'
import { formatCpf } from '~/utils/cpf'
import { getApiErrorMessage, getApiErrorStatus } from '~/utils/apiFetch'
import { getGoogleCredentialProfile, promptGoogleCredential } from '~/utils/googleAuth'

definePageMeta({ layout: 'app' })

const { t, locale, setLocale } = useI18n()
const toast = useToast()
const { $userService } = useNuxtApp()
const config = useRuntimeConfig()

const user = useUser()
const details = ref<UserDetails | null>(null)
const loading = ref(true)
const saving = ref(false)
const googleLinking = ref(false)
const googleUnlinking = ref(false)
const unlinkOpen = ref(false)

const googleLinked = computed(() => Boolean(user.value?.googleLinked))
const googleEmail = computed(() => user.value?.googleEmail || null)
const googleClientEnabled = computed(() => Boolean(config.public.googleClientId))
const displayCpf = computed(() => {
  const value = details.value?.cpf || user.value?.cpf
  return value ? formatCpf(value) : '-'
})

const form = reactive({
  username: '',
  email: ''
})

const languageItems = computed(() => ([
  { label: t('accountPage.languagePtBr'), value: 'pt' },
  { label: t('accountPage.languageEnUs'), value: 'en' }
]))

const language = computed({
  get: () => locale.value,
  set: (value: string) => setLocale(value as 'pt' | 'en')
})

const statusLabels: Record<string, string> = {
  OK: 'accountPage.statusOk',
  WAITING_CONFIRMATION: 'accountPage.statusWaiting',
  BLOCKED: 'accountPage.statusBlocked'
}

function statusLabel(value?: string) {
  if (!value) return '-'
  const key = statusLabels[value]
  return key ? t(key) : value
}

function statusColor(value?: string) {
  if (value === 'OK') return 'success'
  if (value === 'BLOCKED') return 'error'
  return 'warning'
}

function formatDate(value?: string | null) {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '-'
  return new Intl.DateTimeFormat(locale.value === 'en' ? 'en-US' : 'pt-BR', {
    dateStyle: 'medium',
    timeStyle: 'short'
  }).format(date)
}

const initials = computed(() => {
  const name = form.username || user.value?.username || ''
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(part => part.charAt(0).toUpperCase())
    .join('') || '?'
})

onMounted(async () => {
  const current = user.value
  if (!current?.id) {
    loading.value = false
    return
  }

  form.username = current.username ?? ''
  form.email = current.email ?? ''

  try {
    details.value = (await $userService.findById(current.id)).data
  } catch (e) {
    console.error(e)
    toast.add({
      title: t('attention'),
      description: t('accountPage.loadError'),
      icon: 'i-lucide-alert-triangle',
      color: 'error'
    })
  } finally {
    loading.value = false
  }
})

async function saveChanges() {
  const current = user.value
  if (!current?.id) return

  if (!form.username.trim()) {
    toast.add({
      title: t('attention'),
      description: t('errors.required'),
      icon: 'i-lucide-alert-triangle',
      color: 'error'
    })
    return
  }

  saving.value = true
  try {
    const response = await $userService.update(current.id, {
      username: form.username.trim(),
      email: form.email.trim()
    })

    details.value = response.data
    form.username = response.data.username
    form.email = response.data.email
    user.value = {
      ...current,
      username: response.data.username,
      email: response.data.email,
      cpf: response.data.cpf ?? current.cpf
    }

    toast.add({
      title: t('success'),
      description: t('accountPage.saved'),
      icon: 'i-lucide-check-circle-2',
      color: 'success'
    })
  } catch (e) {
    console.error(e)
    toast.add({
      title: t('attention'),
      description: t('errors.saveError'),
      icon: 'i-lucide-alert-triangle',
      color: 'error'
    })
  } finally {
    saving.value = false
  }
}

async function refreshSessionUser() {
  const current = user.value
  try {
    const response = await $userService.getUser()
    if (!response?.data) return false
    user.value = {
      ...current,
      ...response.data,
      token: response.data.token || current?.token || ''
    }
    if (response.data.token) {
      getTokenCookie().value = { token: response.data.token }
    }
    return true
  } catch (e) {
    console.error(e)
    return false
  }
}

function promptGoogleAccountError(error: unknown) {
  console.error(error)
  toast.add({
    title: t('attention'),
    description: t('auth.googlePromptError'),
    icon: 'i-lucide-alert-triangle',
    color: 'error'
  })
}

function handleLinkGoogle() {
  const clientId = config.public.googleClientId
  if (!clientId) {
    toast.add({
      title: t('attention'),
      description: t('auth.googleNotConfigured'),
      icon: 'i-lucide-alert-triangle',
      color: 'error'
    })
    return
  }

  void promptGoogleCredential(
    clientId,
    async (token) => {
      const profile = getGoogleCredentialProfile(token)
      const accountEmail = (user.value?.email || form.email || '').trim()
      const selectedEmail = profile.email?.trim() || ''

      if (!selectedEmail) {
        toast.add({
          title: t('attention'),
          description: t('accountPage.googleEmailUnknown'),
          icon: 'i-lucide-alert-triangle',
          color: 'error'
        })
        return
      }

      if (accountEmail && selectedEmail.toLowerCase() !== accountEmail.toLowerCase()) {
        toast.add({
          title: t('attention'),
          description: t('accountPage.googleEmailMismatch', {
            googleEmail: selectedEmail,
            email: accountEmail
          }),
          icon: 'i-lucide-alert-triangle',
          color: 'error'
        })
        return
      }

      googleLinking.value = true
      try {
        const response = await $userService.linkGoogle(token)
        const refreshed = await refreshSessionUser()
        if (!refreshed && user.value) {
          user.value = {
            ...user.value,
            googleLinked: true,
            googleEmail: selectedEmail
          }
        }
        toast.add({
          title: t('success'),
          description: response?.message || t('accountPage.googleLinkedSuccess'),
          icon: 'i-lucide-check-circle-2',
          color: 'success'
        })
      } catch (e) {
        console.error(e)
        const status = getApiErrorStatus(e)
        const fallback = status === 409
          ? t('accountPage.googleLinkConflict')
          : status === 400
            ? t('accountPage.googleEmailMismatchShort')
            : t('accountPage.googleLinkError')
        toast.add({
          title: t('attention'),
          description: getApiErrorMessage(e, fallback),
          icon: 'i-lucide-alert-triangle',
          color: 'error'
        })
      } finally {
        googleLinking.value = false
      }
    },
    promptGoogleAccountError
  )
}

async function confirmUnlinkGoogle() {
  googleUnlinking.value = true
  try {
    const response = await $userService.unlinkGoogle()
    const refreshed = await refreshSessionUser()
    if (!refreshed && user.value) {
      user.value = {
        ...user.value,
        googleLinked: false,
        googleEmail: null
      }
    }
    toast.add({
      title: t('success'),
      description: response?.message || t('accountPage.googleUnlinkedSuccess'),
      icon: 'i-lucide-check-circle-2',
      color: 'success'
    })
  } catch (e) {
    console.error(e)
    toast.add({
      title: t('attention'),
      description: getApiErrorMessage(e, t('accountPage.googleUnlinkError')),
      icon: 'i-lucide-alert-triangle',
      color: 'error'
    })
  } finally {
    googleUnlinking.value = false
    unlinkOpen.value = false
  }
}
</script>

<template>
  <div>
    <PageHeader
      :title="$t('accountPage.title')"
      :description="$t('accountPage.description')"
    />

    <div class="grid gap-6 xl:grid-cols-3">
      <UCard>
        <template #header>
          <h2 class="ehs-section-title">
            {{ $t('accountPage.profileCard') }}
          </h2>
        </template>

        <div class="space-y-5">
          <div class="flex items-center gap-4">
            <UAvatar
              :alt="form.username"
              :text="initials"
              size="xl"
            />
            <div class="min-w-0">
              <p class="truncate font-heading text-lg font-semibold">
                {{ form.username || '-' }}
              </p>
              <p class="truncate text-sm text-muted">
                {{ form.email || '-' }}
              </p>
            </div>
          </div>

          <USeparator />

          <div class="flex items-center justify-between gap-3">
            <span class="text-sm text-muted">{{ $t('accountPage.accountStatus') }}</span>
            <UBadge
              :color="statusColor(details?.status)"
              variant="subtle"
            >
              {{ statusLabel(details?.status) }}
            </UBadge>
          </div>

          <div class="space-y-2">
            <p class="ehs-eyebrow">
              {{ $t('accountPage.roles') }}
            </p>
            <div class="flex flex-wrap gap-1.5">
              <UBadge
                v-for="role in details?.roles ?? []"
                :key="role"
                color="primary"
                variant="subtle"
              >
                {{ role }}
              </UBadge>
              <span
                v-if="!details?.roles?.length"
                class="text-sm text-muted"
              >-</span>
            </div>
          </div>

          <div class="space-y-3 border-t border-default pt-4">
            <div class="flex items-center justify-between gap-3">
              <span class="text-sm text-muted">{{ $t('cpf') }}</span>
              <span class="text-sm font-medium">{{ displayCpf }}</span>
            </div>

            <div class="flex items-center justify-between gap-3">
              <span class="text-sm text-muted">{{ $t('accountPage.company') }}</span>
              <span class="text-sm font-medium">{{ details?.companyName || '-' }}</span>
            </div>

            <div class="flex items-center justify-between gap-3">
              <span class="text-sm text-muted">{{ $t('accountPage.createdAt') }}</span>
              <span class="text-sm">{{ formatDate(details?.createdDate) }}</span>
            </div>

            <div class="flex items-center justify-between gap-3">
              <span class="text-sm text-muted">{{ $t('accountPage.lastAccess') }}</span>
              <span class="text-sm">{{ formatDate(user?.lastLogin) }}</span>
            </div>
          </div>
        </div>
      </UCard>

      <UCard class="xl:col-span-2">
        <template #header>
          <h2 class="ehs-section-title">
            {{ $t('accountPage.personalInfo') }}
          </h2>
        </template>

        <div class="grid gap-4 md:grid-cols-2">
          <UInput
            v-model="form.username"
            :label="$t('accountPage.fullName')"
            autocomplete="name"
          />
          <UFormField
            :label="$t('email')"
            :help="$t('accountPage.emailHint')"
          >
            <UInput
              v-model="form.email"
              type="email"
              autocomplete="email"
              class="w-full"
            />
          </UFormField>
          <USelectMenu
            v-model="language"
            value-key="value"
            :items="languageItems"
            :label="$t('accountPage.language')"
            class="md:col-span-2"
          />
          <p class="text-sm text-muted md:col-span-2">
            {{ $t('accountPage.languageHint') }}
          </p>
        </div>

        <div class="mt-5 flex justify-end border-t border-default pt-5">
          <UButton
            :label="$t('accountPage.saveChanges')"
            icon="i-lucide-save"
            :loading="saving"
            :disabled="loading"
            @click="saveChanges"
          />
        </div>
      </UCard>

      <UCard class="xl:col-span-3">
        <template #header>
          <div class="flex items-center justify-between gap-3">
            <h2 class="ehs-section-title">
              {{ $t('accountPage.googleSection') }}
            </h2>
            <UBadge
              :color="googleLinked ? 'success' : 'neutral'"
              variant="subtle"
            >
              {{ googleLinked ? $t('accountPage.googleLinked') : $t('accountPage.googleNotLinked') }}
            </UBadge>
          </div>
        </template>

        <div class="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div class="flex items-start gap-3">
            <span class="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <UIcon
                name="i-simple-icons-google"
                class="size-5"
              />
            </span>
            <div class="min-w-0">
              <p class="text-sm font-medium">
                {{ googleLinked ? (googleEmail || $t('accountPage.googleLinked')) : $t('accountPage.googleNotLinked') }}
              </p>
              <p class="mt-0.5 text-sm text-muted">
                {{ $t('accountPage.googleHint') }}
              </p>
            </div>
          </div>

          <div class="flex flex-wrap gap-2">
            <UButton
              v-if="!googleLinked"
              :label="$t('accountPage.linkGoogle')"
              icon="i-simple-icons-google"
              :loading="googleLinking"
              :disabled="googleUnlinking || !googleClientEnabled"
              @click="handleLinkGoogle"
            />
            <UButton
              v-else
              :label="$t('accountPage.unlinkGoogle')"
              icon="i-lucide-unlink"
              color="error"
              variant="outline"
              :loading="googleUnlinking"
              :disabled="googleLinking"
              @click="unlinkOpen = true"
            />
          </div>
        </div>
      </UCard>
    </div>

    <ConfirmDialog
      v-model:open="unlinkOpen"
      :title="$t('accountPage.googleUnlinkTitle')"
      :description="$t('accountPage.googleUnlinkDescription')"
      :confirm-label="$t('accountPage.googleUnlinkConfirm')"
      :loading="googleUnlinking"
      @confirm="confirmUnlinkGoogle"
    />
  </div>
</template>
