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
| Admin     | `admin`              | Semua                                      |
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
  router/       rute + guard login
  layouts/      kerangka halaman portal (header, footer)
  views/        LoginView, PortalView, AppPlaceholderView
  components/
    ui/         komponen shadcn-vue
    brand/      logo kampus
    portal/     kartu aplikasi, logo aplikasi, menu user
```

## Variabel lingkungan

Lihat `.env.example`.
