import type { KelasKuliah, KelasKuliahView } from '@/types/perkuliahan'
import { defineStore } from 'pinia'
import { ref } from 'vue'
import * as kelasService from '@/services/akademik/kelas.service'
import { useAuthStore } from './auth'

/** Kelas kuliah periode aktif (halaman admin Kelas Kuliah & Jadwal). */
export const useKelasKuliahStore = defineStore('kelasKuliah', () => {
  const auth = useAuthStore()
  const items = ref<KelasKuliahView[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)
  const scope = () => auth.user?.adminScope

  async function load(query: kelasService.KelasQuery = {}) {
    loading.value = true
    error.value = null
    try {
      items.value = await kelasService.listKelas(query, scope())
    }
    catch (e) {
      error.value = e instanceof Error ? e.message : 'Gagal memuat kelas kuliah.'
    }
    finally {
      loading.value = false
    }
  }

  const create = (data: Partial<KelasKuliah>) => kelasService.createKelas(data, scope())
  const update = (id: string, data: Partial<KelasKuliah>) => kelasService.updateKelas(id, data, scope())
  const remove = (id: string) => kelasService.deleteKelas(id, scope())

  return { items, loading, error, load, create, update, remove }
})
