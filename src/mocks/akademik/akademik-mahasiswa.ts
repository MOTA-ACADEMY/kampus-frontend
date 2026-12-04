import type { JadwalItem, RiwayatSemester } from '@/types/akademik'
import type { MasterRecord } from '@/types/master'

/*
 * Generator data akademik tiruan per mahasiswa (riwayat semester, KRS, jadwal).
 * Deterministik dari NIM, jadi hasilnya selalu sama setiap kali dibuka.
 * Nanti diganti endpoint backend /akademik/mahasiswa/:nim/...
 */

function hash(text: string) {
  let h = 2166136261
  for (const ch of text) {
    h ^= ch.charCodeAt(0)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}
function seeded(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296
  }
}
const round2 = (n: number) => Math.round(n * 100) / 100

/** Mata kuliah yang diambil mahasiswa tertentu semester ini (override khusus akun demo). */
const krsOverride: Record<string, string[]> = {
  '2023010045': ['mk-tif601', 'mk-tif604', 'mk-tif605', 'mk-tif701', 'mk-tif702', 'mk-tif703'],
}

/** Status KRS periode aktif tiap mahasiswa (tiruan). */
export function mockKrsStatus(nim: string): 'Disetujui' | 'Menunggu persetujuan' | 'Belum diisi' {
  if (nim === '2023010045')
    return 'Disetujui'
  const r = hash(`krs${nim}`) % 100
  return r < 78 ? 'Disetujui' : r < 92 ? 'Menunggu persetujuan' : 'Belum diisi'
}

/** Semester ke-berapa mahasiswa pada periode aktif (kode mis. "20261"). */
export function semesterKe(angkatan: number, periodeKode: string) {
  const tahun = Number(periodeKode.slice(0, 4))
  const sem = Number(periodeKode.slice(4))
  return (tahun - angkatan) * 2 + (sem === 2 ? 2 : 1)
}

export function mockRiwayat(mhs: MasterRecord, periodeKode: string): RiwayatSemester[] {
  const rand = seeded(hash(String(mhs.nim)))
  const base = String(mhs.nim) === '2023010045' ? 3.35 : 2.6 + rand() * 1.15
  const total = semesterKe(Number(mhs.angkatan), periodeKode) - 1
  const rows: RiwayatSemester[] = []
  let bobotKum = 0
  let sksKum = 0
  for (let i = 0; i < total; i++) {
    const tahun = Number(mhs.angkatan) + Math.floor(i / 2)
    const ganjil = i % 2 === 0
    const kode = `${tahun}${ganjil ? 1 : 2}`
    const nama = `${ganjil ? 'Ganjil' : 'Genap'} ${tahun}/${tahun + 1}`
    const cuti = String(mhs.nim) !== '2023010045' && i > 1 && rand() < 0.04
    if (cuti) {
      rows.push({ periodeKode: kode, periodeNama: nama, semesterKe: i + 1, status: 'Cuti', sks: 0, ips: null, ipk: sksKum ? round2(bobotKum / sksKum) : null })
      continue
    }
    const sks = i < 2 ? 20 : 18 + Math.floor(rand() * 4) * 2
    const ips = round2(Math.min(4, Math.max(1.8, base + (rand() - 0.45) * 0.6 + i * 0.03)))
    bobotKum += ips * sks
    sksKum += sks
    rows.push({ periodeKode: kode, periodeNama: nama, semesterKe: i + 1, status: 'Aktif', sks, ips, ipk: round2(bobotKum / sksKum) })
  }
  return rows
}

const hariKuliah = [1, 2, 3, 4, 5]

export function mockJadwal(
  mhs: MasterRecord,
  semester: number,
  mataKuliah: readonly MasterRecord[],
  ruang: readonly MasterRecord[],
  sesi: readonly MasterRecord[],
  dosen: readonly MasterRecord[],
): JadwalItem[] {
  const rand = seeded(hash(`jadwal${mhs.nim}`))
  const override = krsOverride[String(mhs.nim)]
  const mkList = override
    ? mataKuliah.filter(mk => override.includes(mk.id))
    : mataKuliah.filter(mk => mk.prodiId === mhs.prodiId && mk.semester === Math.min(semester, 8) && !String(mk.kurikulumId).endsWith('2020'))
  const sesiPagi = sesi.filter(s => s.kelasProgramId === 'kp-pagi')
  const ruangKelas = ruang.filter(r => r.jenis !== 'Aula' && r.kondisi !== 'Perbaikan')
  const dosenProdi = dosen.filter(d => d.prodiId === mhs.prodiId && d.status === 'Aktif')

  return mkList.map((mk, i) => {
    const s = sesiPagi[(i * 3) % sesiPagi.length]!
    return {
      hari: hariKuliah[i % hariKuliah.length]!,
      mulai: String(s.mulai),
      selesai: String(s.selesai),
      kodeMk: String(mk.kode),
      namaMk: String(mk.nama),
      sks: Number(mk.sks),
      ruang: String(ruangKelas[Math.floor(rand() * ruangKelas.length)]?.kode ?? '-'),
      dosen: String((dosenProdi[Math.floor(rand() * dosenProdi.length)] ?? dosen[0])?.nama ?? '-'),
      kelas: String.fromCharCode(65 + Math.floor(rand() * 2)),
    }
  }).sort((a, b) => a.hari - b.hari || a.mulai.localeCompare(b.mulai))
}
