import { formatTanggal, tanggalLokal } from '@/lib/format'

export interface RekapBaris<K extends string> {
  key: string
  label: string
  sub?: string
  total: number
  jumlah: Record<K, number>
}

/**
 * Hitung jumlah per kelompok. `kelompok` boleh mengembalikan beberapa kelompok
 * (kelas dengan dua pengampu ikut terhitung di keduanya). Urut dari `dahulukan` terbanyak.
 */
export function buatRekap<T, K extends string>(
  items: T[],
  kelompok: (item: T) => { key: string, label: string, sub?: string }[],
  kolom: readonly K[],
  nilai: (item: T) => K,
  dahulukan: K[],
): RekapBaris<K>[] {
  const map = new Map<string, RekapBaris<K>>()
  for (const item of items) {
    for (const g of kelompok(item)) {
      const b = map.get(g.key) ?? { ...g, total: 0, jumlah: Object.fromEntries(kolom.map(k => [k, 0])) as Record<K, number> }
      b.total++
      b.jumlah[nilai(item)]++
      map.set(g.key, b)
    }
  }
  return [...map.values()].sort((a, b) => dahulukan.reduce((s, k) => s || b.jumlah[k] - a.jumlah[k], 0) || a.label.localeCompare(b.label))
}

/** "berakhir 25 Jan 2027 (3 hari lagi)", "dibuka mulai 11 Jan 2027", "berakhir 11 Sep 2026". */
export function keteranganJendela(j: { mulai: string, selesai: string, demoDibuka: boolean }) {
  const hariIni = tanggalLokal()
  if (j.demoDibuka)
    return 'dibuka (mode demo)'
  if (!j.mulai)
    return 'belum dijadwalkan di kalender akademik'
  if (hariIni < j.mulai)
    return `dibuka mulai ${formatTanggal(j.mulai)}, berakhir ${formatTanggal(j.selesai)}`
  if (hariIni > j.selesai)
    return `sudah berakhir ${formatTanggal(j.selesai)}`
  const sisa = Math.round((Date.parse(j.selesai) - Date.parse(hariIni)) / 864e5)
  return `berakhir ${formatTanggal(j.selesai)} (${sisa ? `${sisa} hari lagi` : 'hari ini'})`
}
