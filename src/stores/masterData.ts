import type { MasterListQuery, MasterRecord } from '@/types/master'
import { defineStore } from 'pinia'
import { ref } from 'vue'
import { getMasterEntity } from '@/config/akademik/master-entities'
import * as masterService from '@/services/akademik/master.service'

/**
 * Cache seluruh data per entitas, dipakai untuk:
 * - pilihan dropdown relasi di form (mis. pilih fakultas saat tambah prodi)
 * - menampilkan label relasi di tabel (prodiId -> "Teknik Informatika")
 */
export const useMasterDataStore = defineStore('masterData', () => {
  const cache = ref<Record<string, MasterRecord[]>>({})
  const pending = new Map<string, Promise<MasterRecord[]>>()

  async function ensure(entityKey: string, force = false) {
    if (!force && cache.value[entityKey])
      return cache.value[entityKey]
    if (!pending.has(entityKey)) {
      pending.set(entityKey, masterService.listAllMaster(entityKey).then((rows) => {
        cache.value[entityKey] = rows
        pending.delete(entityKey)
        return rows
      }))
    }
    return pending.get(entityKey)!
  }

  /** Muat semua entitas yang dirujuk oleh field relasi entitas ini. */
  async function ensureRelations(entityKey: string) {
    const entity = getMasterEntity(entityKey)
    if (!entity)
      return
    const targets = new Set(entity.fields.map(f => f.relation).filter((r): r is string => !!r))
    await Promise.all([...targets].map(t => ensure(t)))
  }

  /** Label tampilan sebuah data relasi, mis. "TIF104 · Algoritma dan Pemrograman". */
  function labelOf(entityKey: string, id: unknown): string {
    if (id === undefined || id === null || id === '')
      return ''
    const entity = getMasterEntity(entityKey)
    const row = cache.value[entityKey]?.find(r => r.id === id)
    if (!entity || !row)
      return String(id)
    const main = String(row[entity.displayField] ?? '')
    return entity.displayPrefix ? `${row[entity.displayPrefix]} · ${main}` : main
  }

  /** Satu halaman tabel (pencarian, filter, urutan, paginasi dikerjakan service/backend). */
  function list(entityKey: string, query: MasterListQuery) {
    return masterService.listMaster(entityKey, query)
  }

  function counts() {
    return masterService.countMaster()
  }

  function invalidate(entityKey: string) {
    delete cache.value[entityKey]
  }

  async function create(entityKey: string, data: Omit<MasterRecord, 'id'>) {
    const row = await masterService.createMaster(entityKey, data)
    invalidate(entityKey)
    return row
  }

  async function update(entityKey: string, row: MasterRecord) {
    const saved = await masterService.updateMaster(entityKey, row)
    invalidate(entityKey)
    return saved
  }

  async function remove(entityKey: string, id: string) {
    await masterService.deleteMaster(entityKey, id)
    invalidate(entityKey)
  }

  return { cache, ensure, ensureRelations, labelOf, list, counts, invalidate, create, update, remove }
})
