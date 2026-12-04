import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

declare module 'vue-router' {
  interface RouteMeta {
    /** Halaman hanya untuk user yang sudah login */
    requiresAuth?: boolean
    /** Halaman hanya untuk tamu (mis. login) */
    guestOnly?: boolean
    title?: string
  }
}

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/login',
      name: 'login',
      component: () => import('@/views/LoginView.vue'),
      meta: { guestOnly: true, title: 'Masuk' },
    },
    {
      path: '/',
      component: () => import('@/layouts/PortalLayout.vue'),
      meta: { requiresAuth: true },
      children: [
        {
          path: '',
          name: 'portal',
          component: () => import('@/views/PortalView.vue'),
          meta: { title: 'Portal Aplikasi' },
        },
        {
          path: 'app/:slug',
          name: 'app',
          component: () => import('@/views/AppPlaceholderView.vue'),
          meta: { title: 'Aplikasi' },
        },
      ],
    },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})

router.beforeEach(async (to) => {
  const auth = useAuthStore()
  await auth.restoreSession()

  if (to.meta.requiresAuth && !auth.isAuthenticated)
    return { name: 'login', query: to.fullPath !== '/' ? { redirect: to.fullPath } : undefined }
  if (to.meta.guestOnly && auth.isAuthenticated)
    return { name: 'portal' }
})

router.afterEach((to) => {
  document.title = to.meta.title ? `${to.meta.title} · Portal Kampus` : 'Portal Kampus'
})

export default router
