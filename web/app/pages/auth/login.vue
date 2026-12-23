<script setup lang="ts">
import * as z from 'zod'
import type { FormSubmitEvent, AuthFormField } from '@nuxt/ui'
import { useUser } from '~/plugins/userService'
import { getTokenCookie } from '~/utils/util'

const toast = useToast()
const config = useRuntimeConfig()

type GoogleTokenResponse = {
  credential?: string
}

type GoogleWindow = Window & {
  google?: {
    accounts?: {
      id?: {
        initialize: (options: {
          client_id: string
          callback: (response: GoogleTokenResponse) => void
          error_callback?: (error: unknown) => void
          auto_select?: boolean
          use_fedcm_for_prompt?: boolean
          cancel_on_tap_outside?: boolean
        }) => void
        prompt: () => void
      }
    }
  }
}

async function ensureGoogleScriptLoaded() {
  if (!import.meta.client) return false
  const w = window as GoogleWindow
  if (w.google?.accounts?.id) return true

  const existing = document.querySelector('script[src="https://accounts.google.com/gsi/client"]')
  if (existing) {
    await new Promise<void>(resolve => existing.addEventListener('load', () => resolve(), { once: true }))
    return Boolean((window as GoogleWindow).google?.accounts?.id)
  }

  await new Promise<void>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = 'https://accounts.google.com/gsi/client'
    script.async = true
    script.defer = true
    script.onload = () => resolve()
    script.onerror = () => reject(new Error('Failed to load Google script'))
    document.head.appendChild(script)
  })

  return Boolean((window as GoogleWindow).google?.accounts?.id)
}

async function handleGoogleProviderLogin() {
  if (!import.meta.client) return
  const clientId = config.public.googleClientId
  if (!clientId) {
    console.error('Missing NUXT_PUBLIC_GOOGLE_CLIENT_ID')
    return
  }

  const loaded = await ensureGoogleScriptLoaded()
  if (!loaded) return

  const w = window as GoogleWindow
  w.google?.accounts?.id?.initialize({
    client_id: clientId,
    callback: (response) => {
      const token = response.credential
      if (!token) return
      login(null, null, token)
    },
    auto_select: false,
    use_fedcm_for_prompt: false,
    cancel_on_tap_outside: true
  })

  w.google?.accounts?.id?.prompt()
}

const fields: AuthFormField[] = [{
  name: 'email',
  type: 'email',
  label: $t('email'),
  placeholder: $t('enterEmail'),
  required: true
}, {
  name: 'password',
  label: $t('password'),
  type: 'password',
  placeholder: $t('enterPassword'),
  required: true
}, {
  name: 'remember',
  label: $t('rememberMe'),
  type: 'checkbox'
}]

const providers = computed(() => config.public.googleClientId
  ? [{
      label: $t('auth.google'),
      icon: 'i-simple-icons-google',
      onClick: handleGoogleProviderLogin
    }]
  : [])

const schema = z.object({
  email: z.email($t('errors.invalidEmail')),
  password: z.string($t('errors.required')).min(8, $t('errors.passwordRules'))
})

type Schema = z.output<typeof schema>

async function onSubmit(payload: FormSubmitEvent<Schema>) {
  await login(payload.data.email, payload.data.password, null)
}

async function login(email: string | null, password: string | null, tokenGmail: string | null) {
  try {
    const { $userService } = useNuxtApp()
    const data = await $userService.login(email, password, tokenGmail)
    // Sem token = 202: conta sem acesso ao app, link de confirmação enviado.
    if (!data?.data?.token) {
      toast.add({
        title: $t('accessEmailSentTitle'),
        description: data?.message || $t('accessEmailSent'),
        icon: 'i-lucide-mail-check',
        color: 'info'
      })
      return
    }
    const token = getTokenCookie()
    token.value = { token: data.data.token }
    useUser().value = data.data
    navigateTo('/dashboard')
  } catch (e) {
    console.error(e)
    toast.add({
      title: $t('attention'),
      description: $t('errors.loginError'),
      icon: 'i-lucide-alert-triangle',
      color: 'error'
    })
  }
}
</script>

<template>
  <div class="mx-auto grid w-full max-w-6xl items-center gap-8 px-4 py-10 lg:grid-cols-[1.05fr_0.95fr] lg:px-6 lg:py-14">
    <section class="ehs-auth-panel hidden rounded-2xl p-8 lg:flex lg:min-h-[560px] lg:flex-col lg:justify-between">
      <div class="flex items-center gap-2.5 text-sm font-semibold text-white/90">
        <span class="ehs-brand-icon flex size-8 items-center justify-center rounded-lg">
          <UIcon
            name="i-lucide-shield-check"
            class="size-4"
          />
        </span>
        EHS Solutions
      </div>

      <div class="my-10">
        <h2 class="font-heading text-[2.4rem] font-semibold leading-[1.08] tracking-[-0.02em] text-white">
          {{ $t('auth.loginPanelTitle') }}
        </h2>
        <p class="mt-4 max-w-md text-sm leading-relaxed text-white/70">
          {{ $t('auth.loginPanelDescription') }}
        </p>

        <ul class="mt-8 space-y-4">
          <li class="flex items-start gap-3">
            <span class="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/10 text-[11px] font-semibold text-white/80">
              01
            </span>
            <div>
              <p class="text-sm font-medium text-white">
                {{ $t('auth.panelPointOneTitle') }}
              </p>
              <p class="mt-0.5 text-sm leading-relaxed text-white/60">
                {{ $t('auth.panelPointOneDescription') }}
              </p>
            </div>
          </li>
          <li class="flex items-start gap-3">
            <span class="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/10 text-[11px] font-semibold text-white/80">
              02
            </span>
            <div>
              <p class="text-sm font-medium text-white">
                {{ $t('auth.panelPointTwoTitle') }}
              </p>
              <p class="mt-0.5 text-sm leading-relaxed text-white/60">
                {{ $t('auth.panelPointTwoDescription') }}
              </p>
            </div>
          </li>
          <li class="flex items-start gap-3">
            <span class="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/10 text-[11px] font-semibold text-white/80">
              03
            </span>
            <div>
              <p class="text-sm font-medium text-white">
                {{ $t('auth.panelPointThreeTitle') }}
              </p>
              <p class="mt-0.5 text-sm leading-relaxed text-white/60">
                {{ $t('auth.panelPointThreeDescription') }}
              </p>
            </div>
          </li>
        </ul>
      </div>

      <p class="text-xs text-white/35">
        Orçamentos • EHS Solutions
      </p>
    </section>

    <section class="mx-auto w-full max-w-md">
      <div class="ehs-card p-6 md:p-8">
        <UAuthForm
          :schema="schema"
          :fields="fields"
          :providers="providers"
          :title="$t('login')"
          :description="$t('auth.loginSubtitle')"
          :submit="{ label: $t('login'), block: true }"
          :separator="providers.length ? $t('or') : undefined"
          icon="i-lucide-lock"
          @submit="onSubmit"
        >
          <template #description>
            {{ $t('dontHaveAccount') }}
            <ULink
              to="/auth/register"
              class="font-medium text-primary"
            >
              {{ $t('register') }}
            </ULink>
          </template>

          <template #password-hint>
            <a
              href="/user/reset-password"
              class="font-medium text-primary"
              tabindex="-1"
            >
              {{ $t('forgotPassword') }}
            </a>
          </template>
        </UAuthForm>
      </div>
    </section>
  </div>
</template>
