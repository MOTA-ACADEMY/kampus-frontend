import type { MasterRecord } from '@/types/master'
import type { KelasKuliah, KelasKuliahView, Krs, KhsSemester, RingkasanAkademik } from '@/types/perkuliahan'
import { tanggalLokal } from '@/lib/format'
import { mockNilai, seedKelas, seedKrs, semesterKe } from '@/mocks/akademik/perkuliahan'
import { loadDemo, saveDemo } from '@/mocks/demo-store'
import { ApiError } from '../http'
import { mockTable } from './master.service'

/*
 * "Database" tiruan modul perkuliahan (kelas kuliah, KRS) + helper bersama
 * untuk kelas.service, krs.service, khs.service, dan dashboard.service.
 * Hanya dipakai saat VITE_USE_MOCK = true.
 */

const str = (v: unknown) => (v === undefined || v === null ? '' : String(v))
export const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v))

interface PerkuliahanDb {
  kelas: KelasKuliah[]
  krs: Krs[]
  /** Mode demo: pengisian KRS dibuka walau di luar jadwal kalender akademik */
  krsDibukaDemo: boolean
}

const DEMO_KEY = 'akademik.perkuliahan'

export function periodeAktif(): MasterRecord {
  const p = mockTable('periode').find(r => r.aktif)
  if (!p)
    throw new ApiError('Belum ada periode akademik yang aktif.', 409, 'NO_ACTIVE_PERIOD')
  return p
}

export const db: PerkuliahanDb = loadDemo<PerkuliahanDb>(DEMO_KEY, () => {
  const periode = periodeAktif()
  const kelas = seedKelas(mockTable, periode)
  return { kelas, krs: seedKrs(mockTable, periode, kelas), krsDibukaDemo: false }
})
export const persist = () => saveDemo(DEMO_KEY, db)

const byId = (entity: string) => new Map(mockTable(entity).map(r => [r.id, r]))

/** Jumlah mahasiswa terdaftar di kelas (KRS diajukan/disetujui). */
export function hitungTerisi(kecualiMahasiswaId?: string) {
  const map = new Map<string, number>()
  for (const krs of db.krs) {
    if (krs.mahasiswaId === kecualiMahasiswaId || (krs.status !== 'diajukan' && krs.status !== 'disetujui'))
      continue
    for (const id of krs.kelasIds)
      map.set(id, (map.get(id) ?? 0) + 1)
  }
  return map
}

export function toView(list: KelasKuliah[], terisi = hitungTerisi()): KelasKuliahView[] {
  const mk = byId('mata-kuliah')
  const dosen = byId('dosen')
  const ruang = byId('ruang')
  const prodi = byId('prodi')
  return list.map((k) => {
    const m = mk.get(k.mataKuliahId)
    return {
      ...clone(k),
      kodeMk: str(m?.kode),
      namaMk: str(m?.nama) || '(mata kuliah dihapus)',
      sks: Number(m?.sks ?? 0),
      semester: Number(m?.semester ?? 0),
      sifat: str(m?.sifat),
      jenis: str(m?.jenis),
      prodi: str(prodi.get(k.prodiId)?.nama),
      dosen: k.dosenIds.map(id => str(dosen.get(id)?.nama)).filter(Boolean),
      ruang: k.ruangId ? str(ruang.get(k.ruangId)?.kode) : undefined,
      terisi: terisi.get(k.id) ?? 0,
    }
  })
}

export function mahasiswaByNim(nim: string) {
  const m = mockTable('mahasiswa').find(r => r.nim === nim)
  if (!m)
    throw new ApiError('Data mahasiswa untuk akun ini tidak ditemukan.', 404)
  return m
}

export function dosenByUsername(username: string) {
  const d = mockTable('dosen').find(r => r.nip === username || r.nidn === username)
  if (!d)
    throw new ApiError('Data dosen untuk akun ini tidak ditemukan.', 404)
  return d
}

// ---------- nilai & ringkasan (cache per periode aktif) ----------
const nilaiCache = new Map<string, KhsSemester[]>()

export function khsMahasiswa(mhs: MasterRecord): KhsSemester[] {
  const periode = periodeAktif()
  const key = `${mhs.id}-${periode.kode}`
  if (!nilaiCache.has(key)) {
    let bobotKum = 0
    let sksKum = 0
    const rows = mockNilai(mhs, str(periode.kode), mockTable).map((s) => {
      const sks = s.nilai.reduce((a, n) => a + n.sks, 0)
      const mutu = s.nilai.reduce((a, n) => a + n.sks * n.bobot, 0)
      bobotKum += mutu
      sksKum += sks
      return {
        ...s,
        sks,
        ips: sks ? Math.round((mutu / sks) * 100) / 100 : null,
        sksKumulatif: sksKum,
        ipk: sksKum ? Math.round((bobotKum / sksKum) * 100) / 100 : null,
      } satisfies KhsSemester
    })
    nilaiCache.set(key, rows)
  }
  return nilaiCache.get(key)!
}

/** Nilai terbaik per MK (untuk prasyarat & transkrip). */
export function nilaiTerbaik(mhs: MasterRecord) {
  const best = new Map<string, KhsSemester['nilai'][number]>()
  for (const s of khsMahasiswa(mhs)) {
    for (const n of s.nilai) {
      const cur = best.get(n.mataKuliahId)
      if (!cur || n.bobot > cur.bobot)
        best.set(n.mataKuliahId, n)
    }
  }
  return best
}

export function maksSksDari(ips: number | null, semester: number) {
  if (semester <= 2 || ips === null)
    return 24
  const aturan = mockTable('beban-sks').find(b => ips >= Number(b.ipsMin) && ips <= Number(b.ipsMax))
  return Number(aturan?.maksSks ?? 24)
}

export function ringkasan(mhs: MasterRecord): RingkasanAkademik {
  const periode = periodeAktif()
  const khs = khsMahasiswa(mhs)
  const lastGraded = [...khs].reverse().find(s => s.ips !== null)
  const sem = semesterKe(Number(mhs.angkatan), str(periode.kode))
  const best = nilaiTerbaik(mhs)
  const sksLulus = [...best.values()].filter(n => n.lulus).reduce((a, n) => a + n.sks, 0)
  return {
    mahasiswaId: mhs.id,
    nim: str(mhs.nim),
    nama: str(mhs.nama),
    angkatan: Number(mhs.angkatan),
    prodiId: str(mhs.prodiId),
    prodi: str(byId('prodi').get(str(mhs.prodiId))?.nama),
    semesterKe: sem,
    dosenWali: str(byId('dosen').get(str(mhs.dosenWaliId))?.nama) || '—',
    ipk: lastGraded?.ipk ?? 0,
    ipsLalu: lastGraded?.ips ?? null,
    sksLulus,
    maksSks: maksSksDari(lastGraded?.ips ?? null, sem),
  }
}

export function krsAktif(mahasiswaId: string) {
  const periode = periodeAktif()
  return db.krs.find(k => k.mahasiswaId === mahasiswaId && k.periodeId === periode.id) ?? null
}

/** Masa pengisian KRS dari kalender akademik periode aktif. */
export function jendelaKrs() {
  const periode = periodeAktif()
  const kal = mockTable('kalender-akademik').filter(k => k.periodeId === periode.id && (k.kegiatan === 'Pengisian KRS' || k.kegiatan === 'Perubahan KRS'))
  const today = tanggalLokal()
  const mulai = kal.map(k => str(k.mulai)).sort()[0] ?? ''
  const selesai = kal.map(k => str(k.selesai)).sort().reverse()[0] ?? ''
  const bukaKalender = kal.some(k => today >= str(k.mulai) && today <= str(k.selesai))
  return { mulai, selesai, buka: bukaKalender || db.krsDibukaDemo, demoDibuka: !bukaKalender && db.krsDibukaDemo }
}
