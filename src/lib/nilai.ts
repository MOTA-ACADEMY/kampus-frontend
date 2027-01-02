import type { HasilNilai, KelasNilaiRow, KomponenKelas, SkalaNilai } from '@/types/nilai'

/*
 * Perhitungan nilai akhir kelas. Dipakai halaman lembar nilai (pratinjau langsung)
 * dan service; backend wajib menghitung ulang dengan aturan yang sama.
 */

/** Komponen berbobot 0 dianggap tidak dipakai di kelas. */
export const komponenDipakai = (komponen: KomponenKelas[]) => komponen.filter(k => k.bobot > 0)
export const totalBobot = (komponen: KomponenKelas[]) => komponen.reduce((s, k) => s + k.bobot, 0)

/** Nilai akhir (1 desimal), atau null bila ada komponen yang belum terisi. */
export function hitungAkhir(nilai: Record<string, number | undefined>, komponen: KomponenKelas[]): number | null {
  const dipakai = komponenDipakai(komponen)
  if (!dipakai.length || dipakai.some(k => nilai[k.id] === undefined))
    return null
  const jumlah = dipakai.reduce((s, k) => s + nilai[k.id]! * k.bobot, 0) / 100
  return Math.round((jumlah + 1e-9) * 10) / 10
}

/** Konversi ke huruf memakai batas bawah skala, jadi tidak ada celah antar rentang. */
export function konversiNilai(angka: number, skala: SkalaNilai[]): HasilNilai {
  const urut = [...skala].sort((a, b) => b.nilaiMin - a.nilaiMin)
  const s = urut.find(x => angka >= x.nilaiMin) ?? urut[urut.length - 1]
  return { angka, huruf: s?.huruf ?? '—', bobot: s?.bobot ?? 0, lulus: !!s?.lulus }
}

export type StatusKelasNilai = 'belum' | 'draft' | 'siap' | 'terbit' | 'otomatis' | 'kosong'

/** Status penilaian satu kelas untuk ditampilkan (Input Nilai & Monitoring). */
export function statusKelasNilai(r: Pick<KelasNilaiRow, 'sumber' | 'status' | 'peserta' | 'lengkap'>): StatusKelasNilai {
  if (!r.peserta)
    return 'kosong'
  if (r.sumber !== 'dosen')
    return 'otomatis'
  if (r.status === 'terbit')
    return 'terbit'
  return r.lengkap === r.peserta ? 'siap' : r.status
}
