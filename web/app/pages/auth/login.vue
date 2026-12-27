<script setup lang="ts">
import * as z from 'zod'
import type { FormSubmitEvent, AuthFormField } from '@nuxt/ui'
import { useUser } from '~/plugins/userService'
import { getTokenCookie } from '~/utils/util'
import { getApiErrorCode, getApiErrorMessage, getApiErrorStatus } from '~/utils/apiFetch'
import { getGoogleCredentialEmail, promptGoogleCredential } from '~/utils/googleAuth'
import { isValidCpf } from '~/utils/cpf'
import type { DefaultResponse, User } from '~/utils/types'

const toast = useToast()
const config = useRuntimeConfig()

const googleLinkOpen = ref(false)
const googleLinkToken = ref<string | null>(null)
const googleLinkEmail = ref<string | null>(null)
const googleLinkPassword = ref('')
const googleLinkError = ref('')
const googleLinkSubmitting = ref(false)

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
    toast.add({
      title: $t('attention'),
      description: $t('auth.googleNotConfigured'),
      icon: 'i-lucide-alert-triangle',
      color: 'error'
    })
    return
  }

  void promptGoogleCredential(
    clientId,
    token => handleGoogleLogin(token),
    handleGooglePromptError
  )
}

const fields = computed<AuthFormField[]>(() => [{
  name: 'email',
  type: 'text',
  label: $t('auth.loginIdentifier'),
  placeholder: $t('auth.loginIdentifierPlaceholder'),
  help: $t('auth.loginIdentifierHelp'),
  autocomplete: 'username',
  inputmode: 'text',
  autocapitalize: 'off',
  spellcheck: 'false',
  required: true,
  validateOnInputDelay: 0,
  defaultValue: ''
}, {
  name: 'password',
  label: $t('password'),
  type: 'password',
  placeholder: $t('enterPassword'),
  autocomplete: 'current-password',
  required: true,
  validateOnInputDelay: 0,
  defaultValue: ''
}, {
  name: 'remember',
  label: $t('rememberMe'),
  type: 'checkbox'
}])

const providers = computed(() => config.public.googleClientId
  ? [{
      label: $t('auth.google'),
      icon: 'i-simple-icons-google',
      onClick: handleGoogleProviderLogin
    }]
  : [])

function isValidEmailOrCpf(value: string) {
  const trimmed = value.trim()
  if (trimmed.includes('@')) return z.email().safeParse(trimmed).success
  return isValidCpf(trimmed)
}

function createLoginSchema() {
  return z.object({
    email: z.string($t('errors.required'))
      .trim()
      .min(1, $t('errors.required'))
      .refine(value => isValidEmailOrCpf(value), $t('errors.invalidIdentifier')),
    password: z.string($t('errors.required')).min(8, $t('errors.passwordRules'))
  })
}

const schema = computed(() => createLoginSchema())

type Schema = z.output<ReturnType<typeof createLoginSchema>>

type LoginSuccessOutcome = { kind: 'success', data: DefaultResponse<User> }
type GoogleLinkOutcome = { kind: 'googleLinkRequired', email: string | null, tokenGmail: string }
type LoginErrorOutcome = { kind: 'error', status?: number, message: string }
type LoginOutcome = LoginSuccessOutcome | GoogleLinkOutcome | LoginErrorOutcome

async function performLogin(email: string | null, password: string | null, tokenGmail: string | null): Promise<LoginOutcome> {
  try {
    const { $userService } = useNuxtApp()
    const data = await $userService.login(email, password, tokenGmail)
    return { kind: 'success', data }
  } catch (e) {
    console.error(e)
    const status = getApiErrorStatus(e)
    const code = getApiErrorCode(e)
    if (tokenGmail && !password && status === 409 && code === 'GOOGLE_LINK_REQUIRED') {
      return {
        kind: 'googleLinkRequired',
        email: getGoogleCredentialEmail(tokenGmail),
        tokenGmail
      }
    }
    return {
      kind: 'error',
      status,
      message: getApiErrorMessage(e, '')
    }
  }
}

function applyLoginSuccess(data: DefaultResponse<User>) {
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
  clearNuxtData()
  navigateTo('/dashboard')
}

async function onSubmit(payload: FormSubmitEvent<Schema>) {
  const outcome = await performLogin(payload.data.email.trim(), payload.data.password, null)
  if (outcome.kind === 'success') {
    applyLoginSuccess(outcome.data)
    return
  }
  const description = outcome.kind === 'error' && outcome.message
    ? outcome.message
    : $t('errors.loginError')
  toast.add({
    title: $t('attention'),
    description,
    icon: 'i-lucide-alert-triangle',
    color: 'error'
  })
}

async function handleGoogleLogin(token: string) {
  const outcome = await performLogin(null, null, token)
  if (outcome.kind === 'success') {
    applyLoginSuccess(outcome.data)
    return
  }
  if (outcome.kind === 'googleLinkRequired') {
    googleLinkToken.value = outcome.tokenGmail
    googleLinkEmail.value = outcome.email || getGoogleCredentialEmail(token)
    googleLinkPassword.value = ''
    googleLinkError.value = ''
    googleLinkOpen.value = true
    return
  }
  if (outcome.status === 401) {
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
    description: outcome.message || $t('errors.loginError'),
    icon: 'i-lucide-alert-triangle',
    color: 'error'
  })
}

async function confirmGoogleLink() {
  if (!googleLinkToken.value || googleLinkSubmitting.value) return

  if (!googleLinkPassword.value) {
    googleLinkError.value = $t('errors.required')
    return
  }

  googleLinkSubmitting.value = true
  googleLinkError.value = ''
  const outcome = await performLogin(null, googleLinkPassword.value, googleLinkToken.value)
  googleLinkSubmitting.value = false

  if (outcome.kind === 'success') {
    googleLinkOpen.value = false
    googleLinkPassword.value = ''
    applyLoginSuccess(outcome.data)
    return
  }
  if (outcome.kind === 'googleLinkRequired') {
    googleLinkError.value = $t('auth.googleNotLinked')
    return
  }
  if (outcome.status === 400) {
    googleLinkError.value = outcome.message || $t('auth.googleLinkWrongPassword')
    return
  }
  if (outcome.status === 401) {
    googleLinkError.value = outcome.message || $t('auth.googleNotLinked')
    return
  }
  if (outcome.status === 409) {
    googleLinkError.value = outcome.message || $t('auth.googleLinkConflict')
    return
  }
  googleLinkError.value = outcome.message || $t('auth.googleLinkError')
}

watch(googleLinkOpen, (open) => {
  if (open) return
  googleLinkPassword.value = ''
  googleLinkError.value = ''
  googleLinkSubmitting.value = false
})
</script>

<template>
  <div>
    <div class="mx-auto grid w-full max-w-6xl items-center gap-8 px-4 py-10 lg:grid-cols-[1.05fr_0.95fr] lg:px-6 lg:py-14">
      <section class="ehs-auth-panel hidden min-w-0 rounded-2xl p-8 lg:flex lg:min-h-[560px] lg:flex-col lg:justify-between">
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

      <section class="mx-auto w-full min-w-0 max-w-md">
        <div class="ehs-card p-5 sm:p-6 md:p-8">
          <UAuthForm
            :schema="schema"
            :fields="fields"
            :providers="providers"
            :validate-on="['blur', 'input', 'change']"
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

    <UModal
      v-model:open="googleLinkOpen"
      :title="$t('auth.googleLinkTitle')"
      :dismissible="!googleLinkSubmitting"
      class="max-w-md"
    >
      <template #body>
        <form
          class="space-y-4"
          novalidate
          @submit.prevent="confirmGoogleLink"
        >
          <p class="text-sm leading-relaxed text-muted">
            <template v-if="googleLinkEmail">
              {{ $t('auth.googleLinkPrompt', { email: googleLinkEmail }) }}
            </template>
            <template v-else>
              {{ $t('auth.googleLinkPromptFallback') }}
            </template>
          </p>
          <UFormField
            :label="$t('password')"
            :error="googleLinkError"
            name="googleLinkPassword"
          >
            <UInput
              v-model="googleLinkPassword"
              type="password"
              class="w-full"
              :placeholder="$t('enterPassword')"
              autocomplete="current-password"
              :disabled="googleLinkSubmitting"
            />
          </UFormField>
        </form>
      </template>

      <template #footer>
        <div class="flex w-full flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <UButton
            color="neutral"
            variant="ghost"
            :label="$t('cancel')"
            :disabled="googleLinkSubmitting"
            @click="googleLinkOpen = false"
          />
          <UButton
            :label="$t('auth.googleLinkConfirm')"
            icon="i-lucide-link"
            :loading="googleLinkSubmitting"
            @click="confirmGoogleLink"
          />
        </div>
      </template>
    </UModal>
  </div>
</template>
