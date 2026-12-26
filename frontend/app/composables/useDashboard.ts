import type { NavigationMenuItem } from '@nuxt/ui'
import { createSharedComposable } from '@vueuse/core'

// Same breakpoint as `USidebar`
const isDesktop = () => window.matchMedia('(min-width: 64rem)').matches

const _useDashboard = () => {
  const route = useRoute()
  const router = useRouter()
  const isSearchOpen = ref(false)

  const collapsed = useCookie<boolean>('sidebar-collapsed', { default: () => false })
  const isSidebarOpen = ref(!collapsed.value)

  watch(isSidebarOpen, (open) => {
    if (isDesktop()) {
      collapsed.value = !open
    }
  })

  defineShortcuts({
    'g-h': () => router.push('/'),
    'g-s': () => router.push('/settings'),
    'meta_k': {
      usingInput: true,
      handler: () => isSearchOpen.value = !isSearchOpen.value
    }
  })

  function closeSidebarOnMobile() {
    if (!isDesktop()) {
      isSidebarOpen.value = false
    }
  }

  // Primary nav + optional footer links. Add new routes here.
  const links = [[{
    label: 'Home',
    icon: 'i-lucide-house',
    to: '/',
    onSelect: closeSidebarOnMobile
  }, {
    label: 'Settings',
    to: '/settings',
    icon: 'i-lucide-settings',
    defaultOpen: true,
    type: 'trigger',
    children: [{
      label: 'General',
      to: '/settings',
      exact: true,
      onSelect: closeSidebarOnMobile
    }]
  }], [{
    label: 'Documentation',
    icon: 'i-lucide-book-open',
    to: 'https://ui.nuxt.com/docs/getting-started/installation/nuxt',
    target: '_blank'
  }]] satisfies NavigationMenuItem[][]

  watch(() => route.fullPath, () => {
    closeSidebarOnMobile()
  })

  return {
    isSearchOpen,
    isSidebarOpen,
    closeSidebarOnMobile,
    links
  }
}

export const useDashboard = createSharedComposable(_useDashboard)
