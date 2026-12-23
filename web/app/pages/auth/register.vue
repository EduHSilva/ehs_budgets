<script setup lang="ts">
import * as z from 'zod'
import type { FormSubmitEvent, AuthFormField } from '@nuxt/ui'

const toast = useToast()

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
  name: 'password',
  label: $t('password'),
  type: 'password',
  placeholder: $t('enterPassword'),
  required: true
}]

const schema = z.object({
  email: z.email($t('errors.invalidEmail')),
  username: z.string($t('errors.required')),
  password: z.string($t('errors.required')).min(8, $t('errors.passwordRules'))
})

type Schema = z.output<typeof schema>

async function onSubmit(payload: FormSubmitEvent<Schema>) {
  const { $userService } = useNuxtApp()
  try {
    const data = await $userService.register(payload.data.username, payload.data.email, payload.data.password)
    if (!data) {
      toast.add({
        title: $t('attention'),
        description: $t('errors.registerError'),
        icon: 'i-lucide-alert-triangle',
        color: 'error'
      })
    } else {
      toast.add({
        title: $t('success'),
        description: $t('auth.registerSuccess'),
        icon: 'i-lucide-check-circle-2',
        color: 'success'
      })
      navigateTo('/auth/login')
    }
  } catch (e) {
    toast.add({
      title: $t('attention'),
      description: $t('errors.registerError'),
      icon: 'i-lucide-alert-triangle',
      color: 'error'
    })
    console.error(e)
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
        </UAuthForm>
      </div>
    </section>
  </div>
</template>
