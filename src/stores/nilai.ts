import type { JendelaNilai, KelasNilaiRow, LembarNilaiView } from '@/types/nilai'
import { defineStore } from 'pinia'
import { ref } from 'vue'
import * as svc from '@/services/akademik/nilai.service'
import { useAuthStore } from './auth'

/** Input nilai dosen: daftar kelas yang diampu + satu lembar nilai yang sedang dibuka. */
export const useNilaiStore = defineStore('nilai', () => {
  const auth = useAuthStore()
  const items = ref<KelasNilaiRow[] | null>(null)
  const jendela = ref<JendelaNilai | null>(null)
  const lembar = ref<LembarNilaiView | null>(null)
  const loading = ref(false)
  const saving = ref(false)
  const error = ref<string | null>(null)

  async function muat(fn: () => Promise<void>) {
    loading.value = true
    error.value = null
    try {
      await fn()
    }
    catch (e) {
      error.value = e instanceof Error ? e.message : 'Gagal memuat nilai.'
    }
    finally {
      loading.value = false
    }
  }
  const load = () => muat(async () => {
    const r = await svc.fetchKelasNilai(auth.user!)
    items.value = r.items
    jendela.value = r.jendela
  })
  const loadLembar = (kelasId: string) => muat(async () => {
    lembar.value = null
    lembar.value = await svc.fetchLembarNilai(auth.user!, kelasId)
  })

  async function act(aksi: Promise<LembarNilaiView>) {
    saving.value = true
    try {
      lembar.value = await aksi
    }
    finally {
      saving.value = false
    }
  }
  const simpan = (id: string, input: svc.LembarInput) => act(svc.simpanLembarNilai(auth.user!, id, input))
  const terbitkan = (id: string, input: svc.LembarInput) => act(svc.terbitkanNilai(auth.user!, id, input))
  const bukaKembali = (id: string, alasan: string) => act(svc.bukaKembaliNilai(auth.user!, id, alasan))

  async function setDemoBuka(buka: boolean) {
    await svc.setInputNilaiDemo(buka)
    await load()
  }
  function reset() {
    items.value = null
    lembar.value = null
  }
  return { items, jendela, lembar, loading, saving, error, load, loadLembar, simpan, terbitkan, bukaKembali, setDemoBuka, reset }
})
