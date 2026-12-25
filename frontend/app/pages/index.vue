<script setup lang="ts">
const { clear: clearSession } = useUserSession()

definePageMeta({
  middleware: ['authenticated'],
})

async function logout() {
  await clearSession()
  await navigateTo('/login')
}
</script>

<template>
  <div class="flex flex-col flex-1 min-w-0">
    <div>
      <UButton label="Logout" @click="logout" />
    </div>
  </div>
</template>
