/** Tipe data halaman-halaman mahasiswa di aplikasi Akademik. */

export interface ProfilMahasiswa {
  id: string
  nim: string
  nama: string
  statusKode: string
  status: string
  akademik: {
    prodi: string
    jenjang: string
    fakultas: string
    angkatan: number
    kelasProgram: string
    jalurMasuk: string
    jenisPendaftaran: string
    dosenWali: string
    semesterKe: number
    /** Batas masa studi (semester) dari jenjang */
    batasSemester: number
    ipk: number
    sksLulus: number
    sksTarget: number
  }
  pribadi: {
    jenisKelamin: string
    tempatLahir: string
    tanggalLahir: string
    agama: string
  }
  kontak: KontakMahasiswa
  riwayat: RiwayatStatus[]
}

export interface KontakMahasiswa {
  email: string
  telepon: string
  alamat: string
}

export interface RiwayatStatus {
  semesterKe: number
  periodeKode: string
  periodeNama: string
  status: string
  /** true untuk periode yang sedang berjalan */
  berjalan: boolean
  sks: number
  ips: number | null
  ipk: number | null
  keterangan?: string
}

export type StatusMkMahasiswa = 'lulus' | 'diambil' | 'mengulang' | 'belum'

export interface MkKurikulum {
  id: string
  kode: string
  nama: string
  semester: number
  sks: number
  sksTeori: number
  sksPraktik: number
  sifat: string
  jenis: string
  prasyarat: { kode: string, nama: string }[]
  status: StatusMkMahasiswa
  nilai?: string
}

export interface KurikulumProdi {
  kurikulum: { kode: string, nama: string, tahunBerlaku: number, sksWajib: number, sksPilihan: number }
  prodi: string
  semesterKe: number
  mataKuliah: MkKurikulum[]
}

export interface TemanAngkatan {
  id: string
  nim: string
  nama: string
  jenisKelamin: string
  status: string
  statusKode: string
  kelasProgram: string
  /** true untuk mahasiswa yang sedang login */
  saya: boolean
}

export interface DosenProdi {
  id: string
  nama: string
  nidn: string
  jabatanFungsional: string
  pendidikan: string
  email: string
  status: string
  /** Peran khusus: Kaprodi, Dekan, dosen wali Anda */
  peran: string[]
  /** Kelas yang diampu di periode aktif */
  mengajar: { kode: string, nama: string, kelas: string }[]
}

export interface KalenderItem {
  id: string
  kegiatan: string
  mulai: string
  selesai: string
  keterangan: string
  waktu: 'selesai' | 'berlangsung' | 'akan-datang'
}

export interface KalenderAkademik {
  periode: { id: string, nama: string, mulai: string, selesai: string }
  /** Periode lain yang punya kegiatan, untuk pilihan */
  periodeLain: { id: string, nama: string }[]
  items: KalenderItem[]
}
