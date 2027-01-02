# Kampus Frontend — aturan proyek

## Ruang lingkup
- Repo ini **hanya desain frontend** aplikasi kampus berbasis **SSO**: halaman login,
  portal daftar aplikasi, lalu isi tiap aplikasi (Admisi, Akademik, E-Learning, CBT,
  Dosen, Keuangan, dst.).
- Fokus: **tampilan UI dan jalur data** saja. Backend dibuat belakangan.
  Semua data berasal dari `src/mocks/*` lewat lapisan `src/services/*`.

## Stack
- Vue 3 + Vite + TypeScript, **shadcn-vue** (komponen di `src/components/ui`,
  tambah dengan `npx shadcn-vue@latest add <nama>`), Tailwind CSS v4,
  Pinia, Vue Router, ikon `@lucide/vue`.
- Jangan ubah isi `src/components/ui/*` kecuali memang perlu; kustomisasi lewat props/`class`.

## Testing
- **Jangan** pakai framework/plugin testing bawaan (Vitest, Jest, Cypress, @playwright/test, dll.).
- Uji dengan **menjalankan web-nya langsung** (`npm run dev`), buka di browser,
  lalu lihat hasil tampilannya (screenshot) untuk tiap alur: login, portal, pencarian, dsb.
  Script bantu untuk menyetir browser tidak di-commit ke repo.
- Sebelum commit: `npm run build` harus lolos (type-check + build).

## Jalur data
```
View (.vue) -> Store (Pinia, src/stores) -> Service (src/services) -> mock (src/mocks)
                                                                   \-> http() ke backend (nanti)
```
- Saklar mock: `VITE_USE_MOCK` (default `true`). Base URL backend: `VITE_API_BASE_URL`.
- Tipe data bersama ada di `src/types`. Kontrak endpoint yang direncanakan
  ditulis sebagai komentar di tiap file service.
- Logo aplikasi dikirim sebagai string ikon + warna (`src/config/app-icons.ts`,
  `AppLogo.vue`), atau `imageUrl` bila sudah ada logo gambar.

## Aplikasi Akademik (`/app/akademik`)
- Nama aplikasinya **Akademik** (jangan pakai nama "SIMAK").
- Menu per peran ada di `src/config/akademik/navigation.ts`. Menu tanpa `to` otomatis
  mengarah ke halaman "Segera hadir"; saat fiturnya dibangun, isi `to` + tambah route di
  `src/router/akademik.ts`.
- **Master data** dibangun dari konfigurasi `src/config/akademik/master-entities.ts`
  (tabel, form, filter, pencarian, validasi otomatis). Menambah master data baru =
  tambah entri di sana + data awalnya di `src/mocks/akademik/master.ts`.
- **Admin bertingkat**: Admin Universitas (semua), Admin Fakultas (satu fakultas),
  Admin Prodi (satu prodi), lewat `user.adminScope`. Wewenang per master data diatur di
  field `access` pada `master-entities.ts`; aturannya di `src/lib/admin-scope.ts`
  (dipakai service tiruan untuk menolak 403 dan UI untuk menyembunyikan tombol).
- **Perkuliahan** (kelas kuliah, KRS, KHS): data tiruan di `src/mocks/akademik/perkuliahan.ts`
  (dibangkitkan dari master data), "database" mock di `src/services/akademik/perkuliahan.mock.ts`.
  Aturan validasi KRS (batas SKS, bentrok, prasyarat, kuota) di `src/lib/krs-rules.ts`,
  dipakai UI dan service.
- Chart dashboard memakai token `--viz-*` di `src/style.css`; warna kategori mengikuti
  entitas (mis. status mahasiswa), bukan urutan.

## Data demo
- Data tiruan dipakai untuk presentasi ke klien. Perubahan disimpan di localStorage
  (`src/mocks/demo-store.ts`), dan bisa dikembalikan lewat menu user → "Reset data demo".
- **Naikkan `DEMO_VERSION`** di `demo-store.ts` setiap kali data awal di `src/mocks` diubah.
- Alur presentasi KRS: login mahasiswa `2023010045` (KRS awalnya belum diisi) → KRS →
  aktifkan "Buka masa KRS (mode demo)" → pilih kelas → ajukan → login dosen wali
  `198705122015041001` → Persetujuan KRS → setujui → jadwal & dashboard mahasiswa terisi.
- Kerja Praktek: data contoh di `src/mocks/akademik/kp.ts` (10 mahasiswa di berbagai tahap,
  pembimbing kebanyakan dosen demo). Persyaratan dicek dari master "Persyaratan KP" di
  `kp.service.ts` (`cekPersyaratan`); syarat "KRS memuat Kerja Praktek" butuh KRS demo diisi dulu.
- Tugas Akhir: aturan di `ta.service.ts`, data contoh di `src/mocks/akademik/ta.ts`. Batas minimal
  (pembimbing, penguji, bimbingan, nilai lulus) dari master singleton `pengaturan-ta`. TU = peran admin.
  Semua pembimbing harus menyetujui tiap ujian, karena itu ada dua akun dosen demo.
- Nilai: aturan hitung di `src/lib/nilai.ts` (dipakai UI & service), "database" di `nilai.mock.ts`.
  `ringkasan`, `khsLengkap`, dan `nilaiTerbaikLengkap` di sana sudah termasuk nilai terbit semester berjalan;
  `khsMahasiswa`/`nilaiTerbaik` di `perkuliahan.mock.ts` hanya semester lalu (dasar prasyarat & batas SKS KRS).
- Jadwal seminar KP dan ujian TA dicek bentroknya bersama di `jadwal-ujian.mock.ts`.
- Status & surat: aturan di `layanan.service.ts`, jenis perubahan status di `src/config/akademik/layanan.ts`, isi surat
  dari master `jenis-surat`. Status mahasiswa hanya berubah lewat service ini (`statusId` di master ditandai `createOnly`).
  Kegiatan mahasiswa yang butuh status aktif wajib memanggil `pastikanAktif()` (`perkuliahan.mock.ts`).
- Yudisium: aturan (`syaratLulus`, `hasilStudi`, predikat) di `yudisium.mock.ts`, alur di `yudisium.service.ts`. Batas
  SKS/IPK dari master `jenjang`, predikat dari `predikat-kelulusan`, dokumen dari `persyaratan-yudisium`. Hasil lulusan
  dibekukan: baca lewat `kelulusanMhs()`, jangan dihitung ulang. Status Lulus hanya lewat sini. `LULUSAN_AWAL` dan
  `CALON_LULUS` ada di `src/mocks/akademik/perkuliahan.ts`. Hanya kurikulum TI yang lengkap 144 SKS.
- Data awal KRS, KP, dan nilai bergantung pada status mahasiswa, jadi `terapkanStatus` menyimpan ketiganya.
- Monitoring: `monitoring.service.ts` hanya membaca data KRS & nilai (pakai helper `krs.service`/`nilai.service`), komponen
  di `src/components/akademik/monitoring/`. Status kelas (`statusKelasNilai`) ada di `src/lib/nilai.ts`, dipakai juga Input Nilai.
- Saat mencetak, semua elemen `<header>` disembunyikan (`style.css`); jangan pakai `<header>` di dokumen yang dicetak.
- Waktu/tanggal "sekarang" pakai `tanggalLokal()` / `waktuLokal()` (`src/lib/format.ts`), bukan `toISOString()`.
- Akun demo (sandi `password`): `admin`, `admin.fti`, `admin.ti`, `2023010045`, `2022010003` (siap yudisium),
  `198705122015041001`, `0403037121` (dosen kedua).

## Rencana backend
- Backend di repo terpisah **`MOTA-ACADEMY/kampus_backend_rust`** (catatan di folder `docs/` repo itu):
  **Laravel Rust**, satu backend untuk semua aplikasi (monolit modular), **login lokal**
  (NIM/NIP + sandi), cookie sesi + CSRF di domain yang sama.
- Kontrak endpoint di komentar `src/services/**` harus sinkron dengan `docs/kontrak-api.md`
  di repo backend; ubah keduanya bersamaan. Ringkasan penyesuaian frontend: `docs/rencana-backend.md`.

## Bahasa
- Teks UI memakai Bahasa Indonesia formal ("Anda").
