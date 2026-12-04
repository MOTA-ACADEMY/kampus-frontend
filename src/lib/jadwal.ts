/** Helper jadwal kuliah (dipakai UI & service tiruan). */

export const hariLabel = ['', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'] as const
export const hariSingkat = ['', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'] as const

export function toMinutes(hhmm: string) {
  const [h, m] = hhmm.split(':').map(Number)
  return (h ?? 0) * 60 + (m ?? 0)
}

interface Slot { hari?: number, mulai?: string, selesai?: string }

/** Dua jadwal bentrok bila di hari yang sama dan rentang jamnya beririsan. */
export function bentrok(a: Slot, b: Slot) {
  if (!a.hari || !b.hari || a.hari !== b.hari || !a.mulai || !a.selesai || !b.mulai || !b.selesai)
    return false
  return toMinutes(a.mulai) < toMinutes(b.selesai) && toMinutes(b.mulai) < toMinutes(a.selesai)
}

export function formatSlot(s: Slot) {
  if (!s.hari || !s.mulai)
    return 'Tanpa jadwal tatap muka'
  return `${hariLabel[s.hari]}, ${s.mulai}–${s.selesai}`
}
