import type { KrsDetail, KrsIssue, PenawaranMk } from '@/types/perkuliahan'
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { cekRencana } from '@/lib/krs-rules'
import * as krsService from '@/services/akademik/krs.service'
import { useAuthStore } from './auth'

/** KRS mahasiswa yang sedang login: data, pilihan kelas (draf di layar), dan validasi langsung. */
export const useKrsStore = defineStore('krs', () => {
  const auth = useAuthStore()
  const detail = ref<KrsDetail | null>(null)
  const penawaran = ref<PenawaranMk[]>([])
  /** Kelas yang sedang dipilih di layar (belum tentu tersimpan) */
  const pilihan = ref<string[]>([])
  const loading = ref(false)
  const saving = ref(false)
  const error = ref<string | null>(null)
  /** Masalah dari server saat pengajuan ditolak validasi */
  const serverIssues = ref<KrsIssue[]>([])

  const status = computed(() => detail.value?.krs?.status ?? null)
  const bisaDiubah = computed(() => !!detail.value?.jendela.buka && !detail.value.blokir && (status.value === null || status.value === 'draft' || status.value === 'ditolak'))

  const kelasById = computed(() => new Map(penawaran.value.flatMap(p => p.kelas).map(k => [k.id, k])))
  const kelasDipilih = computed(() => pilihan.value.map(id => kelasById.value.get(id)).filter(k => !!k))
  const tersimpan = computed(() => new Set(detail.value?.krs?.kelasIds ?? []))
  const berubah = computed(() => {
    const a = [...pilihan.value].sort().join()
    const b = [...tersimpan.value].sort().join()
    return a !== b
  })

  /** Validasi langsung saat memilih (aturan sama dengan backend) */
  const issues = computed<KrsIssue[]>(() => cekRencana({
    kelas: kelasDipilih.value,
    maksSks: detail.value?.ringkasan.maksSks ?? 24,
    terkunci: Object.fromEntries(penawaran.value.filter(p => p.terkunci).map(p => [p.mataKuliahId, p.terkunci!])),
  }))

  async function load() {
    loading.value = true
    error.value = null
    try {
      const [d, p] = await Promise.all([krsService.fetchKrs(auth.user!), krsService.fetchPenawaran(auth.user!)])
      detail.value = d
      penawaran.value = p
      pilihan.value = [...(d.krs?.kelasIds ?? [])]
      serverIssues.value = []
    }
    catch (e) {
      error.value = e instanceof Error ? e.message : 'Gagal memuat KRS.'
    }
    finally {
      loading.value = false
    }
  }

  /** Pilih satu kelas untuk sebuah MK (mengganti kelas lain di MK yang sama). */
  function pilihKelas(mataKuliahId: string, kelasId: string | null) {
    const lain = penawaran.value.find(p => p.mataKuliahId === mataKuliahId)?.kelas.map(k => k.id) ?? []
    pilihan.value = [...pilihan.value.filter(id => !lain.includes(id)), ...(kelasId ? [kelasId] : [])]
  }

  async function simpan(ajukan: boolean) {
    saving.value = true
    serverIssues.value = []
    try {
      detail.value = await krsService.simpanKrs(auth.user!, pilihan.value, ajukan)
      penawaran.value = await krsService.fetchPenawaran(auth.user!)
    }
    catch (e) {
      if (e instanceof krsService.KrsInvalidError)
        serverIssues.value = e.issues
      throw e
    }
    finally {
      saving.value = false
    }
  }

  async function batalkan() {
    saving.value = true
    try {
      detail.value = await krsService.batalkanPengajuan(auth.user!)
      penawaran.value = await krsService.fetchPenawaran(auth.user!)
    }
    finally {
      saving.value = false
    }
  }

  async function setDemoBuka(buka: boolean) {
    await krsService.setKrsDibukaDemo(buka)
    await load()
  }

  function reset() {
    detail.value = null
    penawaran.value = []
    pilihan.value = []
  }

  return {
    detail,
    penawaran,
    pilihan,
    loading,
    saving,
    error,
    serverIssues,
    status,
    bisaDiubah,
    kelasDipilih,
    berubah,
    issues,
    load,
    pilihKelas,
    simpan,
    batalkan,
    setDemoBuka,
    reset,
  }
})
