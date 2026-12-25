import { bentrok } from '@/lib/jadwal'
import { UJIAN_TA } from '@/types/ta'
import { ApiError } from '../http'
import { db as kpDb } from './kp.mock'
import { mockTable } from './master.service'
import { db as perkuliahan, periodeAktif } from './perkuliahan.mock'
import { db as taDb } from './ta.mock'

/*
 * Cek bentrok jadwal seminar KP & ujian Tugas Akhir (ruang dan dosen dipakai bersama).
 * Dibandingkan dengan: seminar KP lain, ujian TA lain, dan kelas kuliah mingguan
 * selama periode aktif. Menolak dengan 409 CONFLICT.
 */

interface Slot {
  id: string
  tanggal: string
  mulai: string
  selesai: string
  ruangId: string
  /** Penguji + pembimbing: semuanya hadir */
  dosenIds: string[]
}

function slotTerjadwal(): Slot[] {
  const slots: Slot[] = []
  for (const kp of kpDb.kp) {
    const j = kp.seminar.jadwal
    if (j && kp.seminar.status === 'dijadwalkan')
      slots.push({ id: kp.id, ...j, dosenIds: [...j.pengujiIds, ...(kp.pembimbingId ? [kp.pembimbingId] : [])] })
  }
  for (const ta of taDb.ta) {
    for (const jenis of UJIAN_TA) {
      const u = ta.ujian[jenis]
      if (u.jadwal && u.status === 'dijadwalkan')
        slots.push({ id: ta.id, ...u.jadwal, dosenIds: [...u.jadwal.pengujiIds, ...ta.pembimbingIds] })
    }
  }
  return slots
}

/** `kecuali` = id KP/TA yang sedang dijadwalkan (jadwal lamanya diabaikan). */
export function cekBentrokUjian(baru: Omit<Slot, 'id'> & { kecuali: string }) {
  const nama = (entity: string, id: string, field: string) => String(mockTable(entity).find(r => r.id === id)?.[field] ?? '')
  const ruang = nama('ruang', baru.ruangId, 'kode')
  const jam = { mulai: baru.mulai, selesai: baru.selesai }

  for (const s of slotTerjadwal()) {
    if (s.id === baru.kecuali || s.tanggal !== baru.tanggal || !bentrok({ hari: 1, ...jam }, { hari: 1, mulai: s.mulai, selesai: s.selesai }))
      continue
    if (s.ruangId === baru.ruangId)
      throw new ApiError(`Ruang ${ruang} sudah dipakai seminar/ujian lain pada ${s.mulai}–${s.selesai}.`, 409, 'CONFLICT')
    const dosen = baru.dosenIds.find(id => s.dosenIds.includes(id))
    if (dosen)
      throw new ApiError(`${nama('dosen', dosen, 'nama')} sudah terjadwal di seminar/ujian lain pada ${s.mulai}–${s.selesai}.`, 409, 'CONFLICT')
  }

  const periode = periodeAktif()
  if (baru.tanggal < String(periode.mulai) || baru.tanggal > String(periode.selesai))
    return
  const hari = new Date(`${baru.tanggal}T00:00:00`).getDay() // 0 = Minggu, tidak ada kelas
  for (const k of perkuliahan.kelas) {
    if (!bentrok(k, { hari, ...jam }))
      continue
    const kelas = `${nama('mata-kuliah', k.mataKuliahId, 'nama')} kelas ${k.nama}`
    if (k.ruangId === baru.ruangId)
      throw new ApiError(`Ruang ${ruang} dipakai kuliah ${kelas} pada jam itu.`, 409, 'CONFLICT')
    const dosen = baru.dosenIds.find(id => k.dosenIds.includes(id))
    if (dosen)
      throw new ApiError(`${nama('dosen', dosen, 'nama')} sedang mengajar ${kelas} pada jam itu.`, 409, 'CONFLICT')
  }
}
