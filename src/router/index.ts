import type { UserRole } from '@/types/auth'
import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { akademikRoutes } from './akademik'

declare module 'vue-router' {
  interface RouteMeta {
    /** Halaman hanya untuk user yang sudah login */
    requiresAuth?: boolean
    /** Halaman hanya untuk tamu (mis. login) */
    guestOnly?: boolean
    title?: string
    /** Peran yang boleh membuka halaman ini (kosong = semua yang login) */
    roles?: UserRole[]
    /** Route tujuan bila peran tidak cocok */
    forbiddenRedirect?: string
    /** Kunci menu (navigation.ts) untuk breadcrumb */
    navKey?: string
  }
}

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  scrollBehavior(to, _from, saved) {
    if (saved)
      return saved
    if (to.hash)
      return { el: to.hash, top: 80, behavior: 'smooth' }
    return { top: 0 }
  },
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
    akademikRoutes,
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

  // Cek peran untuk setiap level route (meta anak mewarisi induk lewat to.matched)
  for (const record of to.matched) {
    const roles = record.meta.roles
    if (roles?.length && !roles.some(r => auth.user?.roles.includes(r)))
      return record.meta.forbiddenRedirect ? { name: record.meta.forbiddenRedirect } : { name: 'portal' }
  }
})

router.afterEach((to) => {
  document.title = to.meta.title ? `${to.meta.title} · Portal Kampus` : 'Portal Kampus'
})

export default router
