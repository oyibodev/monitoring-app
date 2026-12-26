<template>
  <div class="flex h-svh overflow-hidden">
    <AppSidebar />

    <div class="flex min-h-0 min-w-0 flex-1 flex-col">
      <slot />
    </div>

    <AppSearch />
  </div>
</template>
