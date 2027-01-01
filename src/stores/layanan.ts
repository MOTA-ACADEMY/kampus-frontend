import type { Ref } from 'vue'
import type { Permohonan, LayananSaya, MahasiswaStatusRow, PermohonanInput, PermohonanView, UbahStatusInput } from '@/types/layanan'
import { defineStore } from 'pinia'
import { ref } from 'vue'
import * as svc from '@/services/akademik/layanan.service'
import { useAuthStore } from './auth'

/* Layanan akademik per peran. Aksi melempar error ke pemanggil supaya form bisa menampilkan pesannya. */

function useMuat() {
  const loading = ref(false)
  const error = ref<string | null>(null)
  async function muat(fn: () => Promise<void>) {
    loading.value = true
    error.value = null
    try {
      await fn()
    }
    catch (e) {
      error.value = e instanceof Error ? e.message : 'Gagal memuat data.'
    }
    finally {
      loading.value = false
    }
  }
  return { loading, error, muat }
}

const ganti = <T extends { id: string }>(list: Ref<T[] | null>, item: T) => {
  list.value = (list.value ?? []).map(x => (x.id === item.id ? item : x))
}

/** Mahasiswa: layanan yang tersedia + permohonannya sendiri. */
export const useLayananStore = defineStore('layanan', () => {
  const auth = useAuthStore()
  const { loading, error, muat } = useMuat()
  const data = ref<LayananSaya | null>(null)

  const load = () => muat(async () => {
    data.value = await svc.fetchLayananSaya(auth.user!)
  })
  async function ajukan(input: PermohonanInput) {
    data.value = await svc.ajukanPermohonan(auth.user!, input)
  }
  async function batalkan(id: string) {
    data.value = await svc.batalkanPermohonan(auth.user!, id)
  }
  async function setDemoBuka(buka: boolean) {
    await svc.setCutiDibukaDemo(buka)
    await load()
  }
  function reset() {
    data.value = null
  }
  return { data, loading, error, load, ajukan, batalkan, setDemoBuka, reset }
})

/** Dosen wali: mahasiswa walinya + permohonan status yang perlu ditinjau. */
export const useMahasiswaWaliStore = defineStore('mahasiswaWali', () => {
  const auth = useAuthStore()
  const { loading, error, muat } = useMuat()
  const mahasiswa = ref<MahasiswaStatusRow[] | null>(null)
  const permohonan = ref<PermohonanView[] | null>(null)

  const load = () => muat(async () => {
    const r = await svc.fetchDataWali(auth.user!)
    mahasiswa.value = r.mahasiswa
    permohonan.value = r.permohonan
  })
  const putuskan = async (id: string, input: svc.PutusanInput) => ganti(permohonan, await svc.putuskanWali(auth.user!, id, input))
  function reset() {
    mahasiswa.value = null
    permohonan.value = null
  }
  return { mahasiswa, permohonan, loading, error, load, putuskan, reset }
})

/** Admin: permohonan (status / surat) dan status mahasiswa di wilayahnya. */
export const useLayananAdminStore = defineStore('layananAdmin', () => {
  const auth = useAuthStore()
  const { loading, error, muat } = useMuat()
  const permohonan = ref<PermohonanView[] | null>(null)
  const mahasiswa = ref<MahasiswaStatusRow[] | null>(null)

  const load = (kategori: Permohonan['kategori']) => muat(async () => {
    permohonan.value = null
    const [p, m] = await Promise.all([
      svc.fetchPermohonanAdmin(auth.user!, kategori),
      kategori === 'status' ? svc.fetchStatusMahasiswa(auth.user!) : null,
    ])
    permohonan.value = p
    mahasiswa.value = m
  })
  async function putuskan(id: string, input: svc.PutusanInput) {
    const p = await svc.putuskanPermohonan(auth.user!, id, input)
    ganti(permohonan, p)
    // Status mahasiswa ikut berubah
    if (p.kategori === 'status')
      mahasiswa.value = await svc.fetchStatusMahasiswa(auth.user!)
    return p
  }
  const ubahStatus = async (id: string, input: UbahStatusInput) => ganti(mahasiswa, await svc.ubahStatus(auth.user!, id, input))
  function reset() {
    permohonan.value = null
    mahasiswa.value = null
  }
  return { permohonan, mahasiswa, loading, error, load, putuskan, ubahStatus, reset }
})
