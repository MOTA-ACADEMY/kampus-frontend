import type { BerkasKp, KpLog } from './kp'
import type { Syarat } from './layanan'

/** Yudisium: mahasiswa mendaftar -> admin memeriksa -> fakultas menetapkan kelulusan (SK) -> ijazah. */
export type TahapYudisium = 'diajukan' | 'dikembalikan' | 'diverifikasi' | 'lulus'

export interface HasilStudi {
  ipk: number
  sksLulus: number
  /** Semester yang dijalani, di luar cuti */
  masaStudi: number
  predikat: string
  judulTa: string
}

/** Dibekukan saat ditetapkan, tidak berubah walau aturan predikat diganti. */
export interface Kelulusan extends HasilStudi {
  noSk: string
  tanggal: string
  nomorIjazah?: string
  /** Tanggal ijazah diterima lulusan */
  diserahkan?: string
}

export interface PesertaYudisium {
  id: string
  mahasiswaId: string
  periodeId: string
  tahap: TahapYudisium
  /** Kunci: id master `persyaratan-yudisium` */
  berkas: Record<string, BerkasKp>
  /** Alasan dikembalikan */
  catatan?: string
  kelulusan?: Kelulusan
  riwayat: KpLog[]
}

export interface DokumenYudisium { id: string, nama: string, wajib: boolean, keterangan: string }

export interface BiodataLulusan {
  nim: string
  nama: string
  lahir: string
  prodi: string
  jenjang: string
  fakultasId: string
  fakultas: string
  angkatan: number
}

export interface PesertaView extends PesertaYudisium {
  mahasiswa: BiodataLulusan
  periode: string
  diajukan: string
  dokumen: DokumenYudisium[]
  /** Kosong bila sudah lulus */
  syarat: Syarat[]
  /** Hasil resmi bila sudah lulus, selain itu perkiraan dari nilai saat ini */
  hasil: HasilStudi
}

export interface JendelaYudisium {
  mulai: string
  selesai: string
  buka: boolean
  demoDibuka: boolean
  /** Tanggal yudisium di kalender akademik */
  tanggalYudisium: string
}

export interface YudisiumSaya {
  periode: string
  jendela: JendelaYudisium
  mahasiswa: BiodataLulusan
  syarat: Syarat[]
  dokumen: DokumenYudisium[]
  hasil: HasilStudi
  peserta: PesertaView | null
}

export interface DaftarYudisiumInput {
  berkas: Record<string, BerkasKp>
  /** Mahasiswa menyatakan biodata sesuai ijazah terakhir */
  dataBenar: boolean
}

export interface TetapkanInput { ids: string[], tanggal: string, noSk: string }
export interface IjazahInput { nomorIjazah: string, diserahkan: string }

/** Lampiran SK yudisium: daftar lulusan satu SK. */
export interface DaftarLulusan {
  noSk: string
  tanggal: string
  periode: string
  kop: { nama: string, unit: string, alamat: string, kontak: string, kota: string }
  penandatangan: { jabatan: string, nama: string, nomorInduk: string }
  lulusan: { nim: string, nama: string, prodi: string, ipk: number, sksLulus: number, masaStudi: number, predikat: string }[]
}
