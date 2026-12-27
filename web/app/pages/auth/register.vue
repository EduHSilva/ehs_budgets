<script setup lang="ts">
import * as z from 'zod'
import type { FormSubmitEvent, AuthFormField } from '@nuxt/ui'
import { getApiErrorCode, getApiErrorMessage, getApiErrorStatus } from '~/utils/apiFetch'
import { formatCpf, isValidCpf, onlyDigits } from '~/utils/cpf'
import { getGoogleCredentialProfile, promptGoogleCredential } from '~/utils/googleAuth'

const toast = useToast()
const config = useRuntimeConfig()

const authFormRef = useTemplateRef('authFormRef')

type AuthFormApi = {
  state: Record<string, unknown>
  formRef?: {
    setErrors: (errors: { name?: string, message: string }[], name?: string | RegExp) => void
    clear: (name?: string | RegExp) => void
  }
}

function getAuthForm(): AuthFormApi | undefined {
  return authFormRef.value as unknown as AuthFormApi | undefined
}

const googleToken = ref<string | null>(null)
const googleEmail = ref<string | null>(null)
const googlePrompting = ref(false)
const usernameEditedByUser = ref(false)
const googleClientEnabled = computed(() => Boolean(config.public.googleClientId))

type RegisterError = {
  message: string
  cpfConflict: boolean
}

const registerError = ref<RegisterError | null>(null)
const registerSuccessOpen = ref(false)
const registerSuccessMessage = ref('')

const fields = computed<AuthFormField[]>(() => [{
  name: 'email',
  type: 'email',
  label: $t('email'),
  placeholder: $t('enterEmail'),
  autocomplete: 'email',
  required: true,
  validateOnInputDelay: 0,
  defaultValue: ''
}, {
  name: 'username',
  label: $t('username'),
  type: 'text',
  placeholder: $t('enterUsername'),
  autocomplete: 'name',
  required: true,
  validateOnInputDelay: 0,
  defaultValue: ''
}, {
  name: 'cpf',
  label: $t('cpf'),
  type: 'text',
  placeholder: $t('auth.cpfPlaceholder'),
  inputmode: 'numeric',
  autocomplete: 'off',
  maxlength: 14,
  required: true,
  validateOnInputDelay: 0,
  defaultValue: ''
}, {
  name: 'password',
  label: $t('password'),
  type: 'password',
  placeholder: $t('enterPassword'),
  autocomplete: 'new-password',
  required: true,
  validateOnInputDelay: 0,
  defaultValue: ''
}])

function createRegisterSchema() {
  return z.object({
    email: z.string($t('errors.required'))
      .trim()
      .min(1, $t('errors.required'))
      .refine(value => z.email().safeParse(value).success, $t('errors.invalidEmail')),
    username: z.string($t('errors.required'))
      .trim()
      .min(1, $t('errors.required')),
    cpf: z.string($t('errors.required'))
      .min(1, $t('errors.required'))
      .refine(value => isValidCpf(value), $t('errors.invalidCpf')),
    password: z.string($t('errors.required')).min(8, $t('errors.passwordRules'))
  })
}

const schema = computed(() => createRegisterSchema())

type Schema = z.output<ReturnType<typeof createRegisterSchema>>

function clearFieldError(name: string) {
  getAuthForm()?.formRef?.clear(name)
}

function setFieldError(name: string, message: string) {
  getAuthForm()?.formRef?.setErrors([{ name, message }])
}

function setCpfValue(state: Record<string, unknown>, value: string | number) {
  state.cpf = onlyDigits(String(value)).slice(0, 11)
  if (registerError.value) registerError.value = null
  clearFieldError('cpf')
}

function onUsernameInput() {
  usernameEditedByUser.value = true
}

function selectGoogleAccount() {
  const clientId = config.public.googleClientId
  if (!clientId) {
    toast.add({
      title: $t('attention'),
      description: $t('auth.googleNotConfigured'),
      icon: 'i-lucide-alert-triangle',
      color: 'error'
    })
    return
  }

  googlePrompting.value = true
  void promptGoogleCredential(
    clientId,
    (token) => {
      const profile = getGoogleCredentialProfile(token)
      googleToken.value = token
      googleEmail.value = profile.email

      const form = getAuthForm()
      if (form?.state) {
        if (profile.email) form.state.email = profile.email
        if (profile.name && (!usernameEditedByUser.value || !String(form.state.username || '').trim())) {
          form.state.username = profile.name
        }
      }
      registerError.value = null
      form?.formRef?.clear()

      toast.add({
        title: $t('auth.googleSelected'),
        description: googleEmail.value
          ? $t('auth.googleSelectedEmail', { email: googleEmail.value })
          : $t('auth.googleSelectedHint'),
        icon: 'i-simple-icons-google',
        color: 'info'
      })
    },
    (error) => {
      console.error(error)
      toast.add({
        title: $t('attention'),
        description: $t('auth.googlePromptError'),
        icon: 'i-lucide-alert-triangle',
        color: 'error'
      })
    }
  ).finally(() => {
    googlePrompting.value = false
  })
}

function removeGoogleSelection() {
  googleToken.value = null
  googleEmail.value = null
}

watch(
  () => {
    const state = getAuthForm()?.state
    if (!state) return []
    return [state.email, state.username, state.cpf, state.password]
  },
  () => {
    if (registerError.value) registerError.value = null
  }
)

function handleRegisterError(error: unknown) {
  const status = getApiErrorStatus(error)
  const code = getApiErrorCode(error)
  const backendMessage = getApiErrorMessage(error, '')

  if (status === 409) {
    const isGoogleConflict = /google/i.test(backendMessage) || Boolean(code?.toUpperCase().includes('GOOGLE'))
    if (isGoogleConflict) {
      registerError.value = {
        message: backendMessage || $t('auth.registerConflict'),
        cpfConflict: false
      }
      return
    }

    const fieldMessage = backendMessage || $t('auth.cpfConflict')
    setFieldError('cpf', fieldMessage)
    registerError.value = {
      message: backendMessage || $t('auth.cpfConflictGuidance'),
      cpfConflict: true
    }
    return
  }

  let message = backendMessage
  if (!message) {
    message = status === 400 ? $t('auth.registerInvalid') : $t('errors.registerError')
  }
  registerError.value = { message, cpfConflict: false }
}

async function onSubmit(payload: FormSubmitEvent<Schema>) {
  registerError.value = null
  const { $userService } = useNuxtApp()
  try {
    const data = await $userService.register(
      payload.data.username.trim(),
      payload.data.email.trim(),
      payload.data.password,
      onlyDigits(payload.data.cpf),
      googleToken.value
    )
    registerSuccessMessage.value = data?.message || $t('auth.registerSuccess')
    registerSuccessOpen.value = true
  } catch (e) {
    console.error(e)
    handleRegisterError(e)
  }
}

async function goToLogin() {
  registerSuccessOpen.value = false
  await navigateTo('/auth/login')
}
</script>

<template>
  <div>
    <div class="mx-auto grid w-full max-w-6xl items-center gap-8 px-4 py-10 lg:grid-cols-[1.05fr_0.95fr] lg:px-6 lg:py-14">
      <section class="ehs-auth-panel order-2 hidden min-w-0 rounded-2xl p-8 lg:order-1 lg:flex lg:min-h-[560px] lg:flex-col lg:justify-between">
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
            {{ $t('auth.registerPanelTitle') }}
          </h2>
          <p class="mt-4 max-w-md text-sm leading-relaxed text-white/70">
            {{ $t('auth.registerPanelDescription') }}
          </p>

          <div class="mt-8 grid gap-3 sm:grid-cols-2">
            <div class="rounded-xl border border-white/12 bg-white/[0.06] p-4">
              <p class="text-xs uppercase tracking-[0.1em] text-white/50">
                {{ $t('auth.registerStatOne') }}
              </p>
              <p class="mt-1.5 font-heading text-2xl font-semibold text-white">
                {{ $t('auth.registerStatOneValue') }}
              </p>
            </div>
            <div class="rounded-xl border border-white/12 bg-white/[0.06] p-4">
              <p class="text-xs uppercase tracking-[0.1em] text-white/50">
                {{ $t('auth.registerStatTwo') }}
              </p>
              <p class="mt-1.5 font-heading text-2xl font-semibold text-white">
                {{ $t('auth.registerStatTwoValue') }}
              </p>
            </div>
            <div class="rounded-xl border border-white/12 bg-white/[0.04] p-4 sm:col-span-2">
              <p class="text-sm font-medium text-white">
                {{ $t('auth.registerHintTitle') }}
              </p>
              <p class="mt-1 text-sm leading-relaxed text-white/60">
                {{ $t('auth.registerHintDescription') }}
              </p>
            </div>
          </div>
        </div>

        <p class="text-xs text-white/35">
          Orçamentos • EHS Solutions
        </p>
      </section>

      <section class="order-1 mx-auto w-full min-w-0 max-w-md lg:order-2">
        <div class="ehs-card p-5 sm:p-6 md:p-8">
          <UAuthForm
            ref="authFormRef"
            :schema="schema"
            :fields="fields"
            :validate-on="['blur', 'input', 'change']"
            :title="$t('register')"
            :description="$t('auth.registerSubtitle')"
            icon="i-lucide-user-plus"
            :submit="{ label: $t('register'), block: true }"
            @submit="onSubmit"
          >
            <template #description>
              {{ $t('haveAccount') }}
              <ULink
                to="/auth/login"
                class="font-medium text-primary"
              >
                {{ $t('login') }}
              </ULink>
            </template>

            <template #email-field="{ state }">
              <UInput
                v-model="state.email"
                type="email"
                class="w-full"
                :placeholder="$t('enterEmail')"
                autocomplete="email"
                :disabled="Boolean(googleToken)"
              />
            </template>

            <template
              v-if="googleToken && googleEmail"
              #email-help
            >
              {{ $t('auth.googleEmailLockedHint') }}
            </template>

            <template #username-field="{ state }">
              <UInput
                v-model="state.username"
                type="text"
                class="w-full"
                :placeholder="$t('enterUsername')"
                autocomplete="name"
                @update:model-value="onUsernameInput"
              />
            </template>

            <template #cpf-field="{ state }">
              <UInput
                :model-value="formatCpf(String(state.cpf || ''))"
                icon="i-lucide-id-card"
                :placeholder="$t('auth.cpfPlaceholder')"
                inputmode="numeric"
                autocomplete="off"
                maxlength="14"
                class="w-full"
                @update:model-value="value => setCpfValue(state, value)"
              />
            </template>

            <template #validation>
              <div class="space-y-3">
                <div
                  v-if="registerError"
                  role="alert"
                  class="rounded-xl border border-error/30 bg-error/10 p-3.5 text-sm"
                >
                  <div class="flex items-start gap-2.5">
                    <UIcon
                      name="i-lucide-alert-triangle"
                      class="mt-0.5 size-4 shrink-0 text-error"
                    />
                    <div class="min-w-0 space-y-2">
                      <p class="break-words font-medium text-default">
                        {{ registerError.message }}
                      </p>
                      <p
                        v-if="registerError.cpfConflict && registerError.message !== $t('auth.cpfConflictGuidance')"
                        class="break-words leading-relaxed text-muted"
                      >
                        {{ $t('auth.cpfConflictGuidance') }}
                      </p>
                      <UButton
                        v-if="registerError.cpfConflict"
                        to="/auth/login"
                        size="xs"
                        variant="soft"
                        icon="i-lucide-log-in"
                        :label="$t('auth.goToLogin')"
                      />
                    </div>
                  </div>
                </div>

                <div
                  v-if="googleClientEnabled"
                  class="rounded-xl border border-default bg-elevated/40 p-3.5"
                >
                  <div class="flex items-start gap-3">
                    <span class="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <UIcon
                        name="i-simple-icons-google"
                        class="size-4"
                      />
                    </span>
                    <div class="min-w-0 flex-1">
                      <p class="text-sm font-medium">
                        {{ $t('auth.googleLinkOptionalTitle') }}
                      </p>
                      <p class="mt-0.5 text-xs leading-relaxed text-muted">
                        {{ $t('auth.googleLinkOptionalHint') }}
                      </p>
                      <div class="mt-3">
                        <div
                          v-if="googleToken"
                          class="flex flex-wrap items-center justify-between gap-2"
                        >
                          <span
                            class="min-w-0 max-w-full truncate text-sm"
                            :title="googleEmail || undefined"
                          >
                            {{ googleEmail
                              ? $t('auth.googleSelectedEmail', { email: googleEmail })
                              : $t('auth.googleSelected') }}
                          </span>
                          <UButton
                            color="neutral"
                            variant="ghost"
                            size="xs"
                            :label="$t('auth.googleRemove')"
                            @click="removeGoogleSelection"
                          />
                        </div>
                        <UButton
                          v-else
                          color="neutral"
                          variant="outline"
                          size="sm"
                          block
                          icon="i-simple-icons-google"
                          :loading="googlePrompting"
                          :label="$t('auth.linkGoogle')"
                          @click="selectGoogleAccount"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </template>
          </UAuthForm>
        </div>
      </section>
    </div>

    <UModal
      v-model:open="registerSuccessOpen"
      :title="$t('auth.registerSuccessTitle')"
      :dismissible="false"
      :close="false"
      class="max-w-md"
    >
      <template #body>
        <div class="space-y-3 text-sm">
          <p class="break-words font-medium text-default">
            {{ registerSuccessMessage }}
          </p>
          <p class="leading-relaxed text-muted">
            {{ $t('auth.registerSuccessGuidance') }}
          </p>
        </div>
      </template>

      <template #footer>
        <div class="flex w-full justify-end">
          <UButton
            :label="$t('auth.goToLogin')"
            icon="i-lucide-log-in"
            @click="goToLogin"
          />
        </div>
      </template>
    </UModal>
  </div>
</template>
