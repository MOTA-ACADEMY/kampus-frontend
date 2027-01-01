import type { JenisStatus } from '@/types/layanan'

/** Jenis permohonan perubahan status yang bisa diajukan mahasiswa. */
export const jenisStatus: Record<JenisStatus, {
  label: string
  deskripsi: string
  /** Kode status (master status-mahasiswa) yang boleh mengajukan */
  dari: string[]
  /** Kode status setelah disetujui */
  ke: string
  /** Hanya selama masa Pengajuan Cuti di kalender akademik */
  terjadwal: boolean
  berkas: string
  berkasWajib: boolean
  /** Keputusan akhir hanya oleh Admin Universitas */
  khususUniversitas: boolean
}> = {
  'cuti': {
    label: 'Cuti akademik',
    deskripsi: 'Berhenti sementara selama satu semester. Ajukan lagi bila perlu diperpanjang.',
    dari: ['A', 'M'],
    ke: 'C',
    terjadwal: true,
    berkas: 'Dokumen pendukung',
    berkasWajib: false,
    khususUniversitas: false,
  },
  'aktif-kembali': {
    label: 'Aktif kembali',
    deskripsi: 'Kembali kuliah setelah cuti atau non-aktif.',
    dari: ['C', 'N'],
    ke: 'A',
    terjadwal: true,
    berkas: 'Dokumen pendukung',
    berkasWajib: false,
    khususUniversitas: false,
  },
  'undur-diri': {
    label: 'Mengundurkan diri',
    deskripsi: 'Keluar dari kampus secara permanen. Keputusan akhir di tingkat universitas.',
    dari: ['A', 'M', 'C', 'N'],
    ke: 'K',
    terjadwal: false,
    berkas: 'Surat pernyataan bermeterai',
    berkasWajib: true,
    khususUniversitas: true,
  },
}
