import type { DaftarYudisiumInput, IjazahInput, PesertaView, TetapkanInput, YudisiumSaya } from '@/types/yudisium'
import type { PutusanInput } from '@/services/akademik/layanan.service'
import { defineStore } from 'pinia'
import { ref } from 'vue'
import * as svc from '@/services/akademik/yudisium.service'
import { useAuthStore } from './auth'
import { ganti, useMuat } from './muat'

/* Yudisium per peran. Aksi melempar error ke pemanggil supaya form bisa menampilkan pesannya. */

export const useYudisiumStore = defineStore('yudisium', () => {
  const auth = useAuthStore()
  const { loading, error, muat } = useMuat()
  const data = ref<YudisiumSaya | null>(null)

  const load = () => muat(async () => {
    data.value = await svc.fetchYudisiumSaya(auth.user!)
  })
  async function daftar(input: DaftarYudisiumInput) {
    data.value = await svc.daftarYudisium(auth.user!, input)
  }
  async function setDemoBuka(buka: boolean) {
    await svc.setYudisiumDibukaDemo(buka)
    await load()
  }
  function reset() {
    data.value = null
  }
  return { data, loading, error, load, daftar, setDemoBuka, reset }
})

export const useYudisiumAdminStore = defineStore('yudisiumAdmin', () => {
  const auth = useAuthStore()
  const { loading, error, muat } = useMuat()
  const peserta = ref<PesertaView[] | null>(null)

  const load = () => muat(async () => {
    peserta.value = await svc.fetchPesertaYudisium(auth.user!)
  })
  const verifikasi = async (id: string, input: PutusanInput) => ganti(peserta, await svc.verifikasiYudisium(auth.user!, id, input))
  const tetapkan = async (input: TetapkanInput) => (await svc.tetapkanLulus(auth.user!, input)).forEach(p => ganti(peserta, p))
  const simpanIjazah = async (id: string, input: IjazahInput) => ganti(peserta, await svc.simpanIjazah(auth.user!, id, input))
  function reset() {
    peserta.value = null
  }
  return { peserta, loading, error, load, verifikasi, tetapkan, simpanIjazah, reset }
})
