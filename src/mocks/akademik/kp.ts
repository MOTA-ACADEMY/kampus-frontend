import type { BerkasKp, KerjaPraktek, KpTahap, LogbookEntry } from '@/types/kp'
import type { MasterRecord } from '@/types/master'
import { tanggalLokal } from '@/lib/format'
import { CALON_LULUS, DEMO_NIM, seeded } from './perkuliahan'

/*
 * Data tiruan Kerja Praktek: beberapa mahasiswa di tahap yang berbeda-beda
 * supaya halaman admin & dosen pembimbing langsung berisi saat demo.
 * Akun demo mahasiswa (DEMO_NIM) sengaja BELUM mengajukan KP.
 */

type Tables = (entity: string) => readonly MasterRecord[]

const topikLogbook = [
  ['Orientasi & pengenalan lingkungan kerja', 'Mengikuti orientasi, mempelajari struktur organisasi dan alur kerja tim.'],
  ['Analisis kebutuhan sistem', 'Wawancara pengguna dan menyusun daftar kebutuhan fungsional.'],
  ['Perancangan basis data', 'Menyusun ERD dan skema tabel untuk modul yang dikerjakan.'],
  ['Perancangan antarmuka', 'Membuat wireframe halaman utama dan alur pengguna.'],
  ['Implementasi modul login & hak akses', 'Membangun fitur autentikasi dan pembatasan akses per peran.'],
  ['Implementasi modul laporan', 'Membuat laporan bulanan beserta ekspor ke PDF.'],
  ['Pengujian fungsional', 'Menguji fitur bersama pengguna dan mencatat temuan.'],
  ['Perbaikan temuan pengujian', 'Memperbaiki bug dan menyesuaikan tampilan sesuai masukan.'],
  ['Penyusunan dokumentasi', 'Menulis panduan pengguna dan dokumentasi teknis.'],
  ['Penyusunan laporan KP bab 1–3', 'Menulis latar belakang, tinjauan instansi, dan metodologi.'],
]

const bagian = ['Divisi Teknologi Informasi', 'Bagian Pengembangan Aplikasi', 'Tim Infrastruktur Jaringan', 'Unit Data & Analitik']
const topik = [
  'Pengembangan Sistem Informasi Inventaris Berbasis Web',
  'Implementasi Dashboard Monitoring Jaringan',
  'Perancangan Aplikasi Pelaporan Kinerja Pegawai',
  'Otomasi Pengujian Aplikasi Mobile',
  'Pembangunan API Layanan Data Pelanggan',
  'Analisis Data Transaksi untuk Deteksi Anomali',
  'Migrasi Layanan ke Infrastruktur Cloud',
  'Pengembangan Modul Absensi Berbasis QR Code',
  'Sistem Antrean Layanan Publik Daring',
  'Perancangan Data Warehouse Penjualan',
]

const berkas = (nama: string, waktu: string, ukuran = 240_000): BerkasKp => ({ nama, ukuran, diunggah: waktu })

export function addDays(iso: string, days: number) {
  const d = new Date(`${iso}T00:00:00`)
  d.setDate(d.getDate() + days)
  return tanggalLokal(d)
}

function logbook(n: number, menunggu: number, start: string, rand: () => number): LogbookEntry[] {
  return Array.from({ length: n }, (_, i) => {
    const [t, u] = topikLogbook[i % topikLogbook.length]!
    const status: LogbookEntry['status'] = i >= n - menunggu ? 'menunggu' : (i === 2 && rand() < 0.5 ? 'revisi' : 'disetujui')
    return {
      id: `log-${i + 1}`,
      tanggal: addDays(start, i * 7),
      topik: t,
      uraian: u,
      status,
      catatanDosen: status === 'revisi' ? 'Lengkapi uraian dengan hasil yang dicapai minggu ini.' : status === 'disetujui' && i % 3 === 0 ? 'Baik, lanjutkan.' : undefined,
    }
  })
}

/** [prodi, angkatan, tahap tujuan, pembimbing] */
type Rencana = [string, number, 'diajukan' | 'bimbingan' | 'seminar-pembimbing' | 'seminar-jadwal' | 'seminar-dijadwalkan' | 'dokumen' | 'selesai', string | null]
const rencana: Rencana[] = [
  ['prodi-ti', 2023, 'diajukan', null],
  ['prodi-ti', 2023, 'diajukan', null],
  ['prodi-ti', 2023, 'bimbingan', 'dsn-04'],
  ['prodi-ti', 2023, 'bimbingan', 'dsn-04'],
  ['prodi-ti', 2022, 'seminar-pembimbing', 'dsn-04'],
  ['prodi-si', 2023, 'seminar-jadwal', 'dsn-05'],
  ['prodi-si', 2023, 'seminar-dijadwalkan', 'dsn-02'],
  ['prodi-si', 2023, 'dokumen', 'dsn-04'],
  ['prodi-ti', 2022, 'selesai', 'dsn-03'],
  ['prodi-si', 2023, 'bimbingan', 'dsn-07'],
]

export function seedKp(t: Tables, periode: MasterRecord): KerjaPraktek[] {
  const rand = seeded(1945)
  const instansi = t('instansi-kp')
  const persyaratan = t('persyaratan-kp')
  const dipakai = new Set<string>()
  const result: KerjaPraktek[] = []

  rencana.forEach(([prodiId, angkatan, target, pembimbingId], idx) => {
    const mhs = t('mahasiswa').find(m => m.prodiId === prodiId && m.angkatan === angkatan && m.statusId === 'st-a' && m.nim !== DEMO_NIM && !CALON_LULUS.includes(String(m.nim)) && !dipakai.has(m.id))
    if (!mhs)
      return
    dipakai.add(mhs.id)
    const nama = String(mhs.nama)
    const mulai = addDays('2026-09-07', idx * 3)
    const waktuAju = `${addDays(mulai, -21)}T10:00:00`
    const ins = instansi[idx % instansi.length]
    const tahap: KpTahap = target === 'diajukan' ? 'pengajuan' : target === 'bimbingan' ? 'bimbingan' : target.startsWith('seminar') ? 'seminar' : target === 'dokumen' ? 'dokumen-final' : 'selesai'
    const berkasSyarat: Record<string, BerkasKp> = {}
    for (const p of persyaratan.filter(p => p.prodiId === prodiId && p.jenis === 'Dokumen' && p.wajib))
      berkasSyarat[p.id] = berkas(`${String(p.nama).split(' ').slice(0, 3).join('_').toLowerCase()}_${mhs.nim}.pdf`, waktuAju)

    const kp: KerjaPraktek = {
      id: `kp-${mhs.nim}`,
      mahasiswaId: mhs.id,
      periodeId: periode.id,
      tahap,
      pengajuan: {
        status: target === 'diajukan' ? 'diajukan' : 'disetujui',
        instansiId: ins?.id,
        bagian: bagian[idx % bagian.length]!,
        topik: topik[idx % topik.length]!,
        deskripsi: 'Membantu tim dalam pengembangan dan pengujian sistem sesuai kebutuhan instansi.',
        mulai,
        selesai: addDays(mulai, 84),
        pembimbingLapangan: { nama: ['Bpk. Andri Wijaya', 'Ibu Sinta Dewi', 'Bpk. Rahmat Hidayat'][idx % 3]!, jabatan: 'Supervisor TI', kontak: `08${String(1000000000 + idx * 7919).slice(0, 10)}` },
        usulanPembimbingId: pembimbingId ?? 'dsn-04',
        berkas: berkasSyarat,
      },
      pembimbingId: pembimbingId ?? undefined,
      logbook: [],
      seminar: { status: 'belum' },
      dokumenFinal: { status: 'belum', berkas: {} },
      riwayat: [{ waktu: waktuAju, oleh: nama, aksi: 'Mengajukan KP' }],
    }
    if (target !== 'diajukan') {
      kp.riwayat.push({ waktu: `${addDays(mulai, -14)}T09:00:00`, oleh: 'Admin Prodi', aksi: 'Pengajuan disetujui, pembimbing ditetapkan' })
      kp.logbook = target === 'bimbingan' ? logbook(5, 2, mulai, rand) : logbook(9, 0, mulai, rand).map(l => ({ ...l, status: 'disetujui' }))
    }
    if (target.startsWith('seminar') || target === 'dokumen' || target === 'selesai') {
      kp.seminar = {
        status: target === 'seminar-pembimbing' ? 'menunggu-pembimbing' : target === 'seminar-jadwal' ? 'menunggu-jadwal' : target === 'seminar-dijadwalkan' ? 'dijadwalkan' : 'selesai',
        judulLaporan: kp.pengajuan.topik,
        draftLaporan: berkas(`draft_laporan_kp_${mhs.nim}.pdf`, `${addDays(mulai, 70)}T13:00:00`, 1_850_000),
      }
      kp.riwayat.push({ waktu: `${addDays(mulai, 70)}T13:00:00`, oleh: nama, aksi: 'Mendaftar seminar KP' })
      if (target !== 'seminar-pembimbing')
        kp.riwayat.push({ waktu: `${addDays(mulai, 72)}T10:00:00`, oleh: 'Dosen pembimbing', aksi: 'Menyetujui pendaftaran seminar' })
      if (['seminar-dijadwalkan', 'dokumen', 'selesai'].includes(target)) {
        const tanggal = target === 'seminar-dijadwalkan' ? '2026-12-22' : '2026-12-10'
        kp.seminar.jadwal = { tanggal, mulai: '09:00', selesai: '10:30', ruangId: 'rg-b-401', pengujiIds: ['dsn-03', 'dsn-06'] }
        kp.riwayat.push({ waktu: `${addDays(mulai, 74)}T08:00:00`, oleh: 'Admin Prodi', aksi: 'Menjadwalkan seminar' })
      }
      if (target === 'dokumen' || target === 'selesai') {
        kp.seminar.nilai = target === 'selesai' ? 86 : 81
        kp.seminar.catatanSeminar = 'Perbaiki bab analisis dan tambahkan lampiran hasil pengujian.'
        kp.riwayat.push({ waktu: '2026-12-10T11:00:00', oleh: 'Admin Prodi', aksi: `Nilai seminar diinput: ${kp.seminar.nilai}` })
        kp.dokumenFinal = {
          status: target === 'selesai' ? 'diverifikasi' : 'diajukan',
          berkas: {
            'laporan': berkas(`laporan_akhir_kp_${mhs.nim}.pdf`, '2026-12-15T09:00:00', 2_400_000),
            'pengesahan': berkas(`lembar_pengesahan_${mhs.nim}.pdf`, '2026-12-15T09:02:00'),
            'penilaian-lapangan': berkas(`penilaian_lapangan_${mhs.nim}.pdf`, '2026-12-15T09:03:00'),
          },
        }
        kp.riwayat.push({ waktu: '2026-12-15T09:05:00', oleh: nama, aksi: 'Mengunggah dokumen final' })
      }
      if (target === 'selesai') {
        kp.nilaiAkhir = { angka: 86, huruf: 'A' }
        kp.riwayat.push({ waktu: '2026-12-16T14:00:00', oleh: 'Admin Prodi', aksi: 'Dokumen final diverifikasi, KP selesai' })
      }
    }
    result.push(kp)
  })
  return result
}
