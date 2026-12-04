import type { Ref } from 'vue'
import type { MasterEntity, MasterRecord } from '@/types/master'
import { ref } from 'vue'

const isEmpty = (v: unknown) => v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0)

/** State + validasi form master data (dipakai sheet tambah/ubah & form profil tunggal). */
export function useMasterForm(entity: Ref<MasterEntity | undefined>) {
  const form = ref<Record<string, unknown>>({})
  const errors = ref<Record<string, string>>({})

  /** `defaults` = nilai awal tambahan untuk data baru (mis. prodi milik Admin Prodi). */
  function reset(record?: MasterRecord | null, defaults: Record<string, unknown> = {}) {
    errors.value = {}
    if (record) {
      form.value = JSON.parse(JSON.stringify(record))
      return
    }
    const fresh: Record<string, unknown> = {}
    for (const f of entity.value?.fields ?? []) {
      if (f.defaultValue !== undefined)
        fresh[f.key] = f.defaultValue
      else if (f.type === 'multirelation')
        fresh[f.key] = []
      else if (f.type === 'boolean')
        fresh[f.key] = false
    }
    form.value = { ...fresh, ...defaults }
  }

  function validate() {
    const e: Record<string, string> = {}
    for (const f of entity.value?.fields ?? []) {
      const v = form.value[f.key]
      if (f.required && isEmpty(v)) {
        e[f.key] = `${f.label} wajib diisi.`
        continue
      }
      if (isEmpty(v))
        continue
      if (f.type === 'number') {
        const n = Number(v)
        if (Number.isNaN(n))
          e[f.key] = `${f.label} harus berupa angka.`
        else if (f.min !== undefined && n < f.min)
          e[f.key] = `${f.label} minimal ${f.min}.`
        else if (f.max !== undefined && n > f.max)
          e[f.key] = `${f.label} maksimal ${f.max}.`
      }
      if (f.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v)))
        e[f.key] = 'Format email tidak valid.'
    }
    errors.value = e
    return Object.keys(e).length === 0
  }

  /** Bentuk data siap kirim: angka dikonversi, string dirapikan. */
  function payload(): Record<string, unknown> {
    const out: Record<string, unknown> = { ...form.value }
    for (const f of entity.value?.fields ?? []) {
      const v = out[f.key]
      if (f.type === 'number')
        out[f.key] = isEmpty(v) ? undefined : Number(v)
      else if (typeof v === 'string')
        out[f.key] = v.trim()
    }
    return out
  }

  return { form, errors, reset, validate, payload }
}
