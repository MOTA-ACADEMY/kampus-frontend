import type { MasterField, MasterOption, MasterRecord } from '@/types/master'
import { getMasterEntity } from '@/config/akademik/master-entities'
import { useMasterDataStore } from '@/stores/masterData'

/**
 * Pilihan untuk field relasi. Bila form sudah punya program studi,
 * pilihan yang juga punya `prodiId` otomatis dipersempit ke prodi yang sama
 * (mis. dosen wali, prasyarat MK, kurikulum). Begitu pula dengan kurikulum.
 */
export function useRelationOptions() {
  const store = useMasterDataStore()

  function relationOptions(field: MasterField, form?: Record<string, unknown>, entityKey?: string): MasterOption[] {
    if (!field.relation)
      return []
    const rows: MasterRecord[] = store.cache[field.relation] ?? []
    const scopeProdi = form?.prodiId ?? (entityKey === 'prodi' ? form?.id : undefined)
    let list = rows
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
