import type { MasterEntity, MasterListQuery, MasterListResult, MasterRecord } from '@/types/master'
import { masterEntities, masterEntityMap } from '@/config/akademik/master-entities'
import { USE_MOCK } from '@/config/site'
import { masterSeed } from '@/mocks/akademik/master'
import { ApiError, http, mockDelay } from '../http'

/*
 * Kontrak endpoint backend (rencana), :entity = key di master-entities.ts
 *   GET    /akademik/master/:entity?search=&page=&pageSize=&sort=&<filter>=   -> MasterListResult
 *   GET    /akademik/master/:entity/all                                       -> MasterRecord[]   (untuk pilihan relasi)
 *   POST   /akademik/master/:entity          body: MasterRecord tanpa id      -> MasterRecord
 *   PUT    /akademik/master/:entity/:id      body: MasterRecord               -> MasterRecord
 *   DELETE /akademik/master/:entity/:id                                       -> 204
 */

/** Salinan dalam yang aman untuk objek reaktif Vue (data master hanya berisi nilai JSON). */
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v))

// "Database" tiruan di memori. Perubahan hilang saat halaman di-refresh.
const db: Record<string, MasterRecord[]> = clone(masterSeed)

function table(entityKey: string) {
  if (!masterEntityMap[entityKey])
    throw new ApiError(`Master data "${entityKey}" tidak dikenal.`, 404)
  db[entityKey] ??= []
  return db[entityKey]
}

function normalize(v: unknown) {
  return String(v ?? '').toLowerCase()
}

function compare(a: unknown, b: unknown) {
  if (typeof a === 'number' && typeof b === 'number')
    return a - b
  if (typeof a === 'boolean' || typeof b === 'boolean')
    return Number(a) - Number(b)
  return String(a ?? '').localeCompare(String(b ?? ''), 'id', { numeric: true })
}

export async function listMaster(entityKey: string, query: MasterListQuery = {}): Promise<MasterListResult> {
  if (!USE_MOCK) {
    const params = new URLSearchParams()
    if (query.search)
      params.set('search', query.search)
    Object.entries(query.filters ?? {}).forEach(([k, v]) => v !== undefined && params.set(k, v))
    if (query.sort)
      params.set('sort', `${query.sort.key}:${query.sort.dir}`)
    params.set('page', String(query.page ?? 1))
    params.set('pageSize', String(query.pageSize ?? 10))
    return http<MasterListResult>(`/akademik/master/${entityKey}?${params}`)
  }

  await mockDelay(250)
  const entity = masterEntityMap[entityKey]!
  let rows = [...table(entityKey)]

  const search = normalize(query.search).trim()
  if (search)
    rows = rows.filter(r => entity.searchFields.some(f => normalize(r[f]).includes(search)))

  for (const [key, value] of Object.entries(query.filters ?? {})) {
    if (value === undefined || value === '')
      continue
    rows = rows.filter(r => String(r[key]) === value)
  }

  const sort = query.sort ?? entity.defaultSort
  if (sort) {
    const dir = sort.dir === 'asc' ? 1 : -1
    rows.sort((a, b) => compare(a[sort.key], b[sort.key]) * dir)
  }

  const total = rows.length
  const pageSize = query.pageSize ?? 10
  const page = query.page ?? 1
  return { items: clone(rows.slice((page - 1) * pageSize, page * pageSize)), total }
}

export async function listAllMaster(entityKey: string): Promise<MasterRecord[]> {
  if (!USE_MOCK)
    return http<MasterRecord[]>(`/akademik/master/${entityKey}/all`)
  await mockDelay(100)
  return clone(table(entityKey))
}

function validateUnique(entity: MasterEntity, record: MasterRecord) {
  for (const field of entity.fields.filter(f => f.unique)) {
    const value = normalize(record[field.key]).trim()
    if (!value)
      continue
    const clash = table(entity.key).find(r => r.id !== record.id && normalize(r[field.key]).trim() === value)
    if (clash)
      throw new ApiError(`${field.label} "${record[field.key]}" sudah dipakai.`, 422, 'DUPLICATE')
  }
}

export async function createMaster(entityKey: string, data: Omit<MasterRecord, 'id'>): Promise<MasterRecord> {
  if (!USE_MOCK)
    return http<MasterRecord>(`/akademik/master/${entityKey}`, { method: 'POST', body: JSON.stringify(data) })

  await mockDelay(400)
  const entity = masterEntityMap[entityKey]!
  const record: MasterRecord = { ...data, id: `${entityKey}-${crypto.randomUUID().slice(0, 8)}` }
  validateUnique(entity, record)
  table(entityKey).unshift(record)
  return clone(record)
}

export async function updateMaster(entityKey: string, record: MasterRecord): Promise<MasterRecord> {
  if (!USE_MOCK)
    return http<MasterRecord>(`/akademik/master/${entityKey}/${record.id}`, { method: 'PUT', body: JSON.stringify(record) })

  await mockDelay(400)
  const entity = masterEntityMap[entityKey]!
  validateUnique(entity, record)
  const rows = table(entityKey)
  const index = rows.findIndex(r => r.id === record.id)
  if (index === -1)
    throw new ApiError('Data tidak ditemukan.', 404)
  // Hanya satu periode yang boleh aktif
  if (entityKey === 'periode' && record.aktif)
    rows.forEach(r => (r.aktif = false))
  rows[index] = clone(record)
  return clone(record)
}

/** Cari entitas lain yang masih merujuk data ini (supaya tidak dihapus sembarangan). */
function findReferences(entityKey: string, id: string) {
  const refs: { entity: MasterEntity, count: number }[] = []
  for (const other of masterEntities) {
    const fields = other.fields.filter(f => f.relation === entityKey)
    if (!fields.length)
      continue
    const count = table(other.key).filter(r => fields.some((f) => {
      const v = r[f.key]
      return Array.isArray(v) ? v.includes(id) : v === id
    })).length
    if (count)
      refs.push({ entity: other, count })
  }
  return refs
}

export async function deleteMaster(entityKey: string, id: string): Promise<void> {
  if (!USE_MOCK)
    return http<void>(`/akademik/master/${entityKey}/${id}`, { method: 'DELETE' })

  await mockDelay(400)
  const refs = findReferences(entityKey, id)
  if (refs.length) {
    const detail = refs.map(r => `${r.count} ${r.entity.label.toLowerCase()}`).join(', ')
    throw new ApiError(`Data masih dipakai oleh ${detail}. Ubah atau hapus data tersebut terlebih dahulu.`, 409, 'IN_USE')
  }
  const rows = table(entityKey)
  rows.splice(rows.findIndex(r => r.id === id), 1)
}

/** Jumlah data tiap entitas, untuk halaman indeks master data. */
export async function countMaster(): Promise<Record<string, number>> {
  if (!USE_MOCK)
    return http<Record<string, number>>('/akademik/master/counts')
  await mockDelay(200)
  return Object.fromEntries(masterEntities.map(e => [e.key, table(e.key).length]))
}

/** Akses baca langsung untuk service lain di modul akademik (mode mock). */
export function mockTable(entityKey: string): readonly MasterRecord[] {
  return table(entityKey)
}
