import type { MasterRecord } from '@/types/master'
import type { KomponenKelas, LembarNilai } from '@/types/nilai'
import type { KelasKuliah, Krs } from '@/types/perkuliahan'
import { seeded } from './perkuliahan'

/*
 * Nilai awal kelas dosen demo: satu kelas lengkap (siap terbit), sisanya baru
 * sampai UTS. Kelas lain belum diisi.
 */
const lengkap = ['tif502-a', 'tif503-a']
const sebagian = ['tif301-b', 'tif304-b', 'tif302-a', 'tif103-a']

export function seedNilai(kelas: KelasKuliah[], krs: Krs[], komponen: KomponenKelas[], dosen: readonly MasterRecord[]): LembarNilai[] {
  return kelas.flatMap((k): LembarNilai[] => {
    const penuh = lengkap.some(x => k.id.endsWith(x))
    if (!penuh && !sebagian.some(x => k.id.endsWith(x)))
      return []
    const peserta = krs.filter(r => r.status === 'disetujui' && r.kelasIds.includes(k.id))
    const nilai: LembarNilai['nilai'] = {}
    peserta.forEach((r, i) => {
      const rand = seeded((i + 1) * 7919 + k.id.length * 31)
      const dasar = 62 + rand() * 28
      nilai[r.mahasiswaId] = Object.fromEntries(komponen
        .filter(c => penuh || c.kode !== 'UAS')
        .map(c => [c.id, c.kode === 'HDR'
          ? Math.round(80 + rand() * 20)
          : Math.round(Math.min(98, Math.max(35, dasar + (rand() - 0.5) * 18)))]))
    })
    const oleh = String(dosen.find(d => d.id === k.dosenIds[0])?.nama ?? 'Dosen')
    return [{ kelasId: k.id, komponen: komponen.map(c => ({ ...c })), nilai, status: 'draft', hasil: {}, riwayat: [{ waktu: '2026-12-22T14:10:00', oleh, aksi: 'Menyimpan draf nilai' }] }]
  })
}
