import type { LogStatus, Permohonan } from '@/types/layanan'
import type { MasterRecord } from '@/types/master'
import { DEMO_NIM } from './perkuliahan'

/*
 * Data tiruan layanan akademik: permohonan status & surat di berbagai tahap.
 * Permohonan berjadwal (cuti, aktif kembali) bertanggal di dalam masa Pengajuan Cuti.
 */

type Tables = (entity: string) => readonly MasterRecord[]
type Baris = [nim: string, kategori: Permohonan['kategori'], jenis: string, tahap: Permohonan['tahap'], tanggal: string, keperluan: string, lain?: Partial<Permohonan>]

const baris: Baris[] = [
  ['2025010005', 'status', 'aktif-kembali', 'wali', '2026-09-16T09:20:00', 'Urusan keluarga sudah selesai dan saya siap melanjutkan kuliah.'],
  ['2025010011', 'status', 'cuti', 'wali', '2026-09-17T13:05:00', 'Menjalani pemulihan pascaoperasi selama kurang lebih empat bulan.', { berkas: { nama: 'surat_keterangan_dokter.pdf', ukuran: 412_000, diunggah: '2026-09-17T13:02:00' } }],
  ['2023010004', 'status', 'cuti', 'admin', '2026-09-14T10:40:00', 'Mengikuti program magang penuh waktu di luar kota.'],
  ['2024080002', 'status', 'aktif-kembali', 'admin', '2026-09-15T08:30:00', 'Terlambat registrasi karena kendala biaya, sekarang sudah dilunasi.'],
  ['2024010008', 'status', 'undur-diri', 'admin', '2026-12-18T11:15:00', 'Pindah domisili mengikuti orang tua.', { berkas: { nama: 'surat_pernyataan_undur_diri.pdf', ukuran: 265_000, diunggah: '2026-12-18T11:12:00' } }],
  ['2025020004', 'status', 'cuti', 'selesai', '2026-08-20T09:00:00', 'Membantu usaha keluarga.', { noSk: '214/UNUS/SK-CT/IX/2026' }],
  ['2025010008', 'status', 'undur-diri', 'selesai', '2026-09-02T10:00:00', 'Diterima di perguruan tinggi kedinasan.', { noSk: '221/UNUS/SK-UD/IX/2026', berkas: { nama: 'pernyataan_undur_diri.pdf', ukuran: 240_000, diunggah: '2026-09-02T09:58:00' } }],

  [DEMO_NIM, 'surat', 'js-ska', 'selesai', '2026-10-06T08:45:00', 'Tunjangan anak pada instansi orang tua'],
  ['2024010001', 'surat', 'js-ska', 'admin', '2026-12-29T09:10:00', 'Pengurusan BPJS Kesehatan'],
  ['2022010003', 'surat', 'js-spp', 'admin', '2026-12-28T14:25:00', 'Evaluasi kebergunaan aplikasi layanan publik', { tujuan: 'Kepala Dinas Komunikasi dan Informatika Kota Bandung' }],
  ['2022010002', 'surat', 'js-skl', 'admin', '2026-12-30T10:05:00', 'Melamar pekerjaan'],
  ['2023010006', 'surat', 'js-srb', 'admin', '2026-12-30T15:40:00', 'Mendaftar Beasiswa Prestasi Daerah 2027'],
  ['2022040003', 'surat', 'js-skl', 'selesai', '2026-11-11T09:30:00', 'Pendaftaran program magister'],
  ['2023040002', 'surat', 'js-ska', 'selesai', '2026-11-18T13:20:00', 'Perpanjangan visa pertukaran pelajar'],
  ['2023010007', 'surat', 'js-srb', 'ditolak', '2026-12-10T10:10:00', 'Beasiswa', { catatan: 'Tuliskan nama beasiswa dan penyelenggaranya, lalu ajukan kembali.' }],
]

export function seedLayanan(t: Tables, periode: MasterRecord) {
  const permohonan: Permohonan[] = []
  const log: LogStatus[] = []
  for (const [nim, kategori, jenis, tahap, waktu, keperluan, lain] of baris) {
    const mhs = t('mahasiswa').find(m => m.nim === nim)
    if (!mhs)
      continue
    const wali = String(t('dosen').find(d => d.id === mhs.dosenWaliId)?.nama ?? 'Dosen wali')
    const nanti = (jam: number) => waktu.replace(/T.*/, `T${String(jam).padStart(2, '0')}:30:00`)
    const p: Permohonan = {
      id: `pm-${permohonan.length + 1}`,
      kategori,
      jenis,
      mahasiswaId: mhs.id,
      periodeId: periode.id,
      keperluan,
      tahap,
      ...lain,
      riwayat: [{ waktu, oleh: String(mhs.nama), aksi: 'Mengajukan permohonan' }],
    }
    if (kategori === 'status' && tahap !== 'wali')
      p.riwayat.push({ waktu: nanti(15), oleh: wali, aksi: 'Dosen wali menyetujui', catatan: 'Sudah berdiskusi dengan mahasiswa.' })
    if (tahap === 'selesai')
      p.riwayat.push({ waktu: nanti(16), oleh: 'Administrator', aksi: kategori === 'status' ? 'Permohonan disetujui' : 'Surat diterbitkan' })
    if (tahap === 'ditolak')
      p.riwayat.push({ waktu: nanti(16), oleh: 'Admin Prodi TI', aksi: 'Permohonan ditolak', catatan: p.catatan })
    if (kategori === 'status' && tahap === 'selesai') {
      log.push({
        id: `ls-${log.length + 1}`,
        mahasiswaId: mhs.id,
        periode: String(periode.nama),
        dari: 'Aktif',
        ke: jenis === 'cuti' ? 'Cuti' : 'Mengundurkan diri',
        waktu: nanti(16),
        oleh: 'Administrator',
        alasan: keperluan,
        noSk: p.noSk,
      })
    }
    permohonan.push(p)
  }
  return { permohonan, log }
}
