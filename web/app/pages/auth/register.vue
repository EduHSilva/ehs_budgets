<script setup lang="ts">
import * as z from 'zod'
import type { FormSubmitEvent, AuthFormField } from '@nuxt/ui'
import { getApiErrorMessage, getApiErrorStatus } from '~/utils/apiFetch'
import { formatCpf, isValidCpf, onlyDigits } from '~/utils/cpf'
import { getGoogleCredentialEmail, promptGoogleCredential } from '~/utils/googleAuth'

const toast = useToast()
const config = useRuntimeConfig()

const googleToken = ref<string | null>(null)
const googleEmail = ref<string | null>(null)
const googlePrompting = ref(false)
const googleClientEnabled = computed(() => Boolean(config.public.googleClientId))

const fields: AuthFormField[] = [{
  name: 'email',
  type: 'email',
  label: $t('email'),
  placeholder: $t('enterEmail'),
  required: true
}, {
  name: 'username',
  label: $t('username'),
  type: 'text',
  placeholder: $t('enterUsername'),
  required: true
}, {
  name: 'cpf',
  label: $t('cpf'),
  type: 'text',
  placeholder: $t('auth.cpfPlaceholder'),
  required: true
}, {
  name: 'password',
  label: $t('password'),
  type: 'password',
  placeholder: $t('enterPassword'),
  required: true
}]

const schema = z.object({
  email: z.email($t('errors.invalidEmail')),
  username: z.string($t('errors.required')),
  cpf: z.string($t('errors.required'))
    .min(1, $t('errors.required'))
    .refine(value => isValidCpf(value), $t('errors.invalidCpf')),
  password: z.string($t('errors.required')).min(8, $t('errors.passwordRules'))
})

type Schema = z.output<typeof schema>

function setCpfValue(state: Record<string, unknown>, value: string | number) {
  state.cpf = onlyDigits(String(value)).slice(0, 11)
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
      googleToken.value = token
      googleEmail.value = getGoogleCredentialEmail(token)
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

async function onSubmit(payload: FormSubmitEvent<Schema>) {
  const { $userService } = useNuxtApp()
  try {
    const data = await $userService.register(
      payload.data.username,
      payload.data.email,
      payload.data.password,
      onlyDigits(payload.data.cpf),
      googleToken.value
    )
    toast.add({
      title: $t('success'),
      description: data?.message || $t('auth.registerSuccess'),
      icon: 'i-lucide-check-circle-2',
      color: 'success'
    })
    navigateTo('/auth/login')
  } catch (e) {
    console.error(e)
    const status = getApiErrorStatus(e)
    let description = getApiErrorMessage(e)
    if (!description) {
      if (status === 409) description = $t('auth.registerConflict')
      else if (status === 400) description = $t('auth.registerInvalid')
      else description = $t('errors.registerError')
    }
    toast.add({
      title: $t('attention'),
      description,
      icon: 'i-lucide-alert-triangle',
      color: 'error'
    })
  }
}
</script>

<template>
  <div class="mx-auto grid w-full max-w-6xl items-center gap-8 px-4 py-10 lg:grid-cols-[1.05fr_0.95fr] lg:px-6 lg:py-14">
    <section class="ehs-auth-panel order-2 hidden rounded-2xl p-8 lg:order-1 lg:flex lg:min-h-[560px] lg:flex-col lg:justify-between">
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

    <section class="order-1 mx-auto w-full max-w-md lg:order-2">
      <div class="ehs-card p-6 md:p-8">
        <UAuthForm
          :schema="schema"
          :fields="fields"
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

          <template
            v-if="googleClientEnabled"
            #validation
          >
            <div class="rounded-xl border border-default bg-elevated/40 p-3.5">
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
                      <span class="min-w-0 truncate text-sm">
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
                      icon="i-simple-icons-google"
                      :loading="googlePrompting"
                      :label="$t('auth.linkGoogle')"
                      @click="selectGoogleAccount"
                    />
                  </div>
                </div>
              </div>
            </div>
          </template>
        </UAuthForm>
      </div>
    </section>
  </div>
</template>
