<script setup lang="ts">
import * as z from 'zod'
import type { FormSubmitEvent, AuthFormField } from '@nuxt/ui'
import { useUser } from '~/plugins/userService'
import { getTokenCookie } from '~/utils/util'
import { getApiErrorMessage, getApiErrorStatus } from '~/utils/apiFetch'
import { promptGoogleCredential } from '~/utils/googleAuth'

const toast = useToast()
const config = useRuntimeConfig()

function handleGooglePromptError(error: unknown) {
  console.error(error)
  toast.add({
    title: $t('attention'),
    description: $t('auth.googlePromptError'),
    icon: 'i-lucide-alert-triangle',
    color: 'error'
  })
}

function handleGoogleProviderLogin() {
  const clientId = config.public.googleClientId
  if (!clientId) {
    console.error('Missing NUXT_PUBLIC_GOOGLE_CLIENT_ID')
    return
  }

  void promptGoogleCredential(
    clientId,
    token => login(null, null, token),
    handleGooglePromptError
  )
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
    const status = getApiErrorStatus(e)
    if (tokenGmail && status === 401) {
      toast.add({
        title: $t('auth.googleNotLinkedTitle'),
        description: $t('auth.googleNotLinked'),
        icon: 'i-lucide-unlink',
        color: 'warning'
      })
      return
    }
    toast.add({
      title: $t('attention'),
      description: tokenGmail ? getApiErrorMessage(e, $t('errors.loginError')) : $t('errors.loginError'),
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
