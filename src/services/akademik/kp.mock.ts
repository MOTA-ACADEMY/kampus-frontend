import type { KerjaPraktek } from '@/types/kp'
import { seedKp } from '@/mocks/akademik/kp'
import { loadDemo, saveDemo } from '@/mocks/demo-store'
import { mockTable } from './master.service'
import { periodeAktif } from './perkuliahan.mock'

/** "Database" tiruan Kerja Praktek (hanya saat VITE_USE_MOCK = true). */
const DEMO_KEY = 'akademik.kp'
export const db = loadDemo<{ kp: KerjaPraktek[] }>(DEMO_KEY, () => ({ kp: seedKp(mockTable, periodeAktif()) }))
export const persist = () => saveDemo(DEMO_KEY, db)
