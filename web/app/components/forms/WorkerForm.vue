<script setup lang="ts">
import { computed, reactive, watch } from 'vue'
import { z } from 'zod'
import type { FormSubmitEvent } from '@nuxt/ui'
import type { Worker } from '~/utils/types'
import { formatCpf, isValidCpf, onlyDigits } from '~/utils/cpf'

const props = defineProps<{
  worker: Worker | null
  mode?: 'create' | 'edit'
}>()

const emit = defineEmits<{
  (e: 'submitted', data: Worker): void
}>()

const schema = z.object({
  name: z.string().trim().min(1, { message: $t('errors.required') }),
  email: z.email({ message: $t('errors.invalidEmail') }),
  phone: z.string().trim().min(1, { message: $t('errors.required') }),
  cpf: z.string()
    .min(1, { message: $t('errors.required') })
    .refine(value => isValidCpf(value), { message: $t('errors.invalidCpf') }),
  type: z.enum(['FUNCIONARIO', 'AJUDANTE', 'TERCEIRO'])
})

type Schema = z.infer<typeof schema>

const state = reactive<Schema>({
  name: props.worker?.name || '',
  email: props.worker?.email || '',
  phone: props.worker?.phone || '',
  cpf: onlyDigits(props.worker?.cpf),
  type: props.worker?.type || 'FUNCIONARIO'
})

watch(
  () => props.worker,
  (worker) => {
    state.name = worker?.name || ''
    state.email = worker?.email || ''
    state.phone = worker?.phone || ''
    state.cpf = onlyDigits(worker?.cpf)
    state.type = worker?.type || 'FUNCIONARIO'
  }
)

const cpfDisplay = computed({
  get: () => formatCpf(state.cpf),
  set: (value: string) => {
    state.cpf = onlyDigits(value).slice(0, 11)
  }
})

const typeItems = [
  { label: $t('worker.type.FUNCIONARIO'), id: 'FUNCIONARIO' },
  { label: $t('worker.type.AJUDANTE'), id: 'AJUDANTE' },
  { label: $t('worker.type.TERCEIRO'), id: 'TERCEIRO' }
]

function onSubmit(event: FormSubmitEvent<Schema>) {
  emit('submitted', {
    id: props.worker?.id,
    name: event.data.name,
    email: event.data.email,
    phone: event.data.phone,
    cpf: onlyDigits(event.data.cpf),
    type: event.data.type
  })
}
</script>

<template>
  <UForm
    :schema="schema"
    :state="state"
    class="space-y-6"
    @submit="onSubmit"
  >
    <UFormField
      :label="$t('worker.name')"
      name="name"
    >
      <UInput
        v-model="state.name"
        icon="i-lucide-user"
        :placeholder="$t('worker.form.namePlaceholder')"
        class="w-full"
      />
    </UFormField>

    <UFormField
      :label="$t('worker.email')"
      name="email"
    >
      <UInput
        v-model="state.email"
        icon="i-lucide-mail"
        :placeholder="$t('worker.form.emailPlaceholder')"
        class="w-full"
      />
    </UFormField>

    <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
      <UFormField
        :label="$t('worker.phone')"
        name="phone"
      >
        <UInput
          v-model="state.phone"
          icon="i-lucide-phone"
          :placeholder="$t('worker.form.phonePlaceholder')"
          class="w-full"
        />
      </UFormField>

      <UFormField
        :label="$t('worker.cpf')"
        name="cpf"
      >
        <UInput
          v-model="cpfDisplay"
          icon="i-lucide-id-card"
          :placeholder="$t('worker.form.cpfPlaceholder')"
          inputmode="numeric"
          maxlength="14"
          class="w-full"
        />
      </UFormField>
    </div>

    <UFormField
      :label="$t('worker.typeLabel')"
      name="type"
    >
      <USelectMenu
        v-model="state.type"
        :items="typeItems"
        value-key="id"
        class="w-full"
      />
    </UFormField>

    <slot />
  </UForm>
</template>
