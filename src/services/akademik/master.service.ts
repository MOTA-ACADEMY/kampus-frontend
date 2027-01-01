import type { AdminScope } from '@/types/auth'
import type { MasterEntity, MasterListQuery, MasterListResult, MasterRecord } from '@/types/master'
import { masterEntities, masterEntityMap } from '@/config/akademik/master-entities'
import { USE_MOCK } from '@/config/site'
import { allowedFakultasIds, allowedProdiIds, entityPermission, rowInScope } from '@/lib/admin-scope'
import { masterSeed } from '@/mocks/akademik/master'
import { loadDemo, saveDemo } from '@/mocks/demo-store'
import { ApiError, http, mockDelay } from '../http'

/*
 * Kontrak endpoint backend (rencana), :entity = key di master-entities.ts
 *   GET    /akademik/master/:entity?search=&page=&pageSize=&sort=&<filter>=   -> MasterListResult
 *   GET    /akademik/master/:entity/all                                       -> MasterRecord[]   (untuk label & pilihan relasi)
 *   POST   /akademik/master/:entity          body: MasterRecord tanpa id      -> MasterRecord
 *   PUT    /akademik/master/:entity/:id      body: MasterRecord               -> MasterRecord
 *   DELETE /akademik/master/:entity/:id                                       -> 204
 *   GET    /akademik/master/counts                                            -> Record<entity, number>
 *
 * Wewenang admin bertingkat (Universitas/Fakultas/Prodi) WAJIB dicek backend dari token.
 * Di mode mock, `scope` dikirim dari store dan aturannya ada di src/lib/admin-scope.ts.
 * 403 FORBIDDEN bila di luar wewenang.
 */

/** Salinan dalam yang aman untuk objek reaktif Vue (data master hanya berisi nilai JSON). */
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v))

// "Database" tiruan: data awal dari src/mocks, perubahan disimpan di localStorage.
const DEMO_KEY = 'akademik.master'
const db: Record<string, MasterRecord[]> = loadDemo(DEMO_KEY, () => clone(masterSeed))
const persist = () => saveDemo(DEMO_KEY, db)

function table(entityKey: string) {
  if (!masterEntityMap[entityKey])
    throw new ApiError(`Master data "${entityKey}" tidak dikenal.`, 404)
  db[entityKey] ??= []
  return db[entityKey]
}

function entityOf(entityKey: string) {
  table(entityKey)
  return masterEntityMap[entityKey]!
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

const inScope = (entity: MasterEntity, row: MasterRecord, scope?: AdminScope) =>
  rowInScope(entity, row, scope, table('prodi'))

/** Tolak bila tindakan di luar wewenang admin (meniru 403 dari backend). */
function authorize(entity: MasterEntity, action: 'create' | 'edit' | 'delete', scope: AdminScope | undefined, record?: MasterRecord) {
  const perm = entityPermission(entity, scope)
  const ok = action === 'create' ? perm.canCreate : action === 'edit' ? perm.canEdit : perm.canDelete
  if (!ok)
    throw new ApiError(`Anda tidak berwenang ${action === 'create' ? 'menambah' : action === 'edit' ? 'mengubah' : 'menghapus'} ${entity.label.toLowerCase()}. Data ini dikelola ${perm.managedBy}.`, 403, 'FORBIDDEN')
  if (record && !inScope(entity, record, scope))
    throw new ApiError(`Data ini berada di luar wilayah ${scope?.unitLabel ?? 'Anda'}.`, 403, 'FORBIDDEN')
  // Prodi / fakultas yang dipilih di form juga harus di wilayahnya
  if (record && entity.fields.some(f => f.key === 'prodiId') && record.prodiId) {
    const prodiSet = allowedProdiIds(scope, table('prodi'))
    if (prodiSet && !prodiSet.has(String(record.prodiId)))
      throw new ApiError('Program studi yang dipilih berada di luar wilayah Anda.', 403, 'FORBIDDEN')
  }
  if (record && entity.key === 'prodi' && record.fakultasId) {
    const fakSet = allowedFakultasIds(scope, table('prodi'))
    if (fakSet && !fakSet.has(String(record.fakultasId)))
      throw new ApiError('Fakultas yang dipilih berada di luar wilayah Anda.', 403, 'FORBIDDEN')
  }
}

export async function listMaster(entityKey: string, query: MasterListQuery = {}, scope?: AdminScope): Promise<MasterListResult> {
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
  const entity = entityOf(entityKey)
  let rows = table(entityKey).filter(r => inScope(entity, r, scope))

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

/**
 * Seluruh data satu entitas, untuk label relasi & pilihan dropdown.
 * Tidak dibatasi wilayah (label perlu tetap terbaca); pembatasan pilihan
 * di form dilakukan di UI, dan penyimpanan tetap dicek `authorize`.
 */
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

export async function createMaster(entityKey: string, data: Omit<MasterRecord, 'id'>, scope?: AdminScope): Promise<MasterRecord> {
  if (!USE_MOCK)
    return http<MasterRecord>(`/akademik/master/${entityKey}`, { method: 'POST', body: JSON.stringify(data) })

  await mockDelay(400)
  const entity = entityOf(entityKey)
  const record: MasterRecord = { ...clone(data), id: `${entityKey}-${crypto.randomUUID().slice(0, 8)}` }
  authorize(entity, 'create', scope, record)
  validateUnique(entity, record)
  table(entityKey).unshift(record)
  persist()
  return clone(record)
}

export async function updateMaster(entityKey: string, record: MasterRecord, scope?: AdminScope): Promise<MasterRecord> {
  if (!USE_MOCK)
    return http<MasterRecord>(`/akademik/master/${entityKey}/${record.id}`, { method: 'PUT', body: JSON.stringify(record) })

  await mockDelay(400)
  const entity = entityOf(entityKey)
  const rows = table(entityKey)
  const index = rows.findIndex(r => r.id === record.id)
  if (index === -1)
    throw new ApiError('Data tidak ditemukan.', 404)
  authorize(entity, 'edit', scope, rows[index]) // data lama harus di wilayahnya
  authorize(entity, 'edit', scope, record) // data baru juga
  const terkunci = entity.fields.find(f => f.createOnly && rows[index]![f.key] !== record[f.key])
  if (terkunci)
    throw new ApiError(`${terkunci.label} tidak bisa diubah di sini. ${terkunci.help ?? ''}`.trim(), 409)
  validateUnique(entity, record)
  // Hanya satu periode yang boleh aktif
  if (entityKey === 'periode' && record.aktif)
    rows.forEach(r => (r.aktif = false))
  rows[index] = clone(record)
  persist()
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

export async function deleteMaster(entityKey: string, id: string, scope?: AdminScope): Promise<void> {
  if (!USE_MOCK)
    return http<void>(`/akademik/master/${entityKey}/${id}`, { method: 'DELETE' })

  await mockDelay(400)
  const entity = entityOf(entityKey)
  const rows = table(entityKey)
  const row = rows.find(r => r.id === id)
  if (!row)
    throw new ApiError('Data tidak ditemukan.', 404)
  authorize(entity, 'delete', scope, row)
  const refs = findReferences(entityKey, id)
  if (refs.length) {
    const detail = refs.map(r => `${r.count} ${r.entity.label.toLowerCase()}`).join(', ')
    throw new ApiError(`Data masih dipakai oleh ${detail}. Ubah atau hapus data tersebut terlebih dahulu.`, 409, 'IN_USE')
  }
  rows.splice(rows.indexOf(row), 1)
  persist()
}

/** Jumlah data tiap entitas (sesuai wilayah admin), untuk halaman indeks master data. */
export async function countMaster(scope?: AdminScope): Promise<Record<string, number>> {
  if (!USE_MOCK)
    return http<Record<string, number>>('/akademik/master/counts')
  await mockDelay(200)
  return Object.fromEntries(masterEntities.map(e => [e.key, table(e.key).filter(r => inScope(e, r, scope)).length]))
}

/**
 * Ubah sebagian kolom satu data tanpa cek wewenang admin (mode mock).
 * Dipakai service lain yang punya aturan wewenang sendiri, mis. mahasiswa
 * memperbarui kontaknya sendiri.
 */
export function mockPatch(entityKey: string, id: string, patch: Record<string, unknown>): MasterRecord {
  const row = table(entityKey).find(r => r.id === id)
  if (!row)
    throw new ApiError('Data tidak ditemukan.', 404)
  Object.assign(row, clone(patch))
  persist()
  return clone(row)
}

/** Akses baca langsung untuk service lain di modul akademik (mode mock). */
export function mockTable(entityKey: string): readonly MasterRecord[] {
  return table(entityKey)
}
