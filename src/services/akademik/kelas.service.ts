import type { AdminScope } from '@/types/auth'
import type { KelasKuliah, KelasKuliahView } from '@/types/perkuliahan'
import { USE_MOCK } from '@/config/site'
import { allowedProdiIds, atLeast, levelOf } from '@/lib/admin-scope'
import { bentrok, formatSlot, toMinutes } from '@/lib/jadwal'
import { ApiError, http, mockDelay } from '../http'
import { mockTable } from './master.service'
import { clone, db, hitungTerisi, periodeAktif, persist, toView } from './perkuliahan.mock'

/*
 * Kontrak endpoint backend (rencana):
 *   GET    /akademik/kelas?periodeId=&prodiId=&semester=&hari=&search=   -> KelasKuliahView[]
 *   POST   /akademik/kelas            body: KelasKuliah tanpa id        -> KelasKuliahView
 *   PUT    /akademik/kelas/:id        body: KelasKuliah                 -> KelasKuliahView
 *   DELETE /akademik/kelas/:id                                          -> 204
 * Bentrok ruang/dosen -> 409 CONFLICT. Di luar wilayah admin -> 403.
 * Kelas kuliah dikelola mulai Admin Prodi (untuk prodinya sendiri).
 */

export interface KelasQuery {
  search?: string
  prodiId?: string
  semester?: number
  hari?: number
}

function allowed(scope?: AdminScope) {
  return allowedProdiIds(scope, mockTable('prodi'))
}

export async function listKelas(query: KelasQuery = {}, scope?: AdminScope): Promise<KelasKuliahView[]> {
  if (!USE_MOCK) {
    const p = new URLSearchParams(Object.entries(query).filter(([, v]) => v !== undefined && v !== '').map(([k, v]) => [k, String(v)]))
    return http<KelasKuliahView[]>(`/akademik/kelas?${p}`)
  }
  await mockDelay(300)
  const periode = periodeAktif()
  const prodiSet = allowed(scope)
  const q = (query.search ?? '').toLowerCase().trim()
  return toView(db.kelas.filter(k => k.periodeId === periode.id && (!prodiSet || prodiSet.has(k.prodiId))))
    .filter(k => !query.prodiId || k.prodiId === query.prodiId)
    .filter(k => !query.semester || k.semester === query.semester)
    .filter(k => !query.hari || k.hari === query.hari)
    .filter(k => !q || `${k.kodeMk} ${k.namaMk} ${k.dosen.join(' ')} ${k.ruang ?? ''}`.toLowerCase().includes(q))
    .sort((a, b) => a.semester - b.semester || a.kodeMk.localeCompare(b.kodeMk) || a.nama.localeCompare(b.nama))
}

function authorize(scope: AdminScope | undefined, prodiId: string) {
  if (!atLeast(levelOf(scope), 'prodi'))
    throw new ApiError('Anda tidak berwenang mengelola kelas kuliah.', 403, 'FORBIDDEN')
  const prodiSet = allowed(scope)
  if (prodiSet && !prodiSet.has(prodiId))
    throw new ApiError('Program studi kelas ini berada di luar wilayah Anda.', 403, 'FORBIDDEN')
}

/** Validasi isi kelas: MK sesuai prodi, nama unik, jam valid, tidak bentrok ruang/dosen. */
function validate(kelas: KelasKuliah) {
  const mk = mockTable('mata-kuliah').find(m => m.id === kelas.mataKuliahId)
  if (!mk)
    throw new ApiError('Mata kuliah tidak ditemukan.', 422)
  if (mk.prodiId !== kelas.prodiId)
    throw new ApiError('Mata kuliah tidak termasuk program studi yang dipilih.', 422)
  const sama = db.kelas.find(k => k.id !== kelas.id && k.periodeId === kelas.periodeId && k.mataKuliahId === kelas.mataKuliahId && k.nama.trim().toUpperCase() === kelas.nama.trim().toUpperCase())
  if (sama)
    throw new ApiError(`Kelas ${kelas.nama} untuk ${mk.nama} sudah ada.`, 422, 'DUPLICATE')

  const adaJadwal = kelas.hari || kelas.mulai || kelas.selesai || kelas.ruangId
  if (adaJadwal) {
    if (!kelas.hari || !kelas.mulai || !kelas.selesai)
      throw new ApiError('Lengkapi hari, jam mulai, dan jam selesai (atau kosongkan semuanya untuk kelas tanpa tatap muka).', 422)
    if (toMinutes(kelas.mulai) >= toMinutes(kelas.selesai))
      throw new ApiError('Jam selesai harus setelah jam mulai.', 422)
  }
  const ruang = kelas.ruangId ? mockTable('ruang').find(r => r.id === kelas.ruangId) : undefined
  if (ruang && kelas.kuota > Number(ruang.kapasitas))
    throw new ApiError(`Kuota ${kelas.kuota} melebihi kapasitas ruang ${ruang.kode} (${ruang.kapasitas} kursi).`, 422)

  const mkById = new Map(mockTable('mata-kuliah').map(m => [m.id, m]))
  const dosenById = new Map(mockTable('dosen').map(d => [d.id, d]))
  for (const lain of db.kelas) {
    if (lain.id === kelas.id || lain.periodeId !== kelas.periodeId || !bentrok(lain, kelas))
      continue
    const label = `${mkById.get(lain.mataKuliahId)?.nama ?? 'kelas lain'} kelas ${lain.nama} (${formatSlot(lain)})`
    if (kelas.ruangId && lain.ruangId === kelas.ruangId)
      throw new ApiError(`Ruang ${ruang?.kode ?? ''} sudah dipakai ${label}.`, 409, 'CONFLICT')
    const dsn = kelas.dosenIds.find(id => lain.dosenIds.includes(id))
    if (dsn)
      throw new ApiError(`${dosenById.get(dsn)?.nama ?? 'Dosen'} sudah mengajar ${label}.`, 409, 'CONFLICT')
  }
}

function normalizeInput(data: Partial<KelasKuliah>): Omit<KelasKuliah, 'id'> {
  return {
    periodeId: periodeAktif().id,
    prodiId: String(data.prodiId ?? ''),
    mataKuliahId: String(data.mataKuliahId ?? ''),
    nama: String(data.nama ?? '').trim().toUpperCase(),
    dosenIds: data.dosenIds ?? [],
    kelasProgramId: data.kelasProgramId || undefined,
    hari: data.hari ? (Number(data.hari) as KelasKuliah['hari']) : undefined,
    mulai: data.mulai || undefined,
    selesai: data.selesai || undefined,
    ruangId: data.ruangId || undefined,
    kuota: Number(data.kuota ?? 0),
  }
}

export async function createKelas(data: Partial<KelasKuliah>, scope?: AdminScope): Promise<KelasKuliahView> {
  if (!USE_MOCK)
    return http<KelasKuliahView>('/akademik/kelas', { method: 'POST', body: JSON.stringify(data) })
  await mockDelay(400)
  const kelas: KelasKuliah = { ...normalizeInput(data), id: `kls-${crypto.randomUUID().slice(0, 8)}` }
  authorize(scope, kelas.prodiId)
  validate(kelas)
  db.kelas.push(kelas)
  persist()
  return toView([kelas])[0]!
}

export async function updateKelas(id: string, data: Partial<KelasKuliah>, scope?: AdminScope): Promise<KelasKuliahView> {
  if (!USE_MOCK)
    return http<KelasKuliahView>(`/akademik/kelas/${id}`, { method: 'PUT', body: JSON.stringify(data) })
  await mockDelay(400)
  const index = db.kelas.findIndex(k => k.id === id)
  if (index === -1)
    throw new ApiError('Kelas tidak ditemukan.', 404)
  authorize(scope, db.kelas[index]!.prodiId)
  const kelas: KelasKuliah = { ...normalizeInput(data), id, periodeId: db.kelas[index]!.periodeId }
  authorize(scope, kelas.prodiId)
  validate(kelas)
  db.kelas[index] = clone(kelas)
  persist()
  return toView([kelas])[0]!
}

export async function deleteKelas(id: string, scope?: AdminScope): Promise<void> {
  if (!USE_MOCK)
    return http<void>(`/akademik/kelas/${id}`, { method: 'DELETE' })
  await mockDelay(400)
  const kelas = db.kelas.find(k => k.id === id)
  if (!kelas)
    throw new ApiError('Kelas tidak ditemukan.', 404)
  authorize(scope, kelas.prodiId)
  const terisi = hitungTerisi().get(id) ?? 0
  const draf = db.krs.filter(k => k.kelasIds.includes(id)).length
  if (terisi || draf)
    throw new ApiError(`Kelas sudah dipilih ${Math.max(terisi, draf)} mahasiswa di KRS. Pindahkan mahasiswa ke kelas lain terlebih dahulu.`, 409, 'IN_USE')
  db.kelas.splice(db.kelas.indexOf(kelas), 1)
  persist()
}
