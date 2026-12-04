/** Identitas kampus. Ganti di sini saja kalau nama/logo kampus sudah pasti. */
export const siteConfig = {
  name: 'Portal Kampus',
  institution: 'Universitas Nusantara',
  tagline: 'Satu akun untuk semua layanan kampus',
  supportEmail: 'helpdesk@kampus.ac.id',
}

/**
 * true  -> service memakai data tiruan di `src/mocks`
 * false -> service memanggil backend di VITE_API_BASE_URL (belum dibuat)
 */
export const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false'
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api'
