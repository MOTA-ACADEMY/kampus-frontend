import type { MasterField, MasterOption, MasterRecord } from '@/types/master'
import { getMasterEntity } from '@/config/akademik/master-entities'
import { useMasterDataStore } from '@/stores/masterData'

/**
 * Pilihan untuk field relasi. Bila form sudah punya program studi,
 * pilihan yang juga punya `prodiId` otomatis dipersempit ke prodi yang sama
 * (mis. dosen wali, prasyarat MK, kurikulum). Begitu pula dengan kurikulum.
 * Untuk Admin Fakultas / Prodi, pilihan juga dibatasi ke wilayahnya.
 */
export function useRelationOptions() {
  const store = useMasterDataStore()

  function relationOptions(field: MasterField, form?: Record<string, unknown>, entityKey?: string): MasterOption[] {
    if (!field.relation)
      return []
    const rows: MasterRecord[] = store.cache[field.relation] ?? []
    const scopeProdi = form?.prodiId ?? (entityKey === 'prodi' ? form?.id : undefined)
    let list = rows
    // Batasi ke wilayah admin (Fakultas / Prodi)
    const prodiSet = store.allowedProdi
    const fakSet = store.allowedFakultas
    if (field.relation === 'prodi' && prodiSet)
      list = list.filter(r => prodiSet.has(r.id))
    else if (field.relation === 'fakultas' && fakSet)
      list = list.filter(r => fakSet.has(r.id))
    else if (prodiSet && rows.some(r => 'prodiId' in r))
      list = list.filter(r => prodiSet.has(String(r.prodiId)))
    if (scopeProdi && rows.some(r => 'prodiId' in r))
      list = list.filter(r => r.prodiId === scopeProdi)
    if (form?.kurikulumId && rows.some(r => 'kurikulumId' in r))
      list = list.filter(r => r.kurikulumId === form.kurikulumId)
    if (entityKey === field.relation && form?.id)
      list = list.filter(r => r.id !== form.id)
    const target = getMasterEntity(field.relation)
    const sortKey = target?.displayPrefix ?? target?.displayField ?? 'id'
    return [...list]
      .sort((a, b) => String(a[sortKey] ?? '').localeCompare(String(b[sortKey] ?? ''), 'id', { numeric: true }))
      .map(r => ({ value: r.id, label: store.labelOf(field.relation!, r.id) }))
  }

  return { relationOptions }
}
