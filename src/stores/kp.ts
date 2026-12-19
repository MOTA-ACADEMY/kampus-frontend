import type { AdminScope } from '@/types/auth'
import type { BerkasKp, KpView, PersyaratanStatus } from '@/types/kp'
import { defineStore } from 'pinia'
import { ref } from 'vue'
import * as svc from '@/services/akademik/kp.service'
import { useAuthStore } from './auth'

/*
 * Store Kerja Praktek per peran. Aksi melempar error ke pemanggil supaya form
 * bisa menampilkan pesannya; daftar dimuat ulang setelah aksi berhasil.
 */

async function withLoading<T>(loading: { value: boolean }, error: { value: string | null }, fn: () => Promise<T>) {
  loading.value = true
  error.value = null
  try {
    return await fn()
  }
  catch (e) {
    error.value = e instanceof Error ? e.message : 'Gagal memuat data.'
  }
  finally {
    loading.value = false
  }
}

/** Mahasiswa: KP miliknya sendiri. */
export const useKpStore = defineStore('kp', () => {
  const auth = useAuthStore()
  const data = ref<svc.KpSaya | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)
  const saving = ref(false)

  const load = () => withLoading(loading, error, async () => {
    data.value = await svc.fetchKpSaya(auth.user!)
  })

  async function act(fn: () => Promise<svc.KpSaya>) {
    saving.value = true
    try {
      data.value = await fn()
    }
    finally {
      saving.value = false
    }
  }

  const simpanPengajuan = (input: svc.PengajuanInput, ajukan: boolean) => act(() => svc.simpanPengajuan(auth.user!, input, ajukan))
  const tambahLogbook = (e: { tanggal: string, topik: string, uraian: string }) => act(() => svc.tambahLogbook(auth.user!, e))
  const perbaikiLogbook = (id: string, e: { tanggal: string, topik: string, uraian: string }) => act(() => svc.perbaikiLogbook(auth.user!, id, e))
  const daftarSeminar = (input: { judulLaporan: string, draftLaporan?: BerkasKp }) => act(() => svc.daftarSeminar(auth.user!, input))
  const simpanDokumenFinal = (berkas: Record<string, BerkasKp>, ajukan: boolean) => act(() => svc.simpanDokumenFinal(auth.user!, berkas, ajukan))

  function reset() {
    data.value = null
  }

  return { data, loading, error, saving, load, simpanPengajuan, tambahLogbook, perbaikiLogbook, daftarSeminar, simpanDokumenFinal, reset }
})

/** Dosen: KP mahasiswa bimbingannya. */
export const useKpBimbinganStore = defineStore('kpBimbingan', () => {
  const auth = useAuthStore()
  const items = ref<KpView[] | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)

  const load = () => withLoading(loading, error, async () => {
    items.value = await svc.fetchBimbingan(auth.user!)
  })

  function replace(kp: KpView) {
    items.value = (items.value ?? []).map(k => (k.id === kp.id ? kp : k))
    return kp
  }

  const reviewLogbook = async (kpId: string, logId: string, status: 'disetujui' | 'revisi', catatan?: string) =>
    replace(await svc.reviewLogbook(auth.user!, kpId, logId, status, catatan))
  const putuskanSeminar = async (kpId: string, setuju: boolean, catatan?: string) =>
    replace(await svc.putuskanSeminarPembimbing(auth.user!, kpId, setuju, catatan))

  return { items, loading, error, load, reviewLogbook, putuskanSeminar }
})

/** Admin: semua KP di wilayahnya. */
export const useKpAdminStore = defineStore('kpAdmin', () => {
  const auth = useAuthStore()
  const items = ref<KpView[] | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)
  const scope = (): AdminScope | undefined => auth.user?.adminScope

  const load = () => withLoading(loading, error, async () => {
    items.value = await svc.fetchKpAdmin(scope())
  })

  function replace(kp: KpView) {
    items.value = (items.value ?? []).map(k => (k.id === kp.id ? kp : k))
    return kp
  }

  const persyaratan = (kpId: string): Promise<PersyaratanStatus[]> => svc.fetchPersyaratanKp(scope(), kpId)
  const putuskanPengajuan = async (kpId: string, input: { setuju: boolean, pembimbingId?: string, catatan?: string }) =>
    replace(await svc.putuskanPengajuan(scope(), kpId, input))
  const jadwalkanSeminar = async (kpId: string, jadwal: { tanggal: string, mulai: string, selesai: string, ruangId: string, pengujiIds: string[] }) =>
    replace(await svc.jadwalkanSeminar(scope(), kpId, jadwal))
  const inputNilai = async (kpId: string, nilai: number, catatan?: string) =>
    replace(await svc.inputNilaiSeminar(scope(), kpId, nilai, catatan))
  const verifikasiDokumen = async (kpId: string, setuju: boolean, catatan?: string) =>
    replace(await svc.verifikasiDokumenFinal(scope(), kpId, setuju, catatan))

  return { items, loading, error, load, persyaratan, putuskanPengajuan, jadwalkanSeminar, inputNilai, verifikasiDokumen }
})
