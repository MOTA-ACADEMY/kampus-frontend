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
      path: 'profil',
      name: 'akademik-profil',
      component: () => import('@/views/akademik/ProfilView.vue'),
      meta: { title: 'Profil & Riwayat Status', navKey: 'profil', roles: ['mahasiswa'], forbiddenRedirect: 'akademik-dashboard' },
    },
    {
      path: 'mata-kuliah-prodi',
      name: 'akademik-mata-kuliah-prodi',
      component: () => import('@/views/akademik/MataKuliahProdiView.vue'),
      meta: { title: 'Mata Kuliah Prodi', navKey: 'mata-kuliah-prodi', roles: ['mahasiswa'], forbiddenRedirect: 'akademik-dashboard' },
    },
    {
      path: 'angkatan',
      name: 'akademik-angkatan',
      component: () => import('@/views/akademik/TemanAngkatanView.vue'),
      meta: { title: 'Teman Angkatan', navKey: 'angkatan', roles: ['mahasiswa'], forbiddenRedirect: 'akademik-dashboard' },
    },
    {
      path: 'dosen-prodi',
      name: 'akademik-dosen-prodi',
      component: () => import('@/views/akademik/DosenProdiView.vue'),
      meta: { title: 'Dosen Prodi', navKey: 'dosen-prodi', roles: ['mahasiswa'], forbiddenRedirect: 'akademik-dashboard' },
    },
    {
      path: 'kalender',
      name: 'akademik-kalender',
      component: () => import('@/views/akademik/KalenderView.vue'),
      meta: { title: 'Kalender Akademik', navKey: 'kalender', roles: ['mahasiswa'], forbiddenRedirect: 'akademik-dashboard' },
    },
    {
      path: 'kerja-praktek',
      name: 'akademik-kp',
      component: () => import('@/views/akademik/KpView.vue'),
      meta: { title: 'Kerja Praktek', navKey: 'kp', roles: ['mahasiswa'], forbiddenRedirect: 'akademik-dashboard' },
    },
    {
      path: 'kerja-praktek-admin',
      name: 'akademik-kp-admin',
      component: () => import('@/views/akademik/KpAdminView.vue'),
      meta: { title: 'Kerja Praktek', navKey: 'kp-admin', roles: ['admin'], forbiddenRedirect: 'akademik-dashboard' },
    },
    {
      path: 'bimbingan-kp',
      name: 'akademik-bimbingan-kp',
      component: () => import('@/views/akademik/BimbinganKpView.vue'),
      meta: { title: 'Bimbingan KP', navKey: 'bimbingan-kp', roles: ['dosen'], forbiddenRedirect: 'akademik-dashboard' },
    },
    {
      path: 'tugas-akhir',
      name: 'akademik-ta',
      component: () => import('@/views/akademik/TugasAkhirView.vue'),
      meta: { title: 'Tugas Akhir', navKey: 'ta', roles: ['mahasiswa'], forbiddenRedirect: 'akademik-dashboard' },
    },
    {
      path: 'tugas-akhir-admin',
      name: 'akademik-ta-admin',
      component: () => import('@/views/akademik/TugasAkhirAdminView.vue'),
      meta: { title: 'Tugas Akhir', navKey: 'ta-admin', roles: ['admin'], forbiddenRedirect: 'akademik-dashboard' },
    },
    {
      path: 'bimbingan-ta',
      name: 'akademik-bimbingan-ta',
      component: () => import('@/views/akademik/BimbinganTaView.vue'),
      meta: { title: 'Bimbingan Tugas Akhir', navKey: 'bimbingan-ta', roles: ['dosen'], forbiddenRedirect: 'akademik-dashboard' },
    },
    {
      path: 'input-nilai',
      name: 'akademik-input-nilai',
      component: () => import('@/views/akademik/InputNilaiView.vue'),
      meta: { title: 'Input Nilai', navKey: 'input-nilai', roles: ['dosen'], forbiddenRedirect: 'akademik-dashboard' },
    },
    {
      path: 'input-nilai/:kelasId',
      name: 'akademik-lembar-nilai',
      component: () => import('@/views/akademik/LembarNilaiView.vue'),
      meta: { title: 'Lembar Nilai', navKey: 'input-nilai', roles: ['dosen'], forbiddenRedirect: 'akademik-dashboard' },
    },
    {
      path: 'segera/:feature',
      name: 'akademik-segera',
      component: () => import('@/views/akademik/ComingSoonView.vue'),
      meta: { title: 'Segera Hadir' },
    },
  ],
}
