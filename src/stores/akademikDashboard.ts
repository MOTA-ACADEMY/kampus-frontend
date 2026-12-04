import type { AdminDashboard, DosenDashboard, MahasiswaDashboard } from '@/types/akademik'
import { defineStore } from 'pinia'
import { ref } from 'vue'
import * as dashboardService from '@/services/akademik/dashboard.service'
import { useAuthStore } from './auth'

export const useAkademikDashboardStore = defineStore('akademikDashboard', () => {
  const admin = ref<AdminDashboard | null>(null)
  const mahasiswa = ref<MahasiswaDashboard | null>(null)
  const dosen = ref<DosenDashboard | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)

  async function run(fn: () => Promise<void>) {
    loading.value = true
    error.value = null
    try {
      await fn()
    }
    catch (e) {
      error.value = e instanceof Error ? e.message : 'Gagal memuat dashboard.'
    }
    finally {
      loading.value = false
    }
  }

  const loadAdmin = () => run(async () => {
    const auth = useAuthStore()
    admin.value = await dashboardService.fetchAdminDashboard(auth.user?.adminScope)
  })

  const loadMahasiswa = () => run(async () => {
    const auth = useAuthStore()
    mahasiswa.value = await dashboardService.fetchMahasiswaDashboard(auth.user!)
  })

  const loadDosen = () => run(async () => {
    const auth = useAuthStore()
    dosen.value = await dashboardService.fetchDosenDashboard(auth.user!)
  })

  function reset() {
    admin.value = mahasiswa.value = dosen.value = null
  }

  return { admin, mahasiswa, dosen, loading, error, loadAdmin, loadMahasiswa, loadDosen, reset }
})
