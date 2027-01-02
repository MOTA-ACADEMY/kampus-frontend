import type { MasterRecord } from '@/types/master'
import type { KomponenKelas, LembarNilai } from '@/types/nilai'
import type { KelasKuliah, Krs } from '@/types/perkuliahan'
import { seeded } from './perkuliahan'

/*
 * Nilai awal kelas dosen demo: satu kelas lengkap (siap terbit), sisanya baru
 * sampai UTS. Kelas dosen lain bervariasi (belum, sebagian, sampai UTS) untuk halaman monitoring.
 */
const lengkap = ['tif502-a', 'tif503-a']
const sebagian = ['tif301-b', 'tif304-b', 'tif302-a', 'tif103-a']
const DOSEN_DEMO = ['dsn-04', 'dsn-05']

export function seedNilai(kelas: KelasKuliah[], krs: Krs[], komponen: KomponenKelas[], dosen: readonly MasterRecord[]): LembarNilai[] {
  return kelas.flatMap((k, urut): LembarNilai[] => {
    const penuh = lengkap.some(x => k.id.endsWith(x))
    const dicicil = sebagian.some(x => k.id.endsWith(x))
    // 0 = belum diisi, 1 = baru kehadiran & tugas, 2–3 = sampai UTS
    const tahap = penuh || dicicil ? 2 : k.dosenIds.some(id => DOSEN_DEMO.includes(id)) ? 0 : urut % 4
    if (!tahap)
      return []
    const peserta = krs.filter(r => r.status === 'disetujui' && r.kelasIds.includes(k.id))
    if (!peserta.length)
      return []
    const nilai: LembarNilai['nilai'] = {}
    peserta.forEach((r, i) => {
      const rand = seeded((i + 1) * 7919 + k.id.length * 31)
      const dasar = 62 + rand() * 28
      nilai[r.mahasiswaId] = Object.fromEntries(komponen
        .filter(c => penuh || (c.kode !== 'UAS' && (tahap > 1 || c.kode !== 'UTS')))
        .map(c => [c.id, c.kode === 'HDR'
          ? Math.round(80 + rand() * 20)
          : Math.round(Math.min(98, Math.max(35, dasar + (rand() - 0.5) * 18)))]))
    })
    const oleh = String(dosen.find(d => d.id === k.dosenIds[0])?.nama ?? 'Dosen')
    return [{ kelasId: k.id, komponen: komponen.map(c => ({ ...c })), nilai, status: 'draft', hasil: {}, riwayat: [{ waktu: penuh || dicicil ? '2026-12-22T14:10:00' : `2026-${tahap > 1 ? '12' : '11'}-${String(3 + urut * 5 % 25).padStart(2, '0')}T${String(8 + urut % 8).padStart(2, '0')}:20:00`, oleh, aksi: 'Menyimpan draf nilai' }] }]
  })
}
