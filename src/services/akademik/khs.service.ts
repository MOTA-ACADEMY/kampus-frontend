import type { User } from '@/types/auth'
import type { KhsSemester, NilaiMk, RingkasanAkademik } from '@/types/perkuliahan'
import { USE_MOCK } from '@/config/site'
import { http, mockDelay } from '../http'
import { mockTable } from './master.service'
import { khsLengkap, nilaiTerbaikLengkap, ringkasan } from './nilai.mock'
import { mahasiswaByNim, periodeAktif } from './perkuliahan.mock'

/*
 * Kontrak endpoint backend (rencana), mahasiswa dari token:
 *   GET /akademik/khs   -> KhsData
 */

export interface KhsData {
  ringkasan: RingkasanAkademik
  semester: KhsSemester[]
  /** Transkrip: nilai terbaik tiap MK, urut semester */
  transkrip: NilaiMk[]
  totalSks: number
  totalMutu: number
  ipk: number
  predikat: string
  /** Info nilai periode berjalan yang belum terbit */
  periodeBerjalan: { nama: string, batasInputNilai?: string }
}

export async function fetchKhs(user: User): Promise<KhsData> {
  if (!USE_MOCK)
    return http<KhsData>('/akademik/khs')
  await mockDelay(450)
  const mhs = mahasiswaByNim(user.username)
  const periode = periodeAktif()
  const transkrip = [...nilaiTerbaikLengkap(mhs).values()].sort((a, b) => a.semester - b.semester || a.kode.localeCompare(b.kode))
  const totalSks = transkrip.reduce((s, n) => s + n.sks, 0)
  const totalMutu = transkrip.reduce((s, n) => s + n.sks * n.bobot, 0)
  const ipk = totalSks ? Math.round((totalMutu / totalSks) * 100) / 100 : 0
  const predikat = mockTable('predikat-kelulusan').find(p => ipk >= Number(p.ipkMin) && ipk <= Number(p.ipkMax))
  const inputNilai = mockTable('kalender-akademik').find(k => k.periodeId === periode.id && k.kegiatan === 'Input Nilai')
  return {
    ringkasan: ringkasan(mhs),
    semester: khsLengkap(mhs),
    transkrip,
    totalSks,
    totalMutu: Math.round(totalMutu * 100) / 100,
    ipk,
    predikat: String(predikat?.nama ?? '—'),
    periodeBerjalan: { nama: String(periode.nama), batasInputNilai: inputNilai ? String(inputNilai.selesai) : undefined },
  }
}
