import type { BerkasKp, KpLog, LogbookEntry } from './kp'

/**
 * Tugas Akhir (skripsi / tesis / disertasi, sesuai jenjang prodi):
 * pengajuan judul → ujian proposal → seminar hasil → ujian akhir → dokumen final.
 * Setiap ujian didahului bimbingan.
 */

export const UJIAN_TA = ['proposal', 'hasil', 'akhir'] as const
export type TaUjianJenis = typeof UJIAN_TA[number]
export type TaTahap = 'pengajuan' | TaUjianJenis | 'dokumen-final' | 'selesai'

export interface TaPengajuanInput {
  judul: string
  latarBelakang: string
  deskripsi: string
  /** Urutan menentukan Pembimbing 1, 2, ... */
  pembimbingIds: string[]
}

export interface TaLogbook extends LogbookEntry {
  pembimbingId: string
  /** Ujian yang sedang disiapkan saat bimbingan ini */
  ujian: TaUjianJenis
}

export interface TaJadwal {
  tanggal: string
  mulai: string
  selesai: string
  ruangId: string
  pengujiIds: string[]
}

export type TaHasilUjian = 'lulus' | 'lulus-revisi' | 'tidak-lulus'

export interface TaUjian {
  /** 'mengulang' = tidak lulus, harus mendaftar ujian yang sama lagi */
  status: 'belum' | 'menunggu-pembimbing' | 'dikembalikan' | 'menunggu-jadwal' | 'dijadwalkan' | 'mengulang' | 'lulus'
  naskah?: BerkasKp
  /** Persetujuan tiap pembimbing; semua harus setuju sebelum dijadwalkan */
  persetujuan: { dosenId: string, status: 'menunggu' | 'disetujui' | 'dikembalikan', catatan?: string }[]
  jadwal?: TaJadwal
  hasil?: TaHasilUjian
  nilai?: number
  catatan?: string
}

export interface TugasAkhir {
  id: string
  mahasiswaId: string
  periodeId: string
  tahap: TaTahap
  pengajuan: TaPengajuanInput & {
    status: 'draft' | 'diajukan' | 'disetujui' | 'ditolak'
    catatanAdmin?: string
  }
  /** Pembimbing yang ditetapkan admin/TU saat judul disetujui */
  pembimbingIds: string[]
  logbook: TaLogbook[]
  ujian: Record<TaUjianJenis, TaUjian>
  dokumenFinal: {
    status: 'belum' | 'diajukan' | 'revisi' | 'diverifikasi'
    berkas: Record<string, BerkasKp>
    catatanAdmin?: string
  }
  nilaiAkhir?: { angka: number, huruf: string }
  riwayat: KpLog[]
}

/** Aturan global dari master "Pengaturan Tugas Akhir". */
export interface TaPengaturan {
  minPembimbing: number
  minPenguji: number
  minBimbingan: Record<TaUjianJenis, number>
  nilaiLulus: number
}

export interface TaUjianView extends TaUjian {
  jenis: TaUjianJenis
  /** Mis. "Ujian proposal", "Seminar hasil", "Ujian skripsi" */
  label: string
  ruang?: string
  penguji: string[]
  namaPersetujuan: { dosenId: string, nama: string, status: TaUjian['persetujuan'][number]['status'], catatan?: string }[]
  bimbinganDisetujui: number
  minimalBimbingan: number
}

export interface TaView extends Omit<TugasAkhir, 'ujian'> {
  mahasiswa: { id: string, nim: string, nama: string, prodi: string, fakultasId: string, jenjang: string, semesterKe: number, ipk: number, sksLulus: number }
  /** "Skripsi" | "Tesis" | "Disertasi" | "Tugas Akhir" */
  karya: string
  langkah: { key: string, label: string }[]
  /** Pembimbing yang berlaku: usulan selama pengajuan, ketetapan admin setelahnya */
  pembimbing: { id: string, nama: string }[]
  ujian: TaUjianView[]
  dokumenWajib: { id: string, nama: string, wajib: boolean }[]
  menunggu: 'mahasiswa' | 'pembimbing' | 'admin' | null
  ringkasStatus: string
}
