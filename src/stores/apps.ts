import type { PortalApp } from '@/types/app'
import { defineStore } from 'pinia'
import { ref } from 'vue'
import { fetchMyApps } from '@/services/app.service'
import { useAuthStore } from './auth'

export const useAppsStore = defineStore('apps', () => {
  const apps = ref<PortalApp[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)

  async function load() {
    const auth = useAuthStore()
    if (!auth.user)
      return
    loading.value = true
    error.value = null
    try {
      apps.value = await fetchMyApps(auth.user)
    }
    catch (e) {
      error.value = e instanceof Error ? e.message : 'Gagal memuat daftar aplikasi.'
    }
    finally {
      loading.value = false
    }
  }

  function reset() {
    apps.value = []
  }

  return { apps, loading, error, load, reset }
})
