# Rencana Backend (catatan keputusan)

> Status: **catatan awal, belum final.** Dibuat 8 Desember 2026 dari diskusi tim.
> Repo ini tetap **frontend saja**; dokumen ini acuan untuk repo backend nanti.

## 1. Ringkasan keputusan

| Topik | Keputusan sementara |
|---|---|
| Framework | **Laravel Rust** (`laravel-rust`, framework resmi Laravel untuk Rust) |
| Bentuk | **Satu backend untuk semua aplikasi** (monolit modular) |
| Login | **Login lokal** (NIM / NIP / username + kata sandi), tanpa penyedia SSO eksternal |
| "SSO" | Didapat dari satu backend + satu sesi: login sekali di portal, semua aplikasi terbuka |
| Auth frontend ↔ backend | **Cookie sesi** (`HttpOnly`) + CSRF, frontend & API di **domain yang sama** |
| Database | PostgreSQL (+ Redis untuk sesi, cache, antrean) |

## 2. Tentang Laravel Rust

- Sumber: [blog rilis](https://laravel.com/blog/introducing-laravel-for-rust),
  [dokumentasi](https://laravel.com/rust/docs), [kerangka aplikasi](https://github.com/laravel/rust).
- **Bukan** kode PHP yang dikompilasi ke Rust: kode ditulis dalam **Rust** dengan konsep &
  konvensi Laravel (routes, model, migrasi, queue, mail, policy, CLI `laravel`).
- Dibangun di atas Axum + Tokio. Butuh **Rust 1.99+**.
- Status per Desember 2026: **beta, versi 0.2.0**. Dokumentasinya: *"Releases before 1.0 may
  include breaking changes to APIs and configuration."* (0.1 → 0.2 sudah ada perubahan yang
  memutus kompatibilitas.)
- Klaim performa 18× lebih cepat dari Laravel PHP adalah **benchmark internal** Laravel.

### Dukungan fitur yang relevan

| Kebutuhan | Dukungan |
|---|---|
| Login pakai NIM/NIP | ✅ `#[auth(username)]` pada model `User` |
| Hash sandi, "ingat saya", batasi percobaan login | ✅ bawaan |
| Lupa kata sandi (link email), verifikasi email | ✅ bawaan |
| Wewenang admin bertingkat | ✅ via **policy**; satu tipe user per aplikasi, peran disimpan di `User` |
| Otorisasi input dicek saat compile | ✅ `#[validate(authorize(...))]` |
| Format error | 422 → `{ "message", "errors": { field: [...] } }`; lainnya → `{ "message" }` |
| Paginasi | `Paginator` (format JSON sendiri) |
| Antrean, cache/lock, rate limiting | ✅ (Redis / SQS / database) |
| Alur berhari-hari (Kerja Praktek) | ✅ Workflows |
| Notifikasi real-time | ✅ Broadcasting + WebSocket (kompatibel Reverb/Echo) |
| Login via Google/Microsoft/OIDC (bila kelak dibutuhkan mitra) | ✅ Social login + driver kustom (Keycloak, Okta, dll.) |
| **Server OAuth/SSO** (setara Passport) | ❌ tidak ada |
| **Token API siap pakai** (setara Sanctum) | ❌ tidak ada; harus dibuat sendiri via `RequestGuard` |
| Cetak PDF (KRS/KHS/transkrip) | ❌ tidak bawaan; perlu library tambahan |

## 3. Arsitektur: monolit modular

```
kampus.ac.id               → frontend Vue (repo ini): portal + semua aplikasi
kampus.ac.id/api/...       → backend Laravel Rust (satu aplikasi, banyak modul)
                             /api/akademik/*, /api/keuangan/*, /api/admisi/*, ...
```

Struktur kode backend (Cargo workspace), supaya compile tetap cepat & modul bisa dipisah kelak:

```
backend/
├── app/              → binary utama: auth, portal, routing, konfigurasi
├── crates/shared/    → user, peran & wilayah admin (adminScope), util
├── crates/akademik/
├── crates/keuangan/
├── crates/admisi/
└── crates/cbt/
```

### Hal yang perlu dijaga (bukan soal bahasa)
1. **Database adalah leher botol** saat KRS dibuka / ujian CBT: index, cache Redis,
   antrean, read replica (Laravel Rust mendukung koneksi baca/tulis terpisah).
2. **Lonjakan satu modul memengaruhi modul lain** di server yang sama →
   jalankan binary yang sama di beberapa instance (load balancer); saat ujian,
   tambah instance khusus trafik CBT; pisahkan peran web / queue worker / scheduler.
3. **Satu deploy = semua aplikasi** → perlu pipeline uji yang baik sebelum rilis.
4. **Waktu compile Rust** membesar seiring kode → itulah alasan dipecah per crate.
5. Sesi disimpan di Redis/database agar semua instance berbagi login.

## 4. Kontrak API yang sudah dipakai frontend

Sumber kebenaran: komentar "Kontrak endpoint backend (rencana)" di tiap file
`src/services/**`, dan bentuk data di `src/types/**`. Ringkasannya:

```
Auth & portal
  POST /auth/login          body: LoginPayload            -> AuthSession
  GET  /auth/me                                           -> User
  POST /auth/logout                                       -> 204
  GET  /apps                                              -> PortalApp[]  (difilter sesuai peran)
  GET  /apps/:slug                                        -> PortalApp

Akademik — dashboard
  GET /akademik/dashboard/admin | /mahasiswa | /dosen

Akademik — master data (:entity = key di src/config/akademik/master-entities.ts)
  GET    /akademik/master/:entity?search=&page=&pageSize=&sort=&<filter>=
  GET    /akademik/master/:entity/all
  GET    /akademik/master/counts
  POST   /akademik/master/:entity
  PUT    /akademik/master/:entity/:id
  DELETE /akademik/master/:entity/:id

Akademik — kelas kuliah
  GET    /akademik/kelas?periodeId=&prodiId=&semester=&hari=&search=
  POST   /akademik/kelas
  PUT    /akademik/kelas/:id
  DELETE /akademik/kelas/:id

Akademik — KRS
  GET  /akademik/krs
  GET  /akademik/krs/penawaran
  PUT  /akademik/krs                         body: { kelasIds, ajukan }
  POST /akademik/krs/batal-pengajuan
  GET  /akademik/krs/wali
  GET  /akademik/krs/wali/:mahasiswaId
  POST /akademik/krs/wali/:mahasiswaId/keputusan   body: { status, catatan }

Akademik — KHS
  GET /akademik/khs
```

### Aturan bisnis yang WAJIB ditulis ulang di backend
Saat ini aturan ini baru ada di frontend/mock dan **tidak boleh hanya dipercaya dari frontend**:
- Wewenang admin bertingkat (Universitas / Fakultas / Prodi): `src/lib/admin-scope.ts`
  dan field `access` di `src/config/akademik/master-entities.ts`.
- Validasi KRS (batas SKS dari IPS, bentrok jadwal, prasyarat, kuota): `src/lib/krs-rules.ts`.
- Bentrok ruang/dosen & kapasitas ruang pada kelas kuliah: `src/services/akademik/kelas.service.ts`.
- Penolakan hapus data yang masih dirujuk: `src/services/akademik/master.service.ts`.

## 5. Penyesuaian frontend saat backend siap

- `src/services/http.ts`: kirim cookie (`credentials: 'include'`) dan header `X-XSRF-TOKEN`
  dari cookie `XSRF-TOKEN`; hapus penyimpanan token di `localStorage`.
- `src/services/auth.service.ts`: sesuaikan ke rute login Laravel Rust
  (login dengan field `username`, logout, ambil user aktif).
- Baca error validasi dari field `errors` (mis. untuk menampilkan masalah KRS).
- Paginasi: backend mengembalikan `{ items, total }` sesuai kontrak sekarang,
  atau service frontend memetakan format `Paginator`.
- Set `VITE_USE_MOCK=false` dan `VITE_API_BASE_URL=/api`.

## 6. Masih terbuka

- Tunggu / pantau Laravel Rust menuju versi stabil sebelum dipakai produksi klien;
  sementara itu bisa **pilot satu modul** (mis. KRS).
- Library PDF untuk KRS/KHS/transkrip.
- Bila kelak ada mitra yang mewajibkan login lewat sistem mereka: tambahkan login OIDC
  (Google/Microsoft/Keycloak) tanpa menghapus login lokal.
- Integrasi pelaporan PDDikti (Neo Feeder).
