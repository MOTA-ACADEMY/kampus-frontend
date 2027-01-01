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
      identityLabel: 'Admin Universitas',
      adminScope: { level: 'universitas', unitLabel: 'Universitas Nusantara' },
    },
  },
  {
    password: 'password',
    user: {
      id: 'u-admin-fti',
      username: 'admin.fti',
      name: 'Admin FTI',
      email: 'akademik.fti@kampus.ac.id',
      roles: ['admin'],
      identityLabel: 'Admin Fakultas Teknologi Informasi',
      adminScope: { level: 'fakultas', fakultasId: 'fak-fti', unitLabel: 'Fakultas Teknologi Informasi' },
    },
  },
  {
    password: 'password',
    user: {
      id: 'u-admin-ti',
      username: 'admin.ti',
      name: 'Admin Prodi TI',
      email: 'prodi.ti@kampus.ac.id',
      roles: ['admin'],
      identityLabel: 'Admin Prodi Teknik Informatika',
      adminScope: { level: 'prodi', prodiId: 'prodi-ti', unitLabel: 'Teknik Informatika' },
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
    // Tugas Akhir sudah selesai: untuk alur yudisium
    password: 'password',
    user: {
      id: 'u-mhs-akhir',
      username: '2022010003',
      name: 'Amelia Maharani',
      email: 'amelia.maharani@student.kampus.ac.id',
      roles: ['mahasiswa'],
      identityLabel: 'NIM 2022010003',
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
  {
    // Pembimbing kedua: ujian Tugas Akhir butuh persetujuan semua pembimbing
    password: 'password',
    user: {
      id: 'u-dosen-2',
      username: '0403037121',
      name: 'Agus Setiawan, S.Kom., M.T.',
      email: 'agus.setiawan@kampus.ac.id',
      roles: ['dosen'],
      identityLabel: 'NIDN 0403037121',
    },
  },
]
