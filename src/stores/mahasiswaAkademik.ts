import type { DosenProdi, KalenderAkademik, KontakMahasiswa, KurikulumProdi, ProfilMahasiswa, TemanAngkatan } from '@/types/mahasiswa'
import { defineStore } from 'pinia'
import { ref } from 'vue'
import * as svc from '@/services/akademik/mahasiswa.service'
import { useAuthStore } from './auth'

/** Data halaman-halaman mahasiswa: profil, kurikulum, teman angkatan, dosen prodi, kalender. */
export const useMahasiswaAkademikStore = defineStore('mahasiswaAkademik', () => {
  const auth = useAuthStore()

  const profil = ref<ProfilMahasiswa | null>(null)
  const kurikulum = ref<KurikulumProdi | null>(null)
  const teman = ref<TemanAngkatan[] | null>(null)
  const dosen = ref<DosenProdi[] | null>(null)
  const kalender = ref<KalenderAkademik | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)

  async function run(fn: () => Promise<void>) {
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

  const loadProfil = () => run(async () => {
    profil.value = await svc.fetchProfil(auth.user!)
  })
  const loadKurikulum = () => run(async () => {
    kurikulum.value = await svc.fetchKurikulum(auth.user!)
  })
  const loadTeman = () => run(async () => {
    teman.value = await svc.fetchTemanAngkatan(auth.user!)
  })
  const loadDosen = () => run(async () => {
    dosen.value = await svc.fetchDosenProdi(auth.user!)
  })
  const loadKalender = (periodeId?: string) => run(async () => {
    kalender.value = await svc.fetchKalender(periodeId)
  })

  /** Lempar error ke pemanggil supaya form bisa menampilkannya */
  async function simpanKontak(kontak: KontakMahasiswa) {
    profil.value = await svc.updateKontak(auth.user!, kontak)
  }

  function reset() {
    profil.value = kurikulum.value = kalender.value = null
    teman.value = dosen.value = null
  }

  return { profil, kurikulum, teman, dosen, kalender, loading, error, loadProfil, loadKurikulum, loadTeman, loadDosen, loadKalender, simpanKontak, reset }
})
