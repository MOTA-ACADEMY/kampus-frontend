import { defineStore } from 'pinia'
import { ref } from 'vue'
import * as khsService from '@/services/akademik/khs.service'
import { useAuthStore } from './auth'

/** KHS & transkrip mahasiswa yang sedang login. */
export const useKhsStore = defineStore('khs', () => {
  const auth = useAuthStore()
  const data = ref<khsService.KhsData | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)

  async function load() {
    loading.value = true
    error.value = null
    try {
      data.value = await khsService.fetchKhs(auth.user!)
    }
    catch (e) {
      error.value = e instanceof Error ? e.message : 'Gagal memuat KHS.'
    }
    finally {
      loading.value = false
    }
  }

  function reset() {
    data.value = null
  }

  return { data, loading, error, load, reset }
})
