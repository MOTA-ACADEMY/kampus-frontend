import type { UserRole } from './auth'

/**
 * Kunci warna logo aplikasi. Dipetakan ke kelas Tailwind di
 * `src/components/portal/AppLogo.vue`, supaya backend cukup mengirim string.
 */
export type AppColor = 'emerald' | 'blue' | 'violet' | 'orange' | 'cyan' | 'amber' | 'rose' | 'slate'

export interface AppLogo {
  /** Nama ikon dari registry `src/config/app-icons.ts` (dipakai kalau `imageUrl` kosong) */
  icon: string
  color: AppColor
  /** Opsional: URL gambar logo asli dari backend */
  imageUrl?: string
}

export interface PortalApp {
  id: string
  /** Dipakai di URL: /app/:slug */
  slug: string
  name: string
  /** Kepanjangan / nama lengkap, mis. "Computer Based Test" */
  fullName?: string
  description: string
  category: string
  logo: AppLogo
  /** Peran yang boleh membuka aplikasi ini */
  roles: UserRole[]
  /** Kata kunci tambahan untuk pencarian */
  keywords: string[]
  /** URL eksternal kalau aplikasinya berdiri sendiri (opsional) */
  url?: string
  status: 'active' | 'maintenance'
}
