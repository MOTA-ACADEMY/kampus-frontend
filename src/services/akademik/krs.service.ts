import type { User } from '@/types/auth'
import type { KelasKuliahView, Krs, KrsDetail, KrsIssue, KrsStatus, PenawaranMk, RingkasanAkademik } from '@/types/perkuliahan'
import { USE_MOCK } from '@/config/site'
import { waktuLokal } from '@/lib/format'
import { cekRencana } from '@/lib/krs-rules'
import { mkDitawarkan } from '@/mocks/akademik/perkuliahan'
import { ApiError, http, mockDelay } from '../http'
import { mockTable } from './master.service'
import { ringkasan } from './nilai.mock'
import {
  db,
  dosenByUsername,
  hitungTerisi,
  jendelaKrs,
  krsAktif,
  mahasiswaByNim,
  nilaiTerbaik,
  periodeAktif,
  persist,
  toView,
} from './perkuliahan.mock'

/*
 * Kontrak endpoint backend (rencana):
 * Mahasiswa (dari token):
 *   GET  /akademik/krs                         -> KrsDetail
 *   GET  /akademik/krs/penawaran               -> PenawaranMk[]
 *   PUT  /akademik/krs   body: { kelasIds, ajukan }   -> KrsDetail   (422 + daftar masalah bila tidak valid)
 *   POST /akademik/krs/batal-pengajuan         -> KrsDetail
 * Dosen wali (dari token):
 *   GET  /akademik/krs/wali                    -> KrsWaliRow[]
 *   GET  /akademik/krs/wali/:mahasiswaId       -> KrsDetail & { issues }
 *   POST /akademik/krs/wali/:mahasiswaId/keputusan  body: { status, catatan } -> 204
 */

const str = (v: unknown) => (v === undefined || v === null ? '' : String(v))
const now = waktuLokal

function detail(mhsId: string): KrsDetail {
  const mhs = mockTable('mahasiswa').find(m => m.id === mhsId)!
  const periode = periodeAktif()
  const krs = krsAktif(mhsId)
  const kelas = krs ? db.kelas.filter(k => krs.kelasIds.includes(k.id)) : []
  return {
    krs: krs ? JSON.parse(JSON.stringify(krs)) : null,
    ringkasan: ringkasan(mhs),
    periode: { id: periode.id, nama: str(periode.nama) },
    jendela: jendelaKrs(),
    kelasDipilih: toView(kelas),
  }
}

/** Mata kuliah & kelas yang ditawarkan, plus kelayakan untuk mahasiswa ini. */
function penawaran(mhsId: string): PenawaranMk[] {
  const mhs = mockTable('mahasiswa').find(m => m.id === mhsId)!
  const periode = periodeAktif()
  const ganjil = periode.semester !== 'Genap'
  const best = nilaiTerbaik(mhs)
  const mkById = new Map(mockTable('mata-kuliah').map(m => [m.id, m]))
  const kelas = toView(db.kelas.filter(k => k.periodeId === periode.id && k.prodiId === mhs.prodiId), hitungTerisi(mhsId))
  const byMk = new Map<string, KelasKuliahView[]>()
  for (const k of kelas)
    byMk.set(k.mataKuliahId, [...(byMk.get(k.mataKuliahId) ?? []), k])

  return [...byMk.entries()]
    .map(([mkId, list]) => {
      const mk = mkById.get(mkId)!
      const prasyarat = (mk.prasyaratIds as string[] | undefined ?? []).map((id) => {
        const p = mkById.get(id)
        return { kode: str(p?.kode), nama: str(p?.nama), lulus: !!best.get(id)?.lulus }
      })
      const sebelum = best.get(mkId)
      let terkunci: string | undefined
      if (prasyarat.some(p => !p.lulus))
        terkunci = `Prasyarat belum lulus: ${prasyarat.filter(p => !p.lulus).map(p => p.kode).join(', ')}`
      // Perbaikan nilai hanya untuk nilai C ke bawah
      else if (sebelum && sebelum.bobot > 2)
        terkunci = `Sudah lulus dengan nilai ${sebelum.huruf}`
      return {
        mataKuliahId: mkId,
        kode: str(mk.kode),
        nama: str(mk.nama),
        sks: Number(mk.sks),
        semester: Number(mk.semester),
        sifat: str(mk.sifat),
        jenis: str(mk.jenis),
        prasyarat,
        nilaiSebelumnya: sebelum?.huruf,
        terkunci,
        kelas: list.sort((a, b) => a.nama.localeCompare(b.nama)),
      } satisfies PenawaranMk
    })
    .filter(p => mkDitawarkan(mkById.get(p.mataKuliahId)!, ganjil))
    .sort((a, b) => a.semester - b.semester || a.kode.localeCompare(b.kode))
}

function issuesFor(mhsId: string, kelasIds: string[]): KrsIssue[] {
  const r = ringkasan(mockTable('mahasiswa').find(m => m.id === mhsId)!)
  const tawaran = penawaran(mhsId)
  const kelas = tawaran.flatMap(p => p.kelas).filter(k => kelasIds.includes(k.id))
  const terkunci = Object.fromEntries(tawaran.filter(p => p.terkunci).map(p => [p.mataKuliahId, p.terkunci!]))
  return cekRencana({ kelas, maksSks: r.maksSks, terkunci })
}

// ======================= MAHASISWA =======================

export async function fetchKrs(user: User): Promise<KrsDetail> {
  if (!USE_MOCK)
    return http<KrsDetail>('/akademik/krs')
  await mockDelay(400)
  return detail(mahasiswaByNim(user.username).id)
}

export async function fetchPenawaran(user: User): Promise<PenawaranMk[]> {
  if (!USE_MOCK)
    return http<PenawaranMk[]>('/akademik/krs/penawaran')
  await mockDelay(300)
  return penawaran(mahasiswaByNim(user.username).id)
}

export class KrsInvalidError extends ApiError {
  issues: KrsIssue[]
  constructor(issues: KrsIssue[]) {
    super('KRS belum bisa disimpan. Periksa kembali rencana studi Anda.', 422, 'KRS_INVALID')
    this.issues = issues
  }
}

export async function simpanKrs(user: User, kelasIds: string[], ajukan: boolean): Promise<KrsDetail> {
  if (!USE_MOCK)
    return http<KrsDetail>('/akademik/krs', { method: 'PUT', body: JSON.stringify({ kelasIds, ajukan }) })
  await mockDelay(600)
  const mhs = mahasiswaByNim(user.username)
  const status = mockTable('status-mahasiswa').find(s => s.id === mhs.statusId)
  if (!status?.bolehKrs)
    throw new ApiError(`Status Anda "${status?.nama ?? '-'}" tidak memungkinkan pengisian KRS.`, 403)
  if (!jendelaKrs().buka)
    throw new ApiError('Masa pengisian KRS sudah ditutup.', 403, 'KRS_CLOSED')
  let krs = krsAktif(mhs.id)
  if (krs && (krs.status === 'diajukan' || krs.status === 'disetujui'))
    throw new ApiError('KRS sudah diajukan. Batalkan pengajuan terlebih dahulu untuk mengubah.', 409)
  const issues = issuesFor(mhs.id, kelasIds).filter(i => i.level === 'error')
  if (ajukan && !kelasIds.length)
    issues.push({ level: 'error', pesan: 'Pilih minimal satu mata kuliah sebelum mengajukan.' })
  if (ajukan && issues.length)
    throw new KrsInvalidError(issues)

  if (!krs) {
    krs = { id: `krs-${periodeAktif().kode}-${mhs.nim}`, mahasiswaId: mhs.id, periodeId: periodeAktif().id, kelasIds: [], status: 'draft', riwayat: [] }
    db.krs.push(krs)
  }
  const sebelumnya = krs.status
  krs.kelasIds = [...kelasIds]
  krs.status = ajukan ? 'diajukan' : 'draft'
  if (sebelumnya !== 'draft' || !krs.riwayat.length)
    krs.riwayat.push({ status: 'draft', waktu: now(), oleh: str(mhs.nama) })
  if (ajukan) {
    krs.riwayat.push({ status: 'diajukan', waktu: now(), oleh: str(mhs.nama) })
    krs.catatanWali = undefined
  }
  persist()
  return detail(mhs.id)
}

export async function batalkanPengajuan(user: User): Promise<KrsDetail> {
  if (!USE_MOCK)
    return http<KrsDetail>('/akademik/krs/batal-pengajuan', { method: 'POST' })
  await mockDelay(400)
  const mhs = mahasiswaByNim(user.username)
  const krs = krsAktif(mhs.id)
  if (!krs || krs.status !== 'diajukan')
    throw new ApiError('Hanya KRS yang sedang diajukan yang bisa dibatalkan.', 409)
  krs.status = 'draft'
  krs.riwayat.push({ status: 'draft', waktu: now(), oleh: str(mhs.nama), catatan: 'Pengajuan dibatalkan mahasiswa' })
  persist()
  return detail(mhs.id)
}

/** Mode demo: buka/tutup masa pengisian KRS tanpa mengubah kalender akademik. */
export async function setKrsDibukaDemo(buka: boolean) {
  db.krsDibukaDemo = buka
  persist()
}

// ======================= DOSEN WALI =======================

export interface KrsWaliRow {
  ringkasan: RingkasanAkademik
  status: KrsStatus | 'belum'
  sks: number
  jumlahMk: number
  diajukanPada?: string
  adaMasalah: boolean
}

export async function fetchKrsWali(user: User): Promise<KrsWaliRow[]> {
  if (!USE_MOCK)
    return http<KrsWaliRow[]>('/akademik/krs/wali')
  await mockDelay(400)
  const dosen = dosenByUsername(user.username)
  const statusMap = new Map(mockTable('status-mahasiswa').map(s => [s.id, s]))
  return mockTable('mahasiswa')
    .filter(m => m.dosenWaliId === dosen.id && statusMap.get(str(m.statusId))?.bolehKrs)
    .map((m) => {
      const krs = krsAktif(m.id)
      const kelas = krs ? toView(db.kelas.filter(k => krs.kelasIds.includes(k.id))) : []
      const diajukan = krs?.riwayat.filter(r => r.status === 'diajukan').at(-1)?.waktu
      return {
        ringkasan: ringkasan(m),
        status: krs?.status ?? 'belum',
        sks: kelas.reduce((s, k) => s + k.sks, 0),
        jumlahMk: kelas.length,
        diajukanPada: diajukan,
        adaMasalah: krs ? issuesFor(m.id, krs.kelasIds).some(i => i.level === 'error') : false,
      } satisfies KrsWaliRow
    })
    .sort((a, b) => a.ringkasan.nim.localeCompare(b.ringkasan.nim))
}

export async function fetchKrsMahasiswaWali(user: User, mahasiswaId: string): Promise<KrsDetail & { issues: KrsIssue[] }> {
  if (!USE_MOCK)
    return http(`/akademik/krs/wali/${mahasiswaId}`)
  await mockDelay(300)
  const dosen = dosenByUsername(user.username)
  const mhs = mockTable('mahasiswa').find(m => m.id === mahasiswaId)
  if (!mhs || mhs.dosenWaliId !== dosen.id)
    throw new ApiError('Mahasiswa ini bukan mahasiswa wali Anda.', 403, 'FORBIDDEN')
  const d = detail(mahasiswaId)
  return { ...d, issues: d.krs ? issuesFor(mahasiswaId, d.krs.kelasIds) : [] }
}

export async function putuskanKrs(user: User, mahasiswaId: string, status: 'disetujui' | 'ditolak', catatan?: string): Promise<void> {
  if (!USE_MOCK)
    return http<void>(`/akademik/krs/wali/${mahasiswaId}/keputusan`, { method: 'POST', body: JSON.stringify({ status, catatan }) })
  await mockDelay(500)
  const dosen = dosenByUsername(user.username)
  const mhs = mockTable('mahasiswa').find(m => m.id === mahasiswaId)
  if (!mhs || mhs.dosenWaliId !== dosen.id)
    throw new ApiError('Mahasiswa ini bukan mahasiswa wali Anda.', 403, 'FORBIDDEN')
  const krs = krsAktif(mahasiswaId)
  if (!krs || krs.status !== 'diajukan')
    throw new ApiError('KRS ini tidak sedang menunggu persetujuan.', 409)
  if (status === 'ditolak' && !catatan?.trim())
    throw new ApiError('Tuliskan alasan penolakan agar mahasiswa bisa memperbaiki KRS.', 422)
  krs.status = status
  krs.catatanWali = catatan?.trim() || undefined
  krs.riwayat.push({ status, waktu: now(), oleh: str(dosen.nama), catatan: catatan?.trim() || undefined })
  persist()
}

export type { Krs }
