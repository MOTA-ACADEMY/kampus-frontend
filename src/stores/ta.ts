import type { BerkasKp } from '@/types/kp'
import type { TaHasilUjian, TaJadwal, TaPengajuanInput, TaPengaturan, TaView } from '@/types/ta'
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import * as svc from '@/services/akademik/ta.service'
import { useAuthStore } from './auth'
import { useMasterDataStore } from './masterData'

/*
 * Store Tugas Akhir per peran. Aksi melempar error ke pemanggil supaya form
 * bisa menampilkan pesannya.
 */

/** State daftar + pemuatan, dipakai dosen & admin. */
function useDaftar(ambil: () => Promise<TaView[]>) {
  const items = ref<TaView[] | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)
  async function load() {
    loading.value = true
    error.value = null
    try {
      items.value = await ambil()
    }
    catch (e) {
      error.value = e instanceof Error ? e.message : 'Gagal memuat data.'
    }
    finally {
      loading.value = false
    }
  }
  /** Ganti satu baris dengan hasil aksi, tanpa memuat ulang */
  async function ganti(aksi: Promise<TaView>) {
    const ta = await aksi
    items.value = (items.value ?? []).map(t => (t.id === ta.id ? ta : t))
  }
  function reset() {
    items.value = null
  }
  return { items, loading, error, load, ganti, reset }
}

/** Mahasiswa: tugas akhir miliknya sendiri. */
export const useTaStore = defineStore('ta', () => {
  const auth = useAuthStore()
  const data = ref<svc.TaSaya | null>(null)
  const loading = ref(false)
  const saving = ref(false)
  const error = ref<string | null>(null)

  async function load() {
    loading.value = true
    error.value = null
    try {
      data.value = await svc.fetchTaSaya(auth.user!)
    }
    catch (e) {
      error.value = e instanceof Error ? e.message : 'Gagal memuat data.'
    }
    finally {
      loading.value = false
    }
  }
  async function act(aksi: Promise<svc.TaSaya>) {
    saving.value = true
    try {
      data.value = await aksi
    }
    finally {
      saving.value = false
    }
  }
  const simpanPengajuan = (input: TaPengajuanInput, ajukan: boolean) => act(svc.simpanPengajuanTa(auth.user!, input, ajukan))
  const simpanLogbook = (entry: svc.LogbookTaInput, id?: string) => act(svc.simpanLogbookTa(auth.user!, entry, id))
  const daftarUjian = (naskah?: BerkasKp) => act(svc.daftarUjianTa(auth.user!, naskah))
  const simpanDokumenFinal = (berkas: Record<string, BerkasKp>, ajukan: boolean) => act(svc.simpanDokumenFinalTa(auth.user!, berkas, ajukan))
  function reset() {
    data.value = null
  }
  return { data, loading, saving, error, load, simpanPengajuan, simpanLogbook, daftarUjian, simpanDokumenFinal, reset }
})

/** Dosen: tugas akhir mahasiswa bimbingannya. */
export const useTaBimbinganStore = defineStore('taBimbingan', () => {
  const auth = useAuthStore()
  const master = useMasterDataStore()
  const { ganti, load: muat, ...daftar } = useDaftar(() => svc.fetchBimbinganTa(auth.user!))
  /** id dosen yang login, untuk membedakan tugasnya dari tugas pembimbing lain */
  const dosenId = computed(() => master.cache.dosen?.find(d => d.nip === auth.user?.username || d.nidn === auth.user?.username)?.id)
  const load = () => Promise.all([master.ensure('dosen'), muat()])
  const reviewLogbook = (id: string, logId: string, status: 'disetujui' | 'revisi', catatan?: string) => ganti(svc.reviewLogbookTa(auth.user!, id, logId, status, catatan))
  const putuskanUjian = (id: string, setuju: boolean, catatan?: string) => ganti(svc.putuskanUjianPembimbing(auth.user!, id, setuju, catatan))
  return { ...daftar, dosenId, load, reviewLogbook, putuskanUjian }
})

/** Admin / TU: semua tugas akhir di wilayahnya. */
export const useTaAdminStore = defineStore('taAdmin', () => {
  const auth = useAuthStore()
  const scope = () => auth.user?.adminScope
  const pengaturan = ref<TaPengaturan | null>(null)
  const { ganti, ...daftar } = useDaftar(async () => {
    const r = await svc.fetchTaAdmin(scope())
    pengaturan.value = r.pengaturan
    return r.items
  })
  const putuskanPengajuan = (id: string, input: { setuju: boolean, pembimbingIds: string[], catatan?: string }) => ganti(svc.putuskanPengajuanTa(scope(), id, input))
  const jadwalkan = (id: string, jadwal: TaJadwal) => ganti(svc.jadwalkanUjianTa(scope(), id, jadwal))
  const inputHasil = (id: string, input: { hasil: TaHasilUjian, nilai: number, catatan?: string }) => ganti(svc.inputHasilUjianTa(scope(), id, input))
  const verifikasiDokumen = (id: string, setuju: boolean, catatan?: string) => ganti(svc.verifikasiDokumenTa(scope(), id, setuju, catatan))
  return { ...daftar, pengaturan, putuskanPengajuan, jadwalkan, inputHasil, verifikasiDokumen }
})
