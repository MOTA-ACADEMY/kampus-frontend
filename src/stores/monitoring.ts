import type { MonitoringKrs, MonitoringNilai } from '@/types/monitoring'
import { defineStore } from 'pinia'
import { ref } from 'vue'
import * as svc from '@/services/akademik/monitoring.service'
import { useAuthStore } from './auth'
import { useMuat } from './muat'

/** Monitoring KRS & nilai untuk admin. Rincian melempar error ke pemanggil. */
export const useMonitoringStore = defineStore('monitoring', () => {
  const auth = useAuthStore()
  const { loading, error, muat } = useMuat()
  const krs = ref<MonitoringKrs | null>(null)
  const nilai = ref<MonitoringNilai | null>(null)

  const load = () => muat(async () => {
    [krs.value, nilai.value] = await Promise.all([svc.fetchMonitoringKrs(auth.user!), svc.fetchMonitoringNilai(auth.user!)])
  })
  const detailKrs = (mahasiswaId: string) => svc.fetchKrsMahasiswa(auth.user!, mahasiswaId)
  const detailKelas = (kelasId: string) => svc.fetchMonitoringKelas(auth.user!, kelasId)
  function reset() {
    krs.value = null
    nilai.value = null
  }
  return { krs, nilai, loading, error, load, detailKrs, detailKelas, reset }
})
