import type { KpLog } from './kp'
import type { KelasKuliahView } from './perkuliahan'

/** Komponen penilaian satu kelas (bobot dalam persen; 0 = tidak dipakai). */
export interface KomponenKelas {
  id: string
  kode: string
  nama: string
  bobot: number
}

export interface SkalaNilai {
  huruf: string
  bobot: number
  nilaiMin: number
  lulus: boolean
}

export interface HasilNilai {
  angka: number
  huruf: string
  bobot: number
  lulus: boolean
}

/** Nilai komponen: mahasiswaId -> komponenId -> angka 0–100 */
export type NilaiKomponen = Record<string, Record<string, number>>

/** Data tersimpan satu kelas. */
export interface LembarNilai {
  kelasId: string
  komponen: KomponenKelas[]
  nilai: NilaiKomponen
  status: 'draft' | 'terbit'
  /** Hasil dibekukan saat terbit, tidak berubah walau skala nilai diubah belakangan */
  hasil: Record<string, HasilNilai>
  riwayat: KpLog[]
}

/** 'kp' / 'ta': nilai diambil otomatis dari modul Kerja Praktek / Tugas Akhir */
export type SumberNilai = 'dosen' | 'kp' | 'ta'

export interface KelasNilaiRow {
  kelas: KelasKuliahView
  sumber: SumberNilai
  status: 'belum' | 'draft' | 'terbit'
  peserta: number
  /** Mahasiswa yang nilainya sudah lengkap */
  lengkap: number
}

/** Masa Input Nilai dari kalender akademik. */
export interface JendelaNilai {
  mulai: string
  selesai: string
  buka: boolean
  demoDibuka: boolean
}

export interface LembarNilaiView extends KelasNilaiRow {
  periode: string
  komponen: KomponenKelas[]
  skala: SkalaNilai[]
  mahasiswa: { id: string, nim: string, nama: string, nilai: Record<string, number>, hasil: HasilNilai | null }[]
  jendela: JendelaNilai
  riwayat: KpLog[]
}
