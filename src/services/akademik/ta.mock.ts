import type { TugasAkhir } from '@/types/ta'
import { seedTa } from '@/mocks/akademik/ta'
import { loadDemo, saveDemo } from '@/mocks/demo-store'
import { periodeAktif } from './perkuliahan.mock'

/** "Database" tiruan Tugas Akhir (hanya saat VITE_USE_MOCK = true). */
const DEMO_KEY = 'akademik.ta'
export const db = loadDemo<{ ta: TugasAkhir[] }>(DEMO_KEY, () => ({ ta: seedTa(periodeAktif()) }))
export const persist = () => saveDemo(DEMO_KEY, db)
