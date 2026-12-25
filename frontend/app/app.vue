<script setup lang="ts">
useHead({
  meta: [{ name: 'viewport', content: 'width=device-width, initial-scale=1' }],
  link: [{ rel: 'icon', href: '/favicon.ico' }],
  htmlAttrs: {
    lang: 'en',
  },
})

const title = 'Nuxt Starter Template'
const description =
  "A clean slate for your next Nuxt app. Everything you need to start, nothing you'll delete. Nuxt UI, Tailwind CSS, TypeScript and ESLint, configured and ready to go."

useSeoMeta({
  title,
  description,
  ogTitle: title,
  ogDescription: description,
  ogImage: 'https://ui.nuxt.com/assets/templates/nuxt/starter-light.png',
  twitterCard: 'summary_large_image',
})

// const links = [
//   {
//     label: 'Docs',
//     to: 'https://ui.nuxt.com/docs/getting-started',
//     target: '_blank' as const,
//   },
//   {
//     label: 'Components',
//     to: 'https://ui.nuxt.com/docs/components',
//     target: '_blank' as const,
//   },
//   {
//     label: 'Templates',
//     to: 'https://ui.nuxt.com/templates',
//     target: '_blank' as const,
//   },
// ]

// type Health = { status: string }

// const { data: health, error, pending } = await useFetch<Health>('/api/health')

// console.log(health.value, error.value)
</script>

<template>
  <UApp>
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </UApp>
</template>
