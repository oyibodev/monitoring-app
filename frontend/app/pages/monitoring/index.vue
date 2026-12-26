<script setup lang="ts">
definePageMeta({
  middleware: ['authenticated']
})
</script>

<template>
  <div class="flex min-h-0 flex-1 flex-col min-w-0">
    <AppNavbar title="Monitoring" class="shrink-0" />

    <div class="min-h-0 flex-1 overflow-y-auto overscroll-none p-4 sm:p-6">
      <UEmpty
        icon="i-lucide-layout-dashboard"
        title="Monitoring"
        description="Add monitors, alerts, and reports here."
      />
    </div>
  </div>
</template>
