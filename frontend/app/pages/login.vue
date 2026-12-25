<script setup lang="ts">
import type { FormError, FormSubmitEvent } from '@nuxt/ui'
import type { LoginRequest } from '~/types/api/user'

definePageMeta({
  layout: 'auth',
  middleware: 'guest',
})

const state = reactive({
  email: '',
  password: '',
})

type Schema = typeof state

function validate(state: Partial<Schema>): FormError[] {
  const errors = []
  if (!state.email) errors.push({ name: 'email', message: 'Required' })
  if (!state.password) errors.push({ name: 'password', message: 'Required' })
  return errors
}

// const toast = useToast()

async function onSubmit(event: FormSubmitEvent<Schema>) {
  const { fetch: refreshSession } = useUserSession()

  const payload: LoginRequest = {
    email: event.data.email,
    password: event.data.password,
  }

  try {
    await $fetch('api/login', {
      method: 'POST',
      body: payload,
    })

    await refreshSession()
    await navigateTo('/')
  } catch (e) {
    console.error('Login failed', e)
  }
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

    <UButton type="submit"> Submit </UButton>
  </UForm>
</template>
