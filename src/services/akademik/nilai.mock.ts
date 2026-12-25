import type { MasterRecord } from '@/types/master'
import type { HasilNilai, JendelaNilai, KomponenKelas, LembarNilai, SkalaNilai, SumberNilai } from '@/types/nilai'
import type { KelasKuliah, KhsSemester, NilaiMk, RingkasanAkademik } from '@/types/perkuliahan'
import { tanggalLokal } from '@/lib/format'
import { konversiNilai } from '@/lib/nilai'
import { seedNilai } from '@/mocks/akademik/nilai'
import { semesterKe } from '@/mocks/akademik/perkuliahan'
import { loadDemo, saveDemo } from '@/mocks/demo-store'
import { db as kpDb } from './kp.mock'
import { mockTable } from './master.service'
import { khsMahasiswa, krsAktif, maksSksDari, nilaiTerbaik, periodeAktif, db as perkuliahan } from './perkuliahan.mock'
import { db as taDb } from './ta.mock'

/*
 * "Database" tiruan nilai periode berjalan + gabungannya dengan nilai semester lalu
 * (KHS, transkrip, ringkasan akademik). Hanya saat VITE_USE_MOCK = true.
 */

const str = (v: unknown) => (v === undefined || v === null ? '' : String(v))
const cari = (entity: string, id: unknown) => mockTable(entity).find(r => r.id === id)
const dua = (n: number) => Math.round(n * 100) / 100

export function komponenBawaan(): KomponenKelas[] {
  return mockTable('komponen-nilai').map(k => ({ id: k.id, kode: str(k.kode), nama: str(k.nama), bobot: Number(k.bobot ?? 0) }))
}
export function skalaNilai(): SkalaNilai[] {
  return mockTable('skala-nilai')
    .map(s => ({ huruf: str(s.huruf), bobot: Number(s.bobot), nilaiMin: Number(s.nilaiMin ?? 0), lulus: !!s.lulus }))
    .sort((a, b) => b.nilaiMin - a.nilaiMin)
}

const DEMO_KEY = 'akademik.nilai'
export const db = loadDemo<{ lembar: LembarNilai[], dibukaDemo: boolean }>(DEMO_KEY, () => ({
  lembar: seedNilai(perkuliahan.kelas, perkuliahan.krs, komponenBawaan(), mockTable('dosen')),
  dibukaDemo: false,
}))
export const persist = () => saveDemo(DEMO_KEY, db)

export function jendelaNilai(): JendelaNilai {
  const kal = mockTable('kalender-akademik').find(k => k.periodeId === periodeAktif().id && k.kegiatan === 'Input Nilai')
  const mulai = str(kal?.mulai)
  const selesai = str(kal?.selesai)
  const today = tanggalLokal()
  const buka = !!kal && today >= mulai && today <= selesai
  return { mulai, selesai, buka: buka || db.dibukaDemo, demoDibuka: !buka && db.dibukaDemo }
}

// =====================================================================
// Nilai per kelas
// =====================================================================

/** MK Kerja Praktek & Tugas Akhir dinilai lewat modulnya, bukan diisi dosen di sini. */
export function sumberNilai(kelas: KelasKuliah): SumberNilai {
  const mk = cari('mata-kuliah', kelas.mataKuliahId)
  return mk?.jenis === 'Tugas Akhir' ? 'ta' : /^kerja praktek$/i.test(str(mk?.nama)) ? 'kp' : 'dosen'
}

/** Nilai mahasiswa yang sudah terbit di sebuah kelas. */
export function hasilTerbit(kelas: KelasKuliah, mahasiswaId: string): HasilNilai | null {
  const sumber = sumberNilai(kelas)
  if (sumber === 'dosen') {
    const lembar = db.lembar.find(l => l.kelasId === kelas.id)
    return lembar?.status === 'terbit' ? lembar.hasil[mahasiswaId] ?? null : null
  }
  const selesai = (sumber === 'kp' ? kpDb.kp : taDb.ta).find(x => x.mahasiswaId === mahasiswaId && x.tahap === 'selesai')
  return selesai?.nilaiAkhir ? konversiNilai(selesai.nilaiAkhir.angka, skalaNilai()) : null
}

// =====================================================================
// Nilai mahasiswa termasuk periode berjalan
// =====================================================================

/** Semester berjalan dari KRS yang disetujui; null bila belum ada. */
export function khsBerjalan(mhs: MasterRecord): KhsSemester | null {
  const krs = krsAktif(mhs.id)
  if (krs?.status !== 'disetujui')
    return null
  const periode = periodeAktif()
  const nilai: NilaiMk[] = []
  const belumTerbit: NonNullable<KhsSemester['belumTerbit']> = []
  for (const k of perkuliahan.kelas.filter(x => krs.kelasIds.includes(x.id))) {
    const mk = cari('mata-kuliah', k.mataKuliahId)
    const dasar = { mataKuliahId: k.mataKuliahId, kode: str(mk?.kode), nama: str(mk?.nama), sks: Number(mk?.sks ?? 0) }
    const h = hasilTerbit(k, mhs.id)
    if (h)
      nilai.push({ ...dasar, semester: Number(mk?.semester ?? 0), nilaiAngka: h.angka, huruf: h.huruf, bobot: h.bobot, lulus: h.lulus })
    else
      belumTerbit.push(dasar)
  }
  const sks = nilai.reduce((s, n) => s + n.sks, 0)
  const best = [...gabungTerbaik(mhs, nilai).values()]
  const sksKumulatif = best.reduce((s, n) => s + n.sks, 0)
  return {
    periodeKode: str(periode.kode),
    periodeNama: str(periode.nama),
    semesterKe: semesterKe(Number(mhs.angkatan), str(periode.kode)),
    status: 'Aktif',
    nilai,
    belumTerbit,
    sks,
    ips: sks ? dua(nilai.reduce((s, n) => s + n.sks * n.bobot, 0) / sks) : null,
    sksKumulatif,
    ipk: sksKumulatif ? dua(best.reduce((s, n) => s + n.sks * n.bobot, 0) / sksKumulatif) : null,
  }
}

function gabungTerbaik(mhs: MasterRecord, berjalan: NilaiMk[]) {
  const best = new Map(nilaiTerbaik(mhs))
  for (const n of berjalan) {
    const lama = best.get(n.mataKuliahId)
    if (!lama || n.bobot > lama.bobot)
      best.set(n.mataKuliahId, n)
  }
  return best
}

export function khsLengkap(mhs: MasterRecord): KhsSemester[] {
  const berjalan = khsBerjalan(mhs)
  return berjalan ? [...khsMahasiswa(mhs), berjalan] : khsMahasiswa(mhs)
}

/** Nilai terbaik per MK termasuk yang sudah terbit semester ini (transkrip, syarat KP). */
export const nilaiTerbaikLengkap = (mhs: MasterRecord) => gabungTerbaik(mhs, khsBerjalan(mhs)?.nilai ?? [])

/**
 * IPK & SKS lulus ikut nilai yang sudah terbit semester ini, tetapi IPS lalu dan
 * batas SKS tetap dari semester sebelumnya (dasar KRS semester ini).
 */
export function ringkasan(mhs: MasterRecord): RingkasanAkademik {
  const periode = periodeAktif()
  const terakhir = (list: KhsSemester[]) => [...list].reverse().find(s => s.ips !== null)
  const lalu = terakhir(khsMahasiswa(mhs))
  const sem = semesterKe(Number(mhs.angkatan), str(periode.kode))
  const sksLulus = [...nilaiTerbaikLengkap(mhs).values()].filter(n => n.lulus).reduce((a, n) => a + n.sks, 0)
  return {
    mahasiswaId: mhs.id,
    nim: str(mhs.nim),
    nama: str(mhs.nama),
    angkatan: Number(mhs.angkatan),
    prodiId: str(mhs.prodiId),
    prodi: str(cari('prodi', mhs.prodiId)?.nama),
    semesterKe: sem,
    dosenWali: str(cari('dosen', mhs.dosenWaliId)?.nama) || '—',
    ipk: terakhir(khsLengkap(mhs))?.ipk ?? 0,
    ipsLalu: lalu?.ips ?? null,
    sksLulus,
    maksSks: maksSksDari(lalu?.ips ?? null, sem),
  }
}
