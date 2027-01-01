import type { Hari, KelasKuliah, Krs, KrsStatus, NilaiMk } from '@/types/perkuliahan'
import type { MasterRecord } from '@/types/master'
import { bentrok } from '@/lib/jadwal'

/*
 * Generator data perkuliahan tiruan: kelas kuliah periode aktif, KRS mahasiswa,
 * dan nilai (KHS) semester-semester sebelumnya. Deterministik (hasil selalu sama)
 * dan dibangun dari master data, jadi konsisten dengan prodi/MK/dosen/ruang yang ada.
 * Nanti diganti endpoint backend.
 */

export type Tables = (entity: string) => readonly MasterRecord[]

function hash(text: string) {
  let h = 2166136261
  for (const ch of text) {
    h ^= ch.charCodeAt(0)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}
export function seeded(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296
  }
}
const str = (v: unknown) => (v === undefined || v === null ? '' : String(v))

/** Akun demo mahasiswa: KRS belum diisi (untuk alur presentasi) & KP belum diambil. */
export const DEMO_NIM = '2023010045'
/** Mahasiswa yang sudah lulus di yudisium sebelumnya (statusnya Lulus sejak data awal). */
export const LULUSAN_AWAL = ['2022010002', '2022010004', '2022020004', '2022030001', '2022030002', '2022040003', '2022050002', '2022060001', '2022060002', '2022080002']
/** Tugas Akhir selesai semester ini: calon peserta yudisium. Yang pertama punya akun demo. */
export const DEMO_NIM_AKHIR = '2022010003'
export const CALON_LULUS = [DEMO_NIM_AKHIR, '2022010005', '2022010006']
/** Kelasnya dijadwalkan setelah MK lain supaya jadwal & pengampu skenario demo tidak berubah. */
const dijadwalkanTerakhir = new Set(['tif507', 'tif508', 'tif607', 'tif608', 'tif609', 'tif610', 'tif704', 'tif705', 'tif706', 'tif707', 'tif708', 'tif709', 'tif802'].map(k => `mk-${k}`))
const ditunda: Record<string, string[]> = { [DEMO_NIM]: ['mk-tif601'] }

/** Semester ke-berapa mahasiswa pada periode (kode mis. "20261"). */
export function semesterKe(angkatan: number, periodeKode: string) {
  const tahun = Number(periodeKode.slice(0, 4))
  const sem = Number(periodeKode.slice(4))
  return (tahun - angkatan) * 2 + (sem === 2 ? 2 : 1)
}

const tanpaJadwal = (mk: MasterRecord) => ['Lapangan', 'Tugas Akhir'].includes(str(mk.jenis))

/** MK yang ditawarkan pada semester ganjil/genap: semester paket sesuai + pilihan + KP/KKN/TA. */
export function mkDitawarkan(mk: MasterRecord, ganjil: boolean) {
  return (Number(mk.semester) % 2 === 1) === ganjil || mk.sifat === 'Pilihan' || tanpaJadwal(mk)
}

// ===================================================================
// KELAS KULIAH
// ===================================================================
export function seedKelas(t: Tables, periode: MasterRecord): KelasKuliah[] {
  const ganjil = str(periode.semester) !== 'Genap'
  const kurikulumAktif = new Set(t('kurikulum').filter(k => k.aktif).map(k => k.id))
  const ruangKelas = t('ruang').filter(r => r.kondisi !== 'Perbaikan' && (r.jenis === 'Kelas' || r.jenis === 'Ruang Seminar'))
  const ruangLab = t('ruang').filter(r => r.kondisi !== 'Perbaikan' && r.jenis === 'Laboratorium')
  const sesi = t('sesi-kuliah').filter(s => s.kelasProgramId === 'kp-pagi')
  const result: KelasKuliah[] = []
  const placed: { hari: Hari, mulai: string, selesai: string, ruangId: string, dosenIds: string[], grup: string[] }[] = []

  for (const prodi of t('prodi')) {
    const dosen = t('dosen').filter(d => d.prodiId === prodi.id && d.status === 'Aktif')
    if (!dosen.length)
      continue
    const mks = t('mata-kuliah')
      .filter(mk => mk.prodiId === prodi.id && kurikulumAktif.has(str(mk.kurikulumId)) && mkDitawarkan(mk, ganjil))
      .sort((a, b) => Number(dijadwalkanTerakhir.has(a.id)) - Number(dijadwalkanTerakhir.has(b.id)) || Number(a.semester) - Number(b.semester))
    let d = 0
    for (const mk of mks) {
      const jumlahKelas = prodi.id === 'prodi-ti' && Number(mk.semester) <= 3 && mk.sifat === 'Wajib' ? 2 : 1
      for (let k = 0; k < jumlahKelas; k++) {
        const nama = String.fromCharCode(65 + k)
        const base: KelasKuliah = {
          id: `kls-${periode.kode}-${str(mk.kode).toLowerCase()}-${nama.toLowerCase()}`,
          periodeId: periode.id,
          prodiId: prodi.id,
          mataKuliahId: mk.id,
          nama,
          dosenIds: [],
          kelasProgramId: 'kp-pagi',
          kuota: tanpaJadwal(mk) ? 60 : 40,
        }
        if (tanpaJadwal(mk)) {
          base.dosenIds = [dosen[d++ % dosen.length]!.id]
          result.push(base)
          continue
        }
        // Cari slot pertama yang tidak bentrok: ruang, dosen, dan kelompok semester-kelas.
        // MK pilihan juga dijaga tidak bentrok dengan kelas semester akhir (yang biasa mengambilnya).
        const grup = [`${prodi.id}-${mk.semester}-${nama}`]
        if (mk.sifat === 'Pilihan')
          grup.push(`${prodi.id}-7-A`, `${prodi.id}-7-B`, `${prodi.id}-pilihan`)
        else if (Number(mk.semester) === 7)
          grup.push(`${prodi.id}-pilihan`)
        const ruangPool = Number(mk.sksPraktik) > 0 && ruangLab.length ? ruangLab : ruangKelas
        const start = hash(`${mk.id}${nama}`) % 20
        let done = false
        for (let i = 0; i < 20 && !done; i++) {
          const idx = (start + i) % 20
          const hari = (Math.floor(idx / sesi.length) % 5 + 1) as Hari
          const s = sesi[idx % sesi.length]!
          const slot = { hari, mulai: str(s.mulai), selesai: str(s.selesai) }
          if (placed.some(p => p.grup.some(g => grup.includes(g)) && bentrok(p, slot)))
            continue
          const dsn = [...dosen.slice(d % dosen.length), ...dosen.slice(0, d % dosen.length)]
            .find(x => !placed.some(p => p.dosenIds.includes(x.id) && bentrok(p, slot)))
          const ruang = ruangPool.find(r => !placed.some(p => p.ruangId === r.id && bentrok(p, slot)))
          if (!dsn || !ruang)
            continue
          d++
          Object.assign(base, slot, { ruangId: ruang.id, dosenIds: [dsn.id] })
          placed.push({ ...slot, ruangId: ruang.id, dosenIds: [dsn.id], grup })
          done = true
        }
        result.push(base)
      }
    }
  }
  return result
}

// ===================================================================
// NILAI / KHS
// ===================================================================
function konversi(angka: number, skala: readonly MasterRecord[]) {
  const s = skala.find(x => angka >= Number(x.nilaiMin) && angka <= Number(x.nilaiMax)) ?? skala[skala.length - 1]
  return { huruf: str(s?.huruf), bobot: Number(s?.bobot ?? 0), lulus: !!s?.lulus }
}

export interface SemesterNilai {
  semesterKe: number
  periodeKode: string
  periodeNama: string
  status: 'Aktif' | 'Cuti'
  nilai: NilaiMk[]
}

/** Riwayat nilai semester-semester yang sudah selesai (sebelum periode aktif). */
export function mockNilai(mhs: MasterRecord, periodeAktifKode: string, t: Tables): SemesterNilai[] {
  const nim = str(mhs.nim)
  const rand = seeded(hash(`nilai${nim}`))
  const base = nim === DEMO_NIM ? 3.35 : 2.55 + rand() * 1.2
  const total = semesterKe(Number(mhs.angkatan), periodeAktifKode) - 1
  const kurikulumAktif = new Set(t('kurikulum').filter(k => k.aktif && k.prodiId === mhs.prodiId).map(k => k.id))
  // Nilai Tugas Akhir hanya dari modul TA, kecuali yang sudah lulus sebelum semester ini
  const lulus = LULUSAN_AWAL.includes(nim)
  const mks = t('mata-kuliah').filter(mk => kurikulumAktif.has(str(mk.kurikulumId)) && (lulus || mk.jenis !== 'Tugas Akhir'))
  const skala = [...t('skala-nilai')].sort((a, b) => Number(b.bobot) - Number(a.bobot))
  const skip = new Set(ditunda[nim] ?? [])
  const rows: SemesterNilai[] = []

  for (let i = 0; i < total; i++) {
    const tahun = Number(mhs.angkatan) + Math.floor(i / 2)
    const ganjil = i % 2 === 0
    const sem = i + 1
    const row: SemesterNilai = {
      semesterKe: sem,
      periodeKode: `${tahun}${ganjil ? 1 : 2}`,
      periodeNama: `${ganjil ? 'Ganjil' : 'Genap'} ${tahun}/${tahun + 1}`,
      status: 'Aktif',
      nilai: [],
    }
    if (nim !== DEMO_NIM && sem > 2 && rand() < 0.04 && !lulus) {
      row.status = 'Cuti'
      rows.push(row)
      continue
    }
    const wajib = mks.filter(mk => Number(mk.semester) === sem && mk.sifat === 'Wajib' && !skip.has(mk.id))
    const pilihan = mks.filter(mk => Number(mk.semester) === sem && mk.sifat === 'Pilihan' && !skip.has(mk.id))
    const ambil = [...wajib, ...(pilihan.length ? [pilihan[Math.floor(rand() * pilihan.length)]!] : [])]
    for (const mk of ambil) {
      // Nilai angka di sekitar kemampuan dasar mahasiswa
      const mean = 50 + (base - 2) * 22
      const angka = Math.round(Math.min(98, Math.max(30, mean + (rand() - 0.5) * 26)) * 10) / 10
      const k = konversi(angka, skala)
      row.nilai.push({
        mataKuliahId: mk.id,
        kode: str(mk.kode),
        nama: str(mk.nama),
        sks: Number(mk.sks),
        semester: Number(mk.semester),
        nilaiAngka: angka,
        ...k,
      })
    }
    rows.push(row)
  }
  return rows
}

// ===================================================================
// KRS
// ===================================================================
/** Status KRS awal mahasiswa (tiruan). Akun demo selalu belum mengisi. */
function statusAwal(nim: string): KrsStatus | null {
  if (nim === DEMO_NIM)
    return null
  if (CALON_LULUS.includes(nim))
    return 'disetujui'
  const r = hash(`krs${nim}`) % 100
  return r < 76 ? 'disetujui' : r < 92 ? 'diajukan' : r < 95 ? 'draft' : null
}

export function seedKrs(t: Tables, periode: MasterRecord, kelas: KelasKuliah[]): Krs[] {
  const status = new Map(t('status-mahasiswa').map(s => [s.id, s]))
  const result: Krs[] = []
  for (const mhs of t('mahasiswa')) {
    if (!status.get(str(mhs.statusId))?.bolehKrs)
      continue
    const st = statusAwal(str(mhs.nim))
    if (!st)
      continue
    const sem = semesterKe(Number(mhs.angkatan), str(periode.kode))
    const nama = hash(str(mhs.nim)) % 2 === 0 ? 'A' : 'B'
    const mkById = new Map(t('mata-kuliah').map(m => [m.id, m]))
    const pilih: KelasKuliah[] = []
    // Ambil kelas semester paketnya (TA bila sudah semester akhir)
    const kandidat = kelas.filter((k) => {
      const mk = mkById.get(k.mataKuliahId)
      if (!mk || k.prodiId !== mhs.prodiId || mk.sifat !== 'Wajib')
        return false
      return Number(mk.semester) === sem || (sem >= 8 && mk.jenis === 'Tugas Akhir')
    })
    for (const k of kandidat) {
      if (pilih.some(p => p.mataKuliahId === k.mataKuliahId))
        continue
      const sama = kandidat.find(x => x.mataKuliahId === k.mataKuliahId && x.nama === nama) ?? k
      if (!pilih.some(p => bentrok(p, sama)))
        pilih.push(sama)
    }
    if (!pilih.length)
      continue
    const waktu = `${str(periode.mulai).slice(0, 4)}-08-${String(18 + (hash(str(mhs.nim)) % 9)).padStart(2, '0')}T09:${String(hash(str(mhs.id)) % 60).padStart(2, '0')}:00`
    const riwayat: Krs['riwayat'] = [{ status: 'draft', waktu, oleh: str(mhs.nama) }]
    if (st !== 'draft')
      riwayat.push({ status: 'diajukan', waktu, oleh: str(mhs.nama) })
    if (st === 'disetujui')
      riwayat.push({ status: 'disetujui', waktu: waktu.replace('T09', 'T15'), oleh: 'Dosen wali' })
    result.push({
      id: `krs-${periode.kode}-${mhs.nim}`,
      mahasiswaId: mhs.id,
      periodeId: periode.id,
      kelasIds: pilih.map(p => p.id),
      status: st,
      riwayat,
    })
  }
  return result
}
