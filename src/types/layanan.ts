import type { BerkasKp, KpLog } from './kp'

/** Layanan akademik: permohonan perubahan status mahasiswa dan permohonan surat. */

export type KategoriPermohonan = 'status' | 'surat'
export type JenisStatus = 'cuti' | 'aktif-kembali' | 'undur-diri'

/** Permohonan status: wali -> admin -> selesai. Permohonan surat: admin -> selesai (terbit). */
export type TahapPermohonan = 'wali' | 'admin' | 'selesai' | 'ditolak' | 'dibatalkan'

/** Isi surat dibekukan saat terbit, tidak berubah walau template atau pejabatnya diganti. */
export interface Surat {
  /** Kosong = masih pratinjau */
  nomor: string
  tanggal: string
  judul: string
  tujuan?: string
  pembuka: string
  identitas: [label: string, isi: string][]
  isi: string
  penandatangan: { jabatan: string, nama: string, nomorInduk: string }
  kop: { nama: string, unit: string, alamat: string, kontak: string, kota: string }
}

export interface Permohonan {
  id: string
  kategori: KategoriPermohonan
  /** JenisStatus, atau id master `jenis-surat` */
  jenis: string
  mahasiswaId: string
  periodeId: string
  /** Alasan (status) / keperluan (surat) */
  keperluan: string
  tujuan?: string
  berkas?: BerkasKp
  tahap: TahapPermohonan
  /** Alasan penolakan */
  catatan?: string
  noSk?: string
  surat?: Surat
  riwayat: KpLog[]
}

export interface Syarat {
  nama: string
  terpenuhi: boolean
  keterangan: string
}

export interface PermohonanView extends Permohonan {
  namaJenis: string
  diajukan: string
  mahasiswa: {
    nim: string
    nama: string
    prodi: string
    semesterKe: number
    ipk: number
    sksLulus: number
    statusKode: string
    status: string
    dosenWali: string
  }
  /** Hanya permohonan status yang masih berjalan */
  syarat: Syarat[]
  /** Akibat yang perlu diketahui admin sebelum memutuskan, mis. KRS akan dibatalkan */
  dampak: string[]
  /** Keputusan akhir hanya oleh Admin Universitas */
  khususUniversitas: boolean
}

/** Masa "Pengajuan Cuti" di kalender akademik (berlaku juga untuk aktif kembali). */
export interface JendelaCuti {
  mulai: string
  selesai: string
  buka: boolean
  demoDibuka: boolean
}

export interface LayananSaya {
  status: { kode: string, nama: string }
  periode: string
  jendela: JendelaCuti
  /** Hanya jenis yang masuk akal untuk status mahasiswa saat ini */
  perubahanStatus: { jenis: JenisStatus, syarat: Syarat[] }[]
  surat: { id: string, nama: string, keterangan: string, labelKeperluan: string, contohKeperluan: string, perluTujuan: boolean }[]
  permohonan: PermohonanView[]
}

export interface PermohonanInput {
  kategori: KategoriPermohonan
  jenis: string
  keperluan: string
  tujuan?: string
  berkas?: BerkasKp
}

export interface LogStatus {
  id: string
  mahasiswaId: string
  periode: string
  dari: string
  ke: string
  waktu: string
  oleh: string
  alasan: string
  noSk?: string
}

/** Baris daftar mahasiswa untuk admin (status) dan dosen wali. */
export interface MahasiswaStatusRow {
  id: string
  nim: string
  nama: string
  prodi: string
  angkatan: number
  semesterKe: number
  batasSemester: number
  ipk: number
  sksLulus: number
  statusId: string
  statusKode: string
  status: string
  krs: string
  riwayat: LogStatus[]
  adaPermohonan: boolean
}

export interface UbahStatusInput {
  statusId: string
  alasan: string
  noSk: string
}
