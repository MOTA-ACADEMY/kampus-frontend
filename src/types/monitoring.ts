import type { KpLog } from './kp'
import type { JendelaNilai, KelasNilaiRow } from './nilai'
import type { KrsDetail, KrsStatus } from './perkuliahan'

/** Monitoring KRS & nilai periode aktif (admin, hanya melihat). */

export type StatusKrsRow = KrsStatus | 'belum'

export interface MonitoringKrsRow {
  mahasiswaId: string
  nim: string
  nama: string
  email: string
  angkatan: number
  semesterKe: number
  prodiId: string
  prodi: string
  dosenWaliId: string
  dosenWali: string
  status: StatusKrsRow
  sks: number
  maksSks: number
  diajukanPada?: string
  /** false = prodi belum membuka kelas apa pun, jadi KRS memang belum bisa diisi */
  adaKelas: boolean
}

export interface MonitoringKrs {
  periode: string
  jendela: KrsDetail['jendela']
  items: MonitoringKrsRow[]
}

export interface MonitoringNilaiRow extends KelasNilaiRow {
  /** Persen isian komponen nilai yang sudah terisi (KP/TA: persen mahasiswa yang selesai) */
  persen: number
  /** Kegiatan terakhir pada lembar nilai */
  terakhir?: string
}

export interface MonitoringNilai {
  periode: string
  jendela: JendelaNilai
  items: MonitoringNilaiRow[]
}

/** Rincian satu kelas. Nilai per mahasiswa sengaja tidak ikut dikirim. */
export interface MonitoringKelas extends MonitoringNilaiRow {
  pengampu: { id: string, nama: string, email: string, telepon: string }[]
  komponen: { id: string, nama: string, bobot: number, terisi: number }[]
  belumLengkap: { nim: string, nama: string }[]
  riwayat: KpLog[]
}
