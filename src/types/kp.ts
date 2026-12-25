/** Tipe data Kerja Praktek (KP): pengajuan → bimbingan → seminar → dokumen final. */

export type KpTahap = 'pengajuan' | 'bimbingan' | 'seminar' | 'dokumen-final' | 'selesai'

/** Berkas tiruan: hanya metadata (unggah sungguhan dikerjakan backend). */
export interface BerkasKp {
  nama: string
  ukuran: number
  diunggah: string
}

export interface KpLog {
  waktu: string
  oleh: string
  aksi: string
  catatan?: string
}

export interface LogbookEntry {
  id: string
  tanggal: string
  topik: string
  uraian: string
  status: 'menunggu' | 'disetujui' | 'revisi'
  catatanDosen?: string
  /** Nama pembimbing yang dituju, bila pembimbing lebih dari satu (Tugas Akhir) */
  pembimbing?: string
}

export interface KerjaPraktek {
  id: string
  mahasiswaId: string
  periodeId: string
  tahap: KpTahap

  // ---------- 1. Pengajuan
  pengajuan: {
    status: 'draft' | 'diajukan' | 'disetujui' | 'ditolak'
    /** Instansi dari master mitra, atau instansi baru yang diusulkan */
    instansiId?: string
    instansiBaru?: { nama: string, kota: string, alamat: string }
    bagian: string
    topik: string
    deskripsi: string
    mulai: string
    selesai: string
    pembimbingLapangan: { nama: string, jabatan: string, kontak: string }
    usulanPembimbingId?: string
    /** Berkas persyaratan dokumen, per id persyaratan-kp */
    berkas: Record<string, BerkasKp>
    catatanAdmin?: string
  }
  /** Dosen pembimbing, ditetapkan admin saat pengajuan disetujui */
  pembimbingId?: string

  // ---------- 2. Bimbingan
  logbook: LogbookEntry[]

  // ---------- 3. Seminar
  seminar: {
    status: 'belum' | 'menunggu-pembimbing' | 'ditolak-pembimbing' | 'menunggu-jadwal' | 'dijadwalkan' | 'selesai'
    judulLaporan?: string
    draftLaporan?: BerkasKp
    catatanPembimbing?: string
    jadwal?: { tanggal: string, mulai: string, selesai: string, ruangId: string, pengujiIds: string[] }
    nilai?: number
    catatanSeminar?: string
  }

  // ---------- 4. Dokumen final
  dokumenFinal: {
    status: 'belum' | 'diajukan' | 'revisi' | 'diverifikasi'
    berkas: Record<string, BerkasKp>
    catatanAdmin?: string
  }

  nilaiAkhir?: { angka: number, huruf: string }
  riwayat: KpLog[]
}

/** Hasil pengecekan satu persyaratan KP. */
export interface PersyaratanStatus {
  id: string
  nama: string
  jenis: 'Akademik' | 'Dokumen'
  wajib: boolean
  ketentuan: string
  /** Akademik: terpenuhi / tidak / perlu dicek admin. Dokumen: sudah diunggah atau belum. */
  hasil: 'terpenuhi' | 'belum' | 'manual'
  keterangan?: string
}

/** KP lengkap dengan data turunan untuk ditampilkan. */
export interface KpView extends KerjaPraktek {
  mahasiswa: { id: string, nim: string, nama: string, prodi: string, prodiId: string, angkatan: number }
  instansi: { nama: string, kota: string, mitra: boolean }
  pembimbing?: string
  usulanPembimbing?: string
  logbookDisetujui: number
  minimalBimbingan: number
  ruangSeminar?: string
  penguji: string[]
  /** Hal yang sedang ditunggu, untuk badge & daftar tugas */
  menunggu: 'mahasiswa' | 'pembimbing' | 'admin' | null
  ringkasStatus: string
}

/** Jenis dokumen final yang wajib diunggah. */
export const DOKUMEN_FINAL = [
  { id: 'laporan', nama: 'Laporan akhir KP (PDF)', wajib: true },
  { id: 'pengesahan', nama: 'Lembar pengesahan bertanda tangan', wajib: true },
  { id: 'penilaian-lapangan', nama: 'Formulir penilaian pembimbing lapangan', wajib: true },
  { id: 'dokumentasi', nama: 'Dokumentasi kegiatan (opsional)', wajib: false },
] as const
