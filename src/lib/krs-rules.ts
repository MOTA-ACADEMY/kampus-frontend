import type { KelasKuliahView, KrsIssue } from '@/types/perkuliahan'
import { bentrok, formatSlot } from './jadwal'

/*
 * Aturan validasi rencana studi (KRS). Fungsi murni: dipakai UI untuk
 * peringatan langsung saat memilih kelas, dan service (nanti backend) saat menyimpan.
 */

export interface KrsRuleInput {
  kelas: KelasKuliahView[]
  maksSks: number
  /** Alasan MK tidak boleh diambil (prasyarat belum lulus, dsb.), per mataKuliahId */
  terkunci?: Record<string, string>
  /** Kelas yang sudah dihitung atas nama mahasiswa ini (tidak dianggap penuh) */
  sudahTerdaftar?: Set<string>
}

export function totalSks(kelas: KelasKuliahView[]) {
  return kelas.reduce((s, k) => s + k.sks, 0)
}

export function cekRencana({ kelas, maksSks, terkunci = {}, sudahTerdaftar = new Set() }: KrsRuleInput): KrsIssue[] {
  const issues: KrsIssue[] = []
  const sks = totalSks(kelas)
  if (sks > maksSks)
    issues.push({ level: 'error', pesan: `Total ${sks} SKS melebihi batas ${maksSks} SKS.` })

  const seen = new Map<string, KelasKuliahView>()
  for (const k of kelas) {
    const dobel = seen.get(k.mataKuliahId)
    if (dobel)
      issues.push({ level: 'error', kelasId: k.id, pesan: `${k.namaMk} diambil lebih dari satu kelas.` })
    seen.set(k.mataKuliahId, k)

    if (terkunci[k.mataKuliahId])
      issues.push({ level: 'error', kelasId: k.id, pesan: `${k.namaMk}: ${terkunci[k.mataKuliahId]}` })

    if (k.terisi >= k.kuota && !sudahTerdaftar.has(k.id))
      issues.push({ level: 'error', kelasId: k.id, pesan: `${k.namaMk} kelas ${k.nama} sudah penuh (${k.kuota} kursi).` })
  }

  for (let i = 0; i < kelas.length; i++) {
    for (let j = i + 1; j < kelas.length; j++) {
      const a = kelas[i]!
      const b = kelas[j]!
      if (bentrok(a, b))
        issues.push({ level: 'error', kelasId: b.id, pesan: `Jadwal ${a.namaMk} dan ${b.namaMk} bentrok (${formatSlot(a)}).` })
    }
  }

  if (sks > 0 && sks < 12)
    issues.push({ level: 'warning', pesan: `Total ${sks} SKS. Pastikan sesuai rencana studi Anda bersama dosen wali.` })
  return issues
}
