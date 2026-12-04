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
      path: 'kelas-kuliah',
      name: 'akademik-kelas',
      component: () => import('@/views/akademik/KelasKuliahView.vue'),
      meta: { title: 'Kelas Kuliah & Jadwal', navKey: 'kelas-kuliah', roles: ['admin'], forbiddenRedirect: 'akademik-dashboard' },
    },
    {
      path: 'krs',
      name: 'akademik-krs',
      component: () => import('@/views/akademik/KrsView.vue'),
      meta: { title: 'KRS', navKey: 'krs', roles: ['mahasiswa'], forbiddenRedirect: 'akademik-dashboard' },
    },
    {
      path: 'jadwal',
      name: 'akademik-jadwal',
      component: () => import('@/views/akademik/JadwalView.vue'),
      meta: { title: 'Jadwal Kuliah', navKey: 'jadwal', roles: ['mahasiswa'], forbiddenRedirect: 'akademik-dashboard' },
    },
    {
      path: 'khs',
      name: 'akademik-khs',
      component: () => import('@/views/akademik/KhsView.vue'),
      meta: { title: 'KHS & Transkrip', navKey: 'khs', roles: ['mahasiswa'], forbiddenRedirect: 'akademik-dashboard' },
    },
    {
      path: 'persetujuan-krs',
      name: 'akademik-persetujuan-krs',
      component: () => import('@/views/akademik/PersetujuanKrsView.vue'),
      meta: { title: 'Persetujuan KRS', navKey: 'persetujuan-krs', roles: ['dosen'], forbiddenRedirect: 'akademik-dashboard' },
    },
    {
      path: 'segera/:feature',
      name: 'akademik-segera',
      component: () => import('@/views/akademik/ComingSoonView.vue'),
      meta: { title: 'Segera Hadir' },
    },
  ],
}
