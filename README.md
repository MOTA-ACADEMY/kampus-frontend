# Kampus Frontend

Desain frontend aplikasi kampus berbasis SSO: **login → portal aplikasi → isi aplikasi**.
Dibangun dengan Vue 3, Vite, TypeScript, shadcn-vue, dan Tailwind CSS v4.
Backend belum ada; semua data memakai data tiruan (mock).

## Menjalankan

```bash
npm install
```

```bash
npm run dev
```

Buka http://localhost:5173. Akun demo (kata sandi `password`):

| Peran     | Username             | Aplikasi yang terlihat                     |
|-----------|----------------------|--------------------------------------------|
| Admin Universitas | `admin`        | Semua                                      |
| Admin Fakultas (FTI) | `admin.fti` | Semua (data Akademik hanya FTI)            |
| Admin Prodi (TI)  | `admin.ti`     | Semua (data Akademik hanya Teknik Informatika) |
| Mahasiswa | `2023010045`         | Akademik, E-Learning, CBT, Keuangan        |
| Mahasiswa akhir (siap yudisium) | `2022010003` | Akademik, E-Learning, CBT, Keuangan |
| Dosen     | `198705122015041001` | Akademik, E-Learning, CBT, Dosen           |
| Dosen 2 (pembimbing kedua tugas akhir) | `0403037121` | Akademik, E-Learning, CBT, Dosen |

## Struktur

```
src/
  config/       identitas kampus, saklar mock, registry ikon logo aplikasi
  types/        tipe data (User, PortalApp, ...)
  mocks/        data tiruan (akun demo, daftar aplikasi)
  services/     lapisan data: mock sekarang, http() ke backend nanti
  stores/       Pinia: auth (sesi login), apps (daftar aplikasi)
  composables/  logika UI yang dipakai ulang (pencarian aplikasi)
  config/akademik/  menu, ikon, dan definisi 33 master data aplikasi Akademik
  router/       rute + guard login
  layouts/      kerangka halaman portal (header, footer)
  views/        LoginView, PortalView, AppPlaceholderView
  views/akademik/  dashboard, master data, halaman "segera hadir"
  components/
    ui/         komponen shadcn-vue
    brand/      logo kampus
    portal/     kartu aplikasi, logo aplikasi, menu user
    akademik/   sidebar, chart dashboard, tabel & form master data
```

## Aplikasi Akademik

Buka kartu **Akademik** di portal (`/app/akademik`). Isinya menyesuaikan peran:

- **Admin**: dashboard statistik + 33 master data (institusi, periode, kurikulum,
  dosen, mahasiswa, sarana, penilaian, kerja praktek, tugas akhir) lengkap dengan tambah/ubah/hapus.
- **Mahasiswa**: dashboard IPK, SKS, KRS, jadwal hari ini, dan agenda akademik.
- **Dosen**: ringkasan mahasiswa wali dan agenda.

Sudah bisa dicoba:

- **Kelas Kuliah & Jadwal** (admin): tabel + jadwal mingguan, tambah/ubah kelas dengan
  pengecekan bentrok ruang & dosen serta kapasitas ruang.
- **KRS** (mahasiswa): pilih kelas, cek batas SKS / bentrok jadwal / prasyarat / kuota
  secara langsung, simpan draf, ajukan ke dosen wali, batalkan pengajuan, cetak.
- **Persetujuan KRS** (dosen wali): setujui atau kembalikan dengan catatan.
- **Jadwal Kuliah** dan **KHS & Transkrip** (mahasiswa), termasuk cetak.
- **Profil & Riwayat Status** (mahasiswa): data akademik & pribadi, ubah kontak sendiri,
  kemajuan studi, dan riwayat status per semester.
- **Mata Kuliah Prodi**, **Teman Angkatan** (hanya nama/NIM/kelas/status demi privasi),
  **Dosen Prodi** (beserta kelas yang diampu), dan **Kalender Akademik**.

- **Kerja Praktek**: mahasiswa (pengajuan dengan cek persyaratan otomatis + unggah dokumen,
  logbook bimbingan, daftar seminar, dokumen final), dosen pembimbing (setujui/revisi logbook,
  setujui seminar), admin (setujui pengajuan & tetapkan pembimbing, jadwalkan seminar dengan
  cek bentrok ruang/penguji, input nilai, verifikasi dokumen final).
- **Tugas Akhir** (skripsi / tesis / disertasi, mengikuti jenjang prodi): mahasiswa mengajukan
  judul, latar belakang, deskripsi, dan pembimbing; admin/TU menyetujui; bimbingan; ujian
  proposal → seminar hasil → ujian akhir (tiap ujian disetujui semua pembimbing, dijadwalkan
  dengan cek bentrok, tidak lulus = mengulang); lalu dokumen final. Jumlah minimal pembimbing,
  penguji, bimbingan, dan nilai lulus diatur di Master Data → **Pengaturan Tugas Akhir**
  (hanya Admin Universitas).

- **Input Nilai** (dosen pengampu): isi nilai per komponen dengan nilai akhir & huruf terhitung
  langsung, atur bobot per kelas, simpan draf, lalu terbitkan. Nilai terbit langsung tampil di KHS,
  transkrip, dan IPK mahasiswa. MK Kerja Praktek dan Tugas Akhir terisi otomatis dari modulnya.

- **Status Mahasiswa**: mahasiswa mengajukan cuti, aktif kembali, atau pengunduran diri → dosen wali →
  admin (dengan nomor SK). Admin juga bisa menetapkan status langsung. Selama tidak aktif, KRS, KP, dan
  TA terkunci; perubahannya tercatat di riwayat. Dosen memantau lewat menu **Mahasiswa Wali**.
- **Layanan Surat**: mahasiswa meminta surat → admin menerbitkan (nomor otomatis) → mahasiswa mencetak.
  Jenis dan isi surat diatur di master **Jenis Surat**.
- **Yudisium & Kelulusan**: syarat lulus dicek otomatis (SKS, IPK, MK wajib, tugas akhir, masa studi) →
  mahasiswa mendaftar → admin memeriksa berkas → Admin Fakultas/Universitas menetapkan kelulusan dengan SK
  → status menjadi Lulus, nomor ijazah dicatat, daftar lulusan per SK bisa dicetak. Batas SKS/IPK diatur di
  master **Jenjang**, aturan predikat di **Predikat Kelulusan**, dokumen di **Dokumen Yudisium**.
- **Monitoring KRS & Nilai** (admin): status KRS tiap mahasiswa dan kemajuan nilai tiap kelas, dengan rekap per
  dosen dan per prodi, kontak dosen, dan unduhan CSV. Hanya untuk melihat; nilai per mahasiswa tidak ditampilkan.

Menu lain (Manajemen RPS) tampil dengan label *Segera*.

Admin punya tiga tingkat: **Universitas** (semua data), **Fakultas** (prodi di
fakultasnya), dan **Prodi** (prodinya saja). Data referensi kampus (jenjang, periode,
skala nilai, ruang, dll.) hanya bisa diubah Admin Universitas; admin lain melihatnya
dengan label *Hanya lihat*.

## Data demo untuk presentasi

Perubahan data selama demo tersimpan di browser, jadi tidak hilang saat refresh.
Sebelum presentasi, buka menu user (pojok kanan atas) → **Reset data demo** untuk
mengembalikan semua data ke kondisi awal.

Skenario demo KRS:
1. Masuk sebagai **Mahasiswa** → Akademik → **KRS**. Aktifkan *Buka masa KRS (mode demo)*.
2. Pilih kelas, perhatikan peringatan batas SKS / bentrok, lalu **Ajukan ke dosen wali**.
3. Keluar, masuk sebagai **Dosen** → **Persetujuan KRS** → buka Rizky Pratama → **Setujui**.
4. Masuk lagi sebagai Mahasiswa: KRS disetujui, **Jadwal Kuliah** dan dashboard terisi.

Skenario demo Kerja Praktek (setelah KRS memuat MK Kerja Praktek, minimal sudah diajukan):
1. **Mahasiswa** → **Kerja Praktek**: persyaratan akademik tercentang otomatis, unggah dokumen,
   pilih instansi, isi topik & pembimbing lapangan → **Ajukan**.
2. **Admin Prodi** → **Kerja Praktek** → tab *Perlu tindakan* → setujui & tetapkan pembimbing.
   Di sana juga ada contoh KP lain untuk mencoba menjadwalkan seminar (coba ruang/jam yang
   bentrok dengan kuliah), input nilai, dan verifikasi dokumen final.
3. **Mahasiswa** mencatat bimbingan → **Dosen** → **Bimbingan KP** → setujui / minta revisi.

Skenario demo Tugas Akhir:
1. **Mahasiswa** → **Tugas Akhir**: isi judul, latar belakang, deskripsi, pilih pembimbing
   *Dr. Siti Rahmawati* dan *Agus Setiawan* (keduanya punya akun demo) → **Ajukan judul**.
2. **Admin Prodi** → **Tugas Akhir** → *Perlu tindakan* → setujui judul & pembimbing.
3. **Mahasiswa** mencatat 3 bimbingan → **Dosen** / **Dosen 2** → **Bimbingan Tugas Akhir** → setujui.
4. **Mahasiswa** daftar ujian proposal → kedua dosen setujui → **Admin Prodi** jadwalkan & input hasil.
   Ulangi untuk seminar hasil dan ujian skripsi, lalu unggah dokumen final.

Untuk presentasi singkat, masuk sebagai **Admin Fakultas**: sudah ada contoh di setiap tahap.

Skenario demo Input Nilai:
1. Jalankan skenario KRS dengan memilih **Pemrosesan Bahasa Alami** (diampu Dr. Siti Rahmawati).
2. **Dosen** → **Input Nilai** → aktifkan *Buka masa input nilai* → buka kelas itu → isi nilai → **Terbitkan**.
3. **Mahasiswa** → **KHS & Transkrip**: nilainya tampil dan IPK ikut berubah.
   Kelas *Keamanan Informasi* sudah terisi lengkap bila hanya ingin mencoba menerbitkan.

Skenario demo Surat & Status:
1. **Mahasiswa** → **Surat & Permohonan** → ajukan *Surat Pengantar Penelitian*.
2. **Admin Prodi** → **Layanan Surat** → buka permohonannya → **Terbitkan surat**. Mahasiswa bisa mencetaknya.
3. **Mahasiswa** → aktifkan *Buka masa pengajuan cuti* → ajukan cuti → **Dosen** → **Mahasiswa Wali** → setujui.
4. **Admin Prodi** → **Status Mahasiswa** → isi nomor SK → setujui. KRS mahasiswa terkunci dan statusnya menjadi Cuti.
   Pengunduran diri hanya bisa diputuskan **Admin Universitas** (contoh: Syifa Nugraha).

Skenario demo Yudisium:
1. **Mahasiswa Akhir** → **Yudisium**: semua syarat sudah terpenuhi → unggah dokumen → **Kirim pendaftaran**.
2. **Admin Prodi** → **Yudisium & Kelulusan** → buka pendaftarannya → **Berkas lengkap** (atau kembalikan).
3. **Admin Fakultas** → tab *Siap ditetapkan* → centang peserta → **Tetapkan kelulusan** dengan nomor SK.
4. Tab *Lulusan*: isi nomor ijazah, cetak **Daftar lulusan**. Mahasiswa melihat predikatnya dan bisa meminta
   Surat Keterangan Lulus.

Skenario demo Monitoring:
1. **Admin Universitas** → **Monitoring KRS & Nilai** → *Per dosen wali* → klik dosennya untuk melihat mahasiswanya.
2. Tab **Nilai kelas** → *Per dosen* → buka satu kelas untuk melihat komponen yang belum terisi dan kontak dosennya.

Hanya kurikulum Teknik Informatika yang lengkap 144 SKS; kurikulum prodi lain masih contoh sebagian.

## Variabel lingkungan

Lihat `.env.example`.
