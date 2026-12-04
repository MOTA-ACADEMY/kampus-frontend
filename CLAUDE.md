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
- Chart dashboard memakai token `--viz-*` di `src/style.css`; warna kategori mengikuti
  entitas (mis. status mahasiswa), bukan urutan.

## Bahasa
- Teks UI memakai Bahasa Indonesia formal ("Anda").
