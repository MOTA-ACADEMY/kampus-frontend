import type { RouteRecordRaw } from 'vue-router'
import { akademikRoles } from '@/config/akademik/navigation'

/** Rute aplikasi Akademik: /app/akademik/... */
export const akademikRoutes: RouteRecordRaw = {
  path: '/app/akademik',
  component: () => import('@/layouts/AkademikLayout.vue'),
  meta: { requiresAuth: true, roles: akademikRoles },
  children: [
    { path: '', redirect: { name: 'akademik-dashboard' } },
    {
      path: 'dashboard',
      name: 'akademik-dashboard',
      component: () => import('@/views/akademik/DashboardView.vue'),
      meta: { title: 'Dashboard' },
    },
    {
      path: 'master',
      name: 'akademik-master',
      component: () => import('@/views/akademik/MasterIndexView.vue'),
      meta: { title: 'Master Data', roles: ['admin'], forbiddenRedirect: 'akademik-dashboard' },
    },
    {
      path: 'master/:entity',
      name: 'akademik-master-entity',
      component: () => import('@/views/akademik/MasterEntityView.vue'),
      meta: { title: 'Master Data', roles: ['admin'], forbiddenRedirect: 'akademik-dashboard' },
    },
    {
      path: 'segera/:feature',
      name: 'akademik-segera',
      component: () => import('@/views/akademik/ComingSoonView.vue'),
      meta: { title: 'Segera Hadir' },
    },
  ],
}
