/** Peran pengguna di SSO. Satu pengguna bisa punya lebih dari satu peran. */
export type UserRole = 'admin' | 'mahasiswa' | 'dosen' | 'camaba'

/** Tingkat wewenang admin. Universitas > Fakultas > Prodi. */
export type AdminLevel = 'universitas' | 'fakultas' | 'prodi'

/** Wilayah kerja admin: seluruh kampus, satu fakultas, atau satu prodi. */
export interface AdminScope {
  level: AdminLevel
  /** Wajib untuk level fakultas */
  fakultasId?: string
  /** Wajib untuk level prodi */
  prodiId?: string
  /** Nama unit untuk ditampilkan, mis. "Fakultas Teknologi Informasi" */
  unitLabel: string
}

export interface User {
  id: string
  /** NIM / NIP / username yang dipakai untuk login */
  username: string
  name: string
  email: string
  roles: UserRole[]
  /** Identitas yang ditampilkan di UI, mis. "NIM 2023010045" */
  identityLabel: string
  avatarUrl?: string
  /** Hanya untuk peran admin */
  adminScope?: AdminScope
}

export interface LoginPayload {
  username: string
  password: string
  remember: boolean
}

export interface AuthSession {
  token: string
  user: User
  /** ISO date string */
  expiresAt: string
}
