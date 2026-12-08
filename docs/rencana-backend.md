# Rencana Backend

Catatan lengkap backend **dipindah ke repo backend**:
[`MOTA-ACADEMY/kampus_backend_rust`](https://github.com/MOTA-ACADEMY/kampus_backend_rust)

| Dokumen di repo backend | Isi |
|---|---|
| `docs/rencana-backend.md` | Keputusan arsitektur (Laravel Rust, monolit modular, login lokal), aturan bisnis wajib |
| `docs/kontrak-api.md` | **Kontrak endpoint** yang dipakai frontend ini |
| `docs/rancangan-data.md` | Draf tabel database |

## Ringkasan yang perlu diketahui di repo frontend

- Backend: **Laravel Rust**, satu backend untuk semua aplikasi, API di `/api`.
- Login: **lokal** (NIM / NIP / username + sandi) dengan **cookie sesi** + CSRF,
  frontend & API di **domain yang sama**.
- Kontrak endpoint di komentar `src/services/**` harus **sinkron** dengan
  `docs/kontrak-api.md` di repo backend. Ubah keduanya bersamaan.

## Penyesuaian frontend saat backend siap

- `src/services/http.ts`: kirim cookie (`credentials: 'include'`) dan header `X-XSRF-TOKEN`
  dari cookie `XSRF-TOKEN`; hapus penyimpanan token di `localStorage`.
- `src/services/auth.service.ts`: sesuaikan ke rute login backend
  (login dengan field `username`, logout, ambil user aktif).
- Baca error validasi 422 dari field `errors` (format `{ message, errors }`),
  mis. untuk menampilkan masalah KRS.
- Daftar berhalaman memakai `{ items, total }` sesuai kontrak.
- Set `VITE_USE_MOCK=false` dan `VITE_API_BASE_URL=/api`.
