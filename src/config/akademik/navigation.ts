import type { RouteLocationRaw } from 'vue-router'
import type { UserRole } from '@/types/auth'

export interface AkademikNavItem {
  /** Kunci unik; untuk fitur "segera" juga dipakai di URL /app/akademik/segera/:key */
  key: string
  label: string
  icon: string
  description: string
  /** Tujuan route. Kosong = fitur belum dibangun (halaman "Segera hadir"). */
  to?: RouteLocationRaw
}

export interface AkademikNavSection {
  label: string
  roles: UserRole[]
  items: AkademikNavItem[]
}

/** Peran yang boleh membuka aplikasi Akademik. */
export const akademikRoles: UserRole[] = ['admin', 'mahasiswa', 'dosen']

export const akademikNav: AkademikNavSection[] = [
  {
    label: 'Umum',
    roles: ['admin', 'mahasiswa', 'dosen'],
    items: [
      { key: 'dashboard', label: 'Dashboard', icon: 'layout-dashboard', description: 'Ringkasan akademik.', to: { name: 'akademik-dashboard' } },
    ],
  },
  {
    label: 'Administrasi',
    roles: ['admin'],
    items: [
      { key: 'master', label: 'Master Data', icon: 'database', description: 'Data induk akademik.', to: { name: 'akademik-master' } },
      { key: 'kelas-kuliah', label: 'Kelas Kuliah & Jadwal', icon: 'calendar-clock', to: { name: 'akademik-kelas' }, description: 'Penawaran mata kuliah per semester, dosen pengampu, ruang, kuota, dan jadwal. Menjadi dasar pengisian KRS.' },
      { key: 'rps', label: 'Manajemen RPS', icon: 'notebook-pen', description: 'Rencana Pembelajaran Semester: CPL yang dibebankan, CPMK, Sub-CPMK, rencana mingguan, dan bobot penilaian.' },
      { key: 'status-mahasiswa', label: 'Status Mahasiswa', icon: 'user-check', to: { name: 'akademik-status-mahasiswa' }, description: 'Proses cuti, aktif kembali, non-aktif, dan drop-out beserta riwayatnya.' },
      { key: 'surat', label: 'Layanan Surat', icon: 'file-text', to: { name: 'akademik-surat-admin' }, description: 'Proses permohonan surat mahasiswa: keterangan aktif, pengantar penelitian, rekomendasi, dan keterangan lulus.' },
      { key: 'kp-admin', label: 'Kerja Praktek', icon: 'folder-kanban', to: { name: 'akademik-kp-admin' }, description: 'Verifikasi pengajuan KP, penetapan pembimbing, penjadwalan seminar, dan penguji.' },
      { key: 'ta-admin', label: 'Tugas Akhir', icon: 'graduation-cap', to: { name: 'akademik-ta-admin' }, description: 'Persetujuan judul, penetapan pembimbing, jadwal dan hasil ujian, serta verifikasi dokumen final.' },
      { key: 'yudisium', label: 'Yudisium & Kelulusan', icon: 'medal', to: { name: 'akademik-yudisium-admin' }, description: 'Periksa berkas calon lulusan, tetapkan kelulusan dengan SK, dan catat ijazah.' },
      { key: 'monitoring', label: 'Monitoring KRS & Nilai', icon: 'monitor-check', to: { name: 'akademik-monitoring' }, description: 'Pantau mahasiswa yang belum KRS, KRS yang belum disetujui, dan nilai yang belum masuk.' },
    ],
  },
  {
    label: 'Perkuliahan Saya',
    roles: ['mahasiswa'],
    items: [
      { key: 'profil', label: 'Profil & Riwayat Status', icon: 'id-card', to: { name: 'akademik-profil' }, description: 'Biodata, status mahasiswa saat ini, dan riwayat keaktifan per semester.' },
      { key: 'mata-kuliah-prodi', label: 'Mata Kuliah Prodi', icon: 'book-open-text', to: { name: 'akademik-mata-kuliah-prodi' }, description: 'Daftar mata kuliah di kurikulum prodi Anda beserta prasyaratnya.' },
      { key: 'krs', label: 'KRS', icon: 'clipboard-list', to: { name: 'akademik-krs' }, description: 'Pengisian Kartu Rencana Studi dan status persetujuan dosen wali.' },
      { key: 'jadwal', label: 'Jadwal Kuliah', icon: 'calendar-days', to: { name: 'akademik-jadwal' }, description: 'Jadwal mingguan dari KRS yang sudah disetujui.' },
      { key: 'khs', label: 'KHS & Transkrip', icon: 'file-spreadsheet', to: { name: 'akademik-khs' }, description: 'Kartu Hasil Studi per semester dan transkrip nilai kumulatif.' },
      { key: 'kp', label: 'Kerja Praktek', icon: 'briefcase', to: { name: 'akademik-kp' }, description: 'Pengajuan KP, bimbingan, pendaftaran seminar, dan unggah dokumen final.' },
      { key: 'ta', label: 'Tugas Akhir', icon: 'graduation-cap', to: { name: 'akademik-ta' }, description: 'Pengajuan judul, bimbingan, ujian proposal hingga ujian akhir, dan dokumen final.' },
      { key: 'yudisium-saya', label: 'Yudisium', icon: 'medal', to: { name: 'akademik-yudisium' }, description: 'Cek syarat lulus, daftar yudisium, dan lihat hasil kelulusan.' },
      { key: 'layanan', label: 'Surat & Permohonan', icon: 'file-text', to: { name: 'akademik-layanan' }, description: 'Minta surat keterangan, ajukan cuti, aktif kembali, atau pengunduran diri.' },
      { key: 'angkatan', label: 'Teman Angkatan', icon: 'users-round', to: { name: 'akademik-angkatan' }, description: 'Daftar mahasiswa satu angkatan di prodi Anda.' },
      { key: 'dosen-prodi', label: 'Dosen Prodi', icon: 'presentation', to: { name: 'akademik-dosen-prodi' }, description: 'Daftar dosen di program studi Anda.' },
      { key: 'kalender', label: 'Kalender Akademik', icon: 'calendar-range', to: { name: 'akademik-kalender' }, description: 'Jadwal kegiatan akademik semester berjalan.' },
    ],
  },
  {
    label: 'Dosen',
    roles: ['dosen'],
    items: [
      { key: 'mahasiswa-wali', label: 'Mahasiswa Wali', icon: 'users', to: { name: 'akademik-mahasiswa-wali' }, description: 'Daftar mahasiswa bimbingan akademik Anda dan permohonan cuti yang perlu ditinjau.' },
      { key: 'persetujuan-krs', label: 'Persetujuan KRS', icon: 'clipboard-check', to: { name: 'akademik-persetujuan-krs' }, description: 'Tinjau dan setujui KRS mahasiswa wali.' },
      { key: 'input-nilai', label: 'Input Nilai', icon: 'sigma', to: { name: 'akademik-input-nilai' }, description: 'Input nilai komponen dan nilai akhir kelas yang Anda ampu.' },
      { key: 'bimbingan-kp', label: 'Bimbingan KP', icon: 'briefcase', to: { name: 'akademik-bimbingan-kp' }, description: 'Catatan bimbingan dan persetujuan seminar mahasiswa KP.' },
      { key: 'bimbingan-ta', label: 'Bimbingan Tugas Akhir', icon: 'graduation-cap', to: { name: 'akademik-bimbingan-ta' }, description: 'Catatan bimbingan dan persetujuan ujian mahasiswa tugas akhir.' },
    ],
  },
]

export function findNavItem(key: string): AkademikNavItem | undefined {
  for (const section of akademikNav) {
    const item = section.items.find(i => i.key === key)
    if (item)
      return item
  }
}
