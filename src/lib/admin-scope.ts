import type { AdminLevel, AdminScope } from '@/types/auth'
import type { MasterEntity, MasterRecord } from '@/types/master'

/*
 * Aturan wewenang admin bertingkat (Universitas > Fakultas > Prodi).
 * Fungsi murni: dipakai service tiruan (yang nanti dikerjakan backend)
 * dan UI (untuk menyembunyikan tombol yang tidak boleh dipakai).
 */

const rank: Record<AdminLevel, number> = { universitas: 0, fakultas: 1, prodi: 2 }

export const adminLevelLabel: Record<AdminLevel, string> = {
  universitas: 'Admin Universitas',
  fakultas: 'Admin Fakultas',
  prodi: 'Admin Prodi',
}

/** Admin tanpa scope dianggap Admin Universitas (mis. akun lama). */
export function levelOf(scope?: AdminScope): AdminLevel {
  return scope?.level ?? 'universitas'
}

/** Apakah tingkat `level` setara atau lebih tinggi dari `min`. */
export function atLeast(level: AdminLevel, min: AdminLevel) {
  return rank[level] <= rank[min]
}

export interface EntityPermission {
  canCreate: boolean
  canEdit: boolean
  canDelete: boolean
  /** true bila hanya bisa melihat */
  readOnly: boolean
  /** Siapa yang mengelola, untuk pesan di UI */
  managedBy: string
}

export function entityPermission(entity: MasterEntity, scope?: AdminScope): EntityPermission {
  const level = levelOf(scope)
  const create = entity.access?.create ?? 'universitas'
  const edit = entity.access?.edit ?? create
  const canCreate = atLeast(level, create) && !entity.singleton
  const canEdit = atLeast(level, edit)
  return {
    canCreate,
    canEdit,
    canDelete: canCreate,
    readOnly: !canEdit && !canCreate,
    managedBy: adminLevelLabel[edit],
  }
}

/** Prodi yang boleh diakses. `null` = semua prodi. */
export function allowedProdiIds(scope: AdminScope | undefined, prodi: readonly MasterRecord[]): Set<string> | null {
  const level = levelOf(scope)
  if (level === 'universitas')
    return null
  if (level === 'fakultas')
    return new Set(prodi.filter(p => p.fakultasId === scope?.fakultasId).map(p => p.id))
  return new Set(scope?.prodiId ? [scope.prodiId] : [])
}

/** Fakultas yang boleh diakses. `null` = semua fakultas. */
export function allowedFakultasIds(scope: AdminScope | undefined, prodi: readonly MasterRecord[]): Set<string> | null {
  const level = levelOf(scope)
  if (level === 'universitas')
    return null
  if (level === 'fakultas')
    return new Set(scope?.fakultasId ? [scope.fakultasId] : [])
  const own = prodi.find(p => p.id === scope?.prodiId)
  return new Set(own?.fakultasId ? [String(own.fakultasId)] : [])
}

/** Apakah satu baris berada di wilayah admin. */
export function rowInScope(entity: MasterEntity, row: MasterRecord, scope: AdminScope | undefined, prodi: readonly MasterRecord[]) {
  const mode = entity.access?.rowScope
  if (!mode || levelOf(scope) === 'universitas')
    return true
  if (mode === 'fakultas-row')
    return allowedFakultasIds(scope, prodi)!.has(row.id)
  const prodiSet = allowedProdiIds(scope, prodi)!
  if (mode === 'prodi-row')
    return prodiSet.has(row.id)
  return prodiSet.has(String(row.prodiId))
}
