<script setup lang="ts">
import type { FormError, FormSubmitEvent } from '@nuxt/ui'
import type { RegisterRequest, UserResponse } from '~/types/api/user'

definePageMeta({
  layout: 'auth',
  middleware: 'guest',
})

const state = reactive({
  email: '',
  password: '',
  confirmPassword: '',
})

type Schema = typeof state

function validate(state: Partial<Schema>): FormError[] {
  const errors = []
  if (!state.email) errors.push({ name: 'email', message: 'Required' })
  if (!state.password) errors.push({ name: 'password', message: 'Required' })
  if (!state.confirmPassword)
    errors.push({ name: 'confirmPassword', message: 'Required' })
  if (state.password !== state.confirmPassword)
    errors.push({ name: 'password', message: 'Passwords need to match' })
  return errors
}

async function onSubmit(event: FormSubmitEvent<Schema>) {
  try {
    const payload: RegisterRequest = {
      email: event.data.email,
      plainPassword: event.data.password,
    }

    const config = useRuntimeConfig()
    const res = await $fetch<UserResponse>(`${config.public.apiBase}/users`, {
      method: 'POST',
      body: payload,
      headers: {
        Accept: 'application/ld+json',
        'Content-Type': 'application/ld+json',
      },
    })

    console.log(res)

    await navigateTo('/')
  } catch (e) {
    console.log(e)
  }
  console.log(event.data)
}
</script>

<template>
  <UForm
    :validate="validate"
    :state="state"
    class="space-y-4"
    @submit="onSubmit"
  >
    <UFormField label="Email" name="email">
      <UInput v-model="state.email" />
    </UFormField>

    <UFormField label="Password" name="password">
      <UInput v-model="state.password" type="password" />
    </UFormField>

    <UFormField label="Confirm Password" name="confirmPassword">
      <UInput v-model="state.confirmPassword" type="password" />
    </UFormField>

    <UButton type="submit"> Submit </UButton>
  </UForm>
</template>
