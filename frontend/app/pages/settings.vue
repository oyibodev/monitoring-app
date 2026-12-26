<script setup lang="ts">
import type { NavigationMenuItem } from '@nuxt/ui'

definePageMeta({
  middleware: ['authenticated']
})

// Example: secondary nav for a section (add links as you add settings pages)
const links = [[{
  label: 'General',
  icon: 'i-lucide-sliders-horizontal',
  to: '/settings',
  exact: true
}]] satisfies NavigationMenuItem[][]
</script>

<template>
  <div class="flex min-h-0 flex-1 flex-col min-w-0">
    <AppNavbar title="Settings" class="shrink-0" />

    <div class="flex shrink-0 items-center gap-1.5 min-h-12.25 border-b border-default px-4 sm:px-6">
      <UNavigationMenu :items="links" highlight class="-mx-1 flex-1" />
    </div>

    <div class="min-h-0 flex-1 overflow-y-auto overscroll-none p-4 sm:p-6 lg:py-12">
      <div class="flex flex-col gap-4 sm:gap-6 w-full lg:max-w-2xl mx-auto">
        <NuxtPage />
      </div>
    </div>
  </div>
</template>
