/** Tipe data perkuliahan: kelas kuliah, KRS, KHS & transkrip. */

/** 1 = Senin ... 6 = Sabtu */
export type Hari = 1 | 2 | 3 | 4 | 5 | 6

/** Kelas yang ditawarkan pada satu periode (dasar KRS & jadwal). */
export interface KelasKuliah {
  id: string
  periodeId: string
  prodiId: string
  mataKuliahId: string
  /** Nama kelas, mis. "A" */
  nama: string
  dosenIds: string[]
  kelasProgramId?: string
  /** Kosong untuk MK tanpa tatap muka terjadwal (KP, KKN, Tugas Akhir) */
  hari?: Hari
  mulai?: string
  selesai?: string
  ruangId?: string
  kuota: number
}

/** Kelas kuliah + data turunan untuk ditampilkan. */
export interface KelasKuliahView extends KelasKuliah {
  kodeMk: string
  namaMk: string
  sks: number
  semester: number
  sifat: string
  jenis: string
  prodi: string
  dosen: string[]
  ruang?: string
  terisi: number
}

export type KrsStatus = 'draft' | 'diajukan' | 'disetujui' | 'ditolak'

export interface KrsLog {
  status: KrsStatus
  waktu: string
  oleh: string
  catatan?: string
}

export interface Krs {
  id: string
  mahasiswaId: string
  periodeId: string
  kelasIds: string[]
  status: KrsStatus
  catatanWali?: string
  riwayat: KrsLog[]
}

/** Masalah pada rencana studi (dicek di frontend & backend). */
export interface KrsIssue {
  level: 'error' | 'warning'
  pesan: string
  kelasId?: string
}

export interface NilaiMk {
  mataKuliahId: string
  kode: string
  nama: string
  sks: number
  semester: number
  nilaiAngka: number
  huruf: string
  bobot: number
  lulus: boolean
}

export interface KhsSemester {
  periodeKode: string
  periodeNama: string
  semesterKe: number
  status: 'Aktif' | 'Cuti'
  nilai: NilaiMk[]
  sks: number
  ips: number | null
  sksKumulatif: number
  ipk: number | null
  /** Hanya semester berjalan: MK di KRS yang nilainya belum terbit (IPS masih sementara bila tidak kosong) */
  belumTerbit?: { mataKuliahId: string, kode: string, nama: string, sks: number }[]
}

/** Ringkasan akademik satu mahasiswa untuk halaman KRS/KHS & persetujuan dosen wali. */
export interface RingkasanAkademik {
  mahasiswaId: string
  nim: string
  nama: string
  angkatan: number
  prodiId: string
  prodi: string
  semesterKe: number
  dosenWali: string
  ipk: number
  ipsLalu: number | null
  sksLulus: number
  maksSks: number
}

/** Kelas yang ditawarkan untuk KRS seorang mahasiswa, lengkap dengan kelayakannya. */
export interface PenawaranMk {
  mataKuliahId: string
  kode: string
  nama: string
  sks: number
  semester: number
  sifat: string
  jenis: string
  prasyarat: { kode: string, nama: string, lulus: boolean }[]
  /** Nilai sebelumnya bila sudah pernah mengambil */
  nilaiSebelumnya?: string
  /** Alasan tidak bisa diambil (prasyarat, sudah lulus baik) */
  terkunci?: string
  kelas: KelasKuliahView[]
}

export interface KrsDetail {
  krs: Krs | null
  ringkasan: RingkasanAkademik
  periode: { id: string, nama: string }
  /** Masa pengisian KRS */
  jendela: { mulai: string, selesai: string, buka: boolean, demoDibuka: boolean }
  /** Alasan KRS tidak bisa diisi karena status mahasiswa (mis. cuti) */
  blokir?: string
  kelasDipilih: KelasKuliahView[]
}
