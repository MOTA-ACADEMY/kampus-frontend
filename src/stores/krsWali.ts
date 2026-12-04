import type { KrsDetail, KrsIssue } from '@/types/perkuliahan'
import { defineStore } from 'pinia'
import { ref } from 'vue'
import * as krsService from '@/services/akademik/krs.service'
import { useAuthStore } from './auth'

/** Persetujuan KRS oleh dosen wali. */
export const useKrsWaliStore = defineStore('krsWali', () => {
  const auth = useAuthStore()
  const rows = ref<krsService.KrsWaliRow[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)

  async function load() {
    loading.value = true
    error.value = null
    try {
      rows.value = await krsService.fetchKrsWali(auth.user!)
    }
    catch (e) {
      error.value = e instanceof Error ? e.message : 'Gagal memuat data KRS mahasiswa wali.'
    }
    finally {
      loading.value = false
    }
  }

  function detail(mahasiswaId: string): Promise<KrsDetail & { issues: KrsIssue[] }> {
    return krsService.fetchKrsMahasiswaWali(auth.user!, mahasiswaId)
  }

  async function putuskan(mahasiswaId: string, status: 'disetujui' | 'ditolak', catatan?: string) {
    await krsService.putuskanKrs(auth.user!, mahasiswaId, status, catatan)
    await load()
  }

  return { rows, loading, error, load, detail, putuskan }
})
