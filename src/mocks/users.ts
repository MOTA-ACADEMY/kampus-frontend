import type { User } from '@/types/auth'

interface MockAccount {
  password: string
  user: User
}

/**
 * Akun demo untuk login tiruan. Semua password: "password".
 * Nanti diganti POST /auth/login dari backend SSO.
 */
export const mockAccounts: MockAccount[] = [
  {
    password: 'password',
    user: {
      id: 'u-admin',
      username: 'admin',
      name: 'Administrator',
      email: 'admin@kampus.ac.id',
      roles: ['admin'],
      identityLabel: 'Administrator Sistem',
    },
  },
  {
    password: 'password',
    user: {
      id: 'u-mhs',
      username: '2023010045',
      name: 'Rizky Pratama',
      email: 'rizky.pratama@student.kampus.ac.id',
      roles: ['mahasiswa'],
      identityLabel: 'NIM 2023010045',
    },
  },
  {
    password: 'password',
    user: {
      id: 'u-dosen',
      username: '198705122015041001',
      name: 'Dr. Siti Rahmawati, M.Kom.',
      email: 'siti.rahmawati@kampus.ac.id',
      roles: ['dosen'],
      identityLabel: 'NIP 198705122015041001',
    },
  },
]
