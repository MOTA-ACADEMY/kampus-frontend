import type { BerkasKp } from '@/types/kp'
import type { MasterRecord } from '@/types/master'
import type { TaLogbook, TaTahap, TaUjian, TaUjianJenis, TugasAkhir } from '@/types/ta'
import { UJIAN_TA } from '@/types/ta'
import { addDays } from './kp'

/*
 * Data tiruan Tugas Akhir: mahasiswa di tahap yang berbeda-beda supaya halaman
 * admin & dosen langsung berisi. Dipilih mahasiswa yang KP-nya sudah selesai / tidak ada di data KP. Akun demo mahasiswa sengaja BELUM mengajukan judul.
 */

type Target = 'diajukan' | 'bimbingan' | 'menunggu-pembimbing' | 'menunggu-jadwal' | 'dijadwalkan' | 'dokumen' | 'selesai'

interface Contoh {
  nim: string
  /** Ujian yang sedang disiapkan (abaikan untuk diajukan/dokumen/selesai) */
  ujian?: TaUjianJenis
  target: Target
  pembimbing: string[]
  penguji?: string[]
  judul: string
  latar: string
  deskripsi: string
}

const contoh: Contoh[] = [
  {
    nim: '2023010007',
    target: 'diajukan',
    pembimbing: ['dsn-04', 'dsn-05'],
    judul: 'Deteksi Penyakit Daun Padi Menggunakan Convolutional Neural Network',
    latar: 'Penyuluh pertanian masih mengenali penyakit daun padi secara manual sehingga penanganan sering terlambat.',
    deskripsi: 'Membangun model klasifikasi citra daun padi dan aplikasi mobile sederhana untuk pengujian di lapangan.',
  },
  {
    nim: '2023010008',
    ujian: 'proposal',
    target: 'bimbingan',
    pembimbing: ['dsn-04', 'dsn-02'],
    judul: 'Sistem Rekomendasi Mata Kuliah Pilihan Berbasis Collaborative Filtering',
    latar: 'Mahasiswa sering memilih mata kuliah pilihan tanpa mengetahui kesesuaiannya dengan minat dan hasil studi.',
    deskripsi: 'Merancang sistem rekomendasi dari riwayat nilai dan pilihan mahasiswa angkatan sebelumnya.',
  },
  {
    nim: '2022020003',
    ujian: 'proposal',
    target: 'menunggu-pembimbing',
    pembimbing: ['dsn-05', 'dsn-04'],
    judul: 'Penerapan Zero Trust Architecture pada Jaringan Kampus',
    latar: 'Akses jaringan internal kampus masih mengandalkan perimeter sehingga perangkat yang terinfeksi mudah menyebar.',
    deskripsi: 'Merancang dan menguji kebijakan akses berbasis identitas pada lingkungan simulasi.',
  },
  {
    nim: '2023010009',
    ujian: 'hasil',
    target: 'menunggu-jadwal',
    pembimbing: ['dsn-04', 'dsn-03'],
    judul: 'Analisis Sentimen Ulasan Layanan Publik dengan IndoBERT',
    latar: 'Ulasan masyarakat terhadap layanan publik berjumlah besar dan belum dimanfaatkan sebagai bahan evaluasi.',
    deskripsi: 'Melakukan fine-tuning IndoBERT dan membandingkannya dengan metode klasifikasi klasik.',
  },
  {
    nim: '2022010007',
    ujian: 'akhir',
    target: 'dijadwalkan',
    pembimbing: ['dsn-03', 'dsn-05'],
    penguji: ['dsn-01', 'dsn-06'],
    judul: 'Optimasi Penjadwalan Kuliah Menggunakan Algoritma Genetika',
    latar: 'Penyusunan jadwal kuliah secara manual memakan waktu dan masih menghasilkan bentrok ruang maupun dosen.',
    deskripsi: 'Mengembangkan modul penjadwalan otomatis dan membandingkan hasilnya dengan jadwal manual.',
  },
  {
    nim: '2022020001',
    target: 'dokumen',
    pembimbing: ['dsn-04', 'dsn-06'],
    penguji: ['dsn-02', 'dsn-03'],
    judul: 'Rancang Bangun Aplikasi Presensi dengan Pengenalan Wajah',
    latar: 'Presensi manual mudah dititipkan dan menyulitkan rekapitulasi kehadiran.',
    deskripsi: 'Membangun aplikasi presensi dengan pengenalan wajah dan mengukur akurasinya pada berbagai kondisi cahaya.',
  },
  {
    nim: '2022020002',
    target: 'selesai',
    pembimbing: ['dsn-07', 'dsn-08'],
    penguji: ['dsn-02', 'dsn-05'],
    judul: 'Evaluasi Penerapan ERP pada UMKM dengan Model DeLone & McLean',
    latar: 'Banyak UMKM berhenti memakai ERP setelah beberapa bulan tanpa evaluasi penyebabnya.',
    deskripsi: 'Mengukur keberhasilan sistem dari sisi kualitas, penggunaan, dan manfaat pada lima UMKM.',
  },
  {
    nim: '2022040001',
    target: 'diajukan',
    pembimbing: ['dsn-12', 'dsn-13'],
    judul: 'Pengaruh Pemasaran Media Sosial terhadap Keputusan Pembelian Generasi Z',
    latar: 'Pelaku usaha lokal mengalihkan anggaran promosi ke media sosial tanpa mengetahui dampaknya.',
    deskripsi: 'Survei kuantitatif terhadap mahasiswa dan analisis regresi berganda.',
  },
  {
    nim: '2022010003',
    target: 'selesai',
    pembimbing: ['dsn-04', 'dsn-03'],
    penguji: ['dsn-01', 'dsn-02'],
    judul: 'Evaluasi Kebergunaan Aplikasi Layanan Publik dengan System Usability Scale',
    latar: 'Banyak aplikasi layanan publik diunduh tetapi jarang dipakai kembali karena sulit digunakan.',
    deskripsi: 'Mengukur kebergunaan tiga aplikasi pemerintah daerah dan menyusun rekomendasi perbaikan antarmuka.',
  },
  {
    nim: '2022010005',
    target: 'selesai',
    pembimbing: ['dsn-02', 'dsn-05'],
    penguji: ['dsn-01', 'dsn-03'],
    judul: 'Implementasi Progressive Web App untuk Sistem Pemesanan Lapangan Olahraga',
    latar: 'Pemesanan lapangan masih dilakukan lewat pesan singkat sehingga jadwal sering tumpang tindih.',
    deskripsi: 'Membangun aplikasi pemesanan yang tetap berfungsi pada jaringan lambat dan menguji penerimaannya.',
  },
  {
    nim: '2022010006',
    target: 'selesai',
    pembimbing: ['dsn-05', 'dsn-02'],
    penguji: ['dsn-03', 'dsn-06'],
    judul: 'Prediksi Keterlambatan Kelulusan Mahasiswa Menggunakan Gradient Boosting',
    latar: 'Program studi baru mengetahui mahasiswa berisiko terlambat lulus setelah masa studinya hampir habis.',
    deskripsi: 'Membangun model prediksi dari riwayat nilai dan membandingkan beberapa algoritma klasifikasi.',
  },
]

const topik: Record<TaUjianJenis, [string, string][]> = {
  proposal: [
    ['Perumusan masalah dan tujuan', 'Mempersempit ruang lingkup dan menyusun rumusan masalah.'],
    ['Tinjauan pustaka', 'Membahas penelitian terdahulu dan celah penelitian.'],
    ['Metodologi penelitian', 'Menetapkan data, metode, dan rencana pengujian.'],
  ],
  hasil: [
    ['Pengumpulan dan persiapan data', 'Memeriksa kelengkapan data dan proses pembersihannya.'],
    ['Implementasi dan pengujian awal', 'Membahas hasil pengujian pertama dan perbaikan yang diperlukan.'],
    ['Analisis hasil', 'Menyusun pembahasan hasil dan perbandingan dengan penelitian terdahulu.'],
  ],
  akhir: [
    ['Perbaikan hasil seminar', 'Menindaklanjuti masukan penguji seminar hasil.'],
    ['Kesimpulan dan saran', 'Menyelaraskan kesimpulan dengan tujuan penelitian.'],
    ['Pemeriksaan naskah akhir', 'Memeriksa tata tulis, sitasi, dan lampiran.'],
  ],
}

const berkas = (nama: string, waktu: string): BerkasKp => ({ nama, ukuran: 1_600_000, diunggah: waktu })

export function seedTa(periode: MasterRecord): TugasAkhir[] {
  return contoh.map((c, idx) => {
    const awal = addDays('2026-08-24', idx % 5) // Senin–Jumat; semua selang kelipatan 7 hari
    const tahap: TaTahap = c.target === 'diajukan' ? 'pengajuan' : c.target === 'dokumen' ? 'dokumen-final' : c.target === 'selesai' ? 'selesai' : c.ujian!
    const ta: TugasAkhir = {
      id: `ta-${c.nim}`,
      mahasiswaId: `mhs-${c.nim}`,
      periodeId: periode.id,
      tahap,
      pengajuan: {
        status: c.target === 'diajukan' ? 'diajukan' : 'disetujui',
        judul: c.judul,
        latarBelakang: c.latar,
        deskripsi: c.deskripsi,
        pembimbingIds: [...c.pembimbing],
      },
      pembimbingIds: c.target === 'diajukan' ? [] : [...c.pembimbing],
      logbook: [],
      ujian: { proposal: { status: 'belum', persetujuan: [] }, hasil: { status: 'belum', persetujuan: [] }, akhir: { status: 'belum', persetujuan: [] } },
      dokumenFinal: { status: 'belum', berkas: {} },
      riwayat: [{ waktu: `${awal}T09:00:00`, oleh: 'Mahasiswa', aksi: 'Mengajukan judul tugas akhir' }],
    }
    if (c.target === 'diajukan')
      return ta
    ta.riwayat.push({ waktu: `${addDays(awal, 7)}T10:00:00`, oleh: 'Admin Prodi', aksi: 'Judul disetujui, pembimbing ditetapkan' })

    // Setiap ujian: 3 bimbingan mingguan, lalu ujian di minggu ke-4 (selang 35 hari)
    const terakhir = c.ujian ? UJIAN_TA.indexOf(c.ujian) : UJIAN_TA.length
    UJIAN_TA.forEach((jenis, i) => {
      if (i > terakhir)
        return
      const mulai = addDays(awal, 14 + i * 35)
      const sedang = i === terakhir
      ta.logbook.push(...topik[jenis].map(([t, u], n): TaLogbook => ({
        id: `log-${jenis}-${n + 1}`,
        tanggal: addDays(mulai, n * 7),
        topik: t,
        uraian: u,
        ujian: jenis,
        pembimbingId: c.pembimbing[n % c.pembimbing.length]!,
        status: sedang && c.target === 'bimbingan' && n === 2 ? 'menunggu' : 'disetujui',
      })))
      if (sedang && c.target === 'bimbingan')
        return

      const u: TaUjian = {
        status: 'lulus',
        naskah: berkas(`naskah_${jenis}_${c.nim}.pdf`, `${addDays(mulai, 21)}T09:00:00`),
        persetujuan: c.pembimbing.map(dosenId => ({ dosenId, status: 'disetujui' })),
      }
      ta.ujian[jenis] = u
      ta.riwayat.push({ waktu: `${addDays(mulai, 21)}T09:00:00`, oleh: 'Mahasiswa', aksi: `Mendaftar ${jenis === 'proposal' ? 'ujian proposal' : jenis === 'hasil' ? 'seminar hasil' : 'ujian akhir'}` })
      if (sedang) {
        u.status = c.target as TaUjian['status']
        if (c.target === 'menunggu-pembimbing')
          u.persetujuan[1]!.status = 'menunggu'
        if (c.target === 'dijadwalkan')
          u.jadwal = { tanggal: '2027-01-12', mulai: '15:30', selesai: '17:00', ruangId: 'rg-b-401', pengujiIds: c.penguji ?? [] }
        return
      }
      const nilai = 78 + ((idx + i) % 4) * 3
      Object.assign(u, {
        hasil: 'lulus-revisi',
        nilai,
        catatan: 'Lengkapi pembahasan sesuai masukan penguji.',
        jadwal: { tanggal: addDays(mulai, 28), mulai: '09:00', selesai: '10:30', ruangId: 'rg-b-401', pengujiIds: c.penguji ?? ['dsn-01', 'dsn-06'] },
      } satisfies Partial<TaUjian>)
    })

    if (c.target === 'dokumen' || c.target === 'selesai') {
      const waktu = '2026-12-21T10:00:00'
      ta.dokumenFinal = {
        status: c.target === 'selesai' ? 'diverifikasi' : 'diajukan',
        berkas: {
          proposal: berkas(`proposal_final_${c.nim}.pdf`, waktu),
          hasil: berkas(`seminar_hasil_final_${c.nim}.pdf`, waktu),
          akhir: berkas(`skripsi_final_${c.nim}.pdf`, waktu),
        },
      }
      ta.riwayat.push({ waktu, oleh: 'Mahasiswa', aksi: 'Mengajukan dokumen final' })
    }
    if (c.target === 'selesai') {
      ta.nilaiAkhir = { angka: ta.ujian.akhir.nilai!, huruf: ta.ujian.akhir.nilai! >= 85 ? 'A' : ta.ujian.akhir.nilai! >= 80 ? 'A-' : 'B+' }
      ta.riwayat.push({ waktu: '2026-12-22T14:00:00', oleh: 'Admin Prodi', aksi: 'Dokumen final diverifikasi, tugas akhir selesai' })
    }
    return ta
  })
}
