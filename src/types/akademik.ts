/** Tipe data dashboard aplikasi Akademik. */

export interface AgendaItem {
  id: string
  kegiatan: string
  mulai: string
  selesai: string
  keterangan?: string
  /** 'berlangsung' bila hari ini berada di rentang tanggal */
  waktu: 'berlangsung' | 'akan-datang'
}

export interface PeriodeRingkas {
  id: string
  kode: string
  nama: string
  mulai: string
  selesai: string
}

export interface AdminDashboard {
  /** Wilayah data yang dirangkum (sesuai tingkat admin) */
  wilayah: { level: 'universitas' | 'fakultas' | 'prodi', label: string }
  periode: PeriodeRingkas | null
  stats: {
    mahasiswaAktif: number
    mahasiswaTotal: number
    mahasiswaBaru: number
    dosenAktif: number
    dosenTotal: number
    prodiAktif: number
    fakultas: number
    mataKuliah: number
  }
  /** Mahasiswa aktif per prodi, urut terbesar */
  perProdi: { prodiId: string, nama: string, jenjang: string, jumlah: number }[]
  /** Mahasiswa aktif per kelas program (dipakai bila wilayah hanya 1 prodi) */
  perKelas: { kelasId: string, nama: string, jumlah: number }[]
  /** Seluruh mahasiswa per status */
  perStatus: { statusId: string, kode: string, nama: string, jumlah: number }[]
  /** Mahasiswa per angkatan (urut tahun) */
  perAngkatan: { angkatan: number, jumlah: number }[]
  /** Progres KRS periode aktif, dari mahasiswa yang boleh KRS */
  krs: { disetujui: number, menunggu: number, belum: number }
  agenda: AgendaItem[]
}

export interface RiwayatSemester {
  periodeKode: string
  periodeNama: string
  semesterKe: number
  status: 'Aktif' | 'Cuti' | 'Non-aktif' | 'Kampus Merdeka'
  sks: number
  ips: number | null
  ipk: number | null
}

export interface JadwalItem {
  hari: number
  mulai: string
  selesai: string
  kodeMk: string
  namaMk: string
  sks: number
  ruang: string
  dosen: string
  kelas: string
}

export type KrsStatusLabel = 'Disetujui' | 'Menunggu persetujuan' | 'Draf' | 'Ditolak' | 'Belum diisi'

export interface MahasiswaDashboard {
  mahasiswa: {
    id: string
    nim: string
    nama: string
    angkatan: number
    prodi: string
    jenjang: string
    fakultas: string
    dosenWali: string
    status: string
    statusKode: string
    bolehKrs: boolean
    kelasProgram: string
  }
  periode: PeriodeRingkas | null
  semesterKe: number
  ipk: number
  sksLulus: number
  sksTarget: number
  riwayat: RiwayatSemester[]
  krs: { status: KrsStatusLabel, sks: number, jumlahMk: number, maksSks: number }
  jadwalHariIni: JadwalItem[]
  /** Kalau hari ini tidak ada kuliah, jadwal hari kuliah berikutnya */
  jadwalBerikutnya: { hari: number, items: JadwalItem[] } | null
  agenda: AgendaItem[]
}

export interface DosenDashboard {
  dosen: { id: string, nama: string, nidn: string, prodi: string, jabatanFungsional: string }
  periode: PeriodeRingkas | null
  mahasiswaWali: { total: number, aktif: number, krsMenunggu: number }
  agenda: AgendaItem[]
}
