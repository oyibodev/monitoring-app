<script setup lang="ts">
const { user } = useUserSession()
</script>

<template>
  <UPageCard
    title="General"
    description="Example settings page. Replace with app-specific preferences."
    variant="subtle"
  >
    <p v-if="user" class="text-sm text-muted">
      Signed in as <span class="text-default font-medium">{{ user.email }}</span>
    </p>
  </UPageCard>
</template>
