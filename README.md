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
| Dosen     | `198705122015041001` | Akademik, E-Learning, CBT, Dosen           |

## Struktur

```
src/
  config/       identitas kampus, saklar mock, registry ikon logo aplikasi
  types/        tipe data (User, PortalApp, ...)
  mocks/        data tiruan (akun demo, daftar aplikasi)
  services/     lapisan data: mock sekarang, http() ke backend nanti
  stores/       Pinia: auth (sesi login), apps (daftar aplikasi)
  composables/  logika UI yang dipakai ulang (pencarian aplikasi)
  config/akademik/  menu, ikon, dan definisi 32 master data aplikasi Akademik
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

- **Admin**: dashboard statistik + 32 master data (institusi, periode, kurikulum,
  dosen, mahasiswa, sarana, penilaian, kerja praktek) lengkap dengan tambah/ubah/hapus.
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

Menu lain (RPS, Status Mahasiswa, Monitoring, Input Nilai, dst.) tampil dengan label *Segera*.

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

## Variabel lingkungan

Lihat `.env.example`.
