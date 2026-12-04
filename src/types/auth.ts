/** Peran pengguna di SSO. Satu pengguna bisa punya lebih dari satu peran. */
export type UserRole = 'admin' | 'mahasiswa' | 'dosen' | 'camaba'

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
