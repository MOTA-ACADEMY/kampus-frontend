import type { MasterListQuery, MasterRecord } from '@/types/master'
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { getMasterEntity } from '@/config/akademik/master-entities'
import { allowedFakultasIds, allowedProdiIds, entityPermission } from '@/lib/admin-scope'
import * as masterService from '@/services/akademik/master.service'
import { useAuthStore } from './auth'

/**
 * Cache seluruh data per entitas, dipakai untuk:
 * - pilihan dropdown relasi di form (mis. pilih fakultas saat tambah prodi)
 * - menampilkan label relasi di tabel (prodiId -> "Teknik Informatika")
 * Juga menjadi pintu wewenang admin (Universitas / Fakultas / Prodi).
 */
export const useMasterDataStore = defineStore('masterData', () => {
  const auth = useAuthStore()
  const cache = ref<Record<string, MasterRecord[]>>({})
  const pending = new Map<string, Promise<MasterRecord[]>>()

  /** Wilayah kerja admin yang sedang login */
  const scope = computed(() => auth.user?.adminScope)

  /** Prodi / fakultas di wilayah admin (null = semua). Butuh cache 'prodi'. */
  const allowedProdi = computed(() => allowedProdiIds(scope.value, cache.value.prodi ?? []))
  const allowedFakultas = computed(() => allowedFakultasIds(scope.value, cache.value.prodi ?? []))

  function permission(entityKey: string) {
    const entity = getMasterEntity(entityKey)
    return entity ? entityPermission(entity, scope.value) : null
  }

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

  /** Muat semua entitas yang dirujuk oleh field relasi entitas ini (+ prodi untuk wilayah). */
  async function ensureRelations(entityKey: string) {
    const entity = getMasterEntity(entityKey)
    if (!entity)
      return
    const targets = new Set(entity.fields.map(f => f.relation).filter((r): r is string => !!r))
    targets.add('prodi')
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

  /** Satu halaman tabel (pencarian, filter, urutan, paginasi, wilayah dikerjakan service/backend). */
  function list(entityKey: string, query: MasterListQuery) {
    return masterService.listMaster(entityKey, query, scope.value)
  }

  function counts() {
    return masterService.countMaster(scope.value)
  }

  function invalidate(entityKey: string) {
    delete cache.value[entityKey]
  }

  async function create(entityKey: string, data: Omit<MasterRecord, 'id'>) {
    const row = await masterService.createMaster(entityKey, data, scope.value)
    invalidate(entityKey)
    return row
  }

  async function update(entityKey: string, row: MasterRecord) {
    const saved = await masterService.updateMaster(entityKey, row, scope.value)
    invalidate(entityKey)
    return saved
  }

  async function remove(entityKey: string, id: string) {
    await masterService.deleteMaster(entityKey, id, scope.value)
    invalidate(entityKey)
  }

  /** Dipanggil saat logout supaya cache user sebelumnya tidak terbawa. */
  function reset() {
    cache.value = {}
  }

  return {
    cache,
    scope,
    allowedProdi,
    allowedFakultas,
    permission,
    ensure,
    ensureRelations,
    labelOf,
    list,
    counts,
    invalidate,
    create,
    update,
    remove,
    reset,
  }
})
