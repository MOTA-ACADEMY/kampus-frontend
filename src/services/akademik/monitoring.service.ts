import type { User } from '@/types/auth'
import type { MonitoringKelas, MonitoringKrs, MonitoringKrsRow, MonitoringNilai, MonitoringNilaiRow } from '@/types/monitoring'
import type { KelasKuliah, KrsDetail, KrsIssue } from '@/types/perkuliahan'
import { USE_MOCK } from '@/config/site'
import { allowedProdiIds } from '@/lib/admin-scope'
import { hitungAkhir, komponenDipakai } from '@/lib/nilai'
import { ApiError, http, mockDelay } from '../http'
import { detailKrs, issuesFor } from './krs.service'
import { mockTable } from './master.service'
import { hasilTerbit, jendelaNilai, komponenBawaan, db as nilaiDb, ringkasan } from './nilai.mock'
import { pesertaKelas, rowNilai } from './nilai.service'
import { clone, jendelaKrs, krsAktif, periodeAktif, db as perkuliahan } from './perkuliahan.mock'

/*
 * Monitoring KRS & nilai periode aktif untuk admin (hanya melihat), dibatasi wilayah admin dari sesi.
 *
 * Kontrak endpoint backend (rencana):
 *   GET /akademik/monitoring/krs                 -> MonitoringKrs     (mahasiswa yang statusnya boleh KRS)
 *   GET /akademik/monitoring/krs/:mahasiswaId    -> KrsDetail & { issues }
 *   GET /akademik/monitoring/nilai               -> MonitoringNilai
 *   GET /akademik/monitoring/nilai/:kelasId      -> MonitoringKelas   (tanpa nilai per mahasiswa)
 */

const str = (v: unknown) => (v === undefined || v === null ? '' : String(v))

function dalamWilayah(user: User) {
  const prodi = allowedProdiIds(user.adminScope, mockTable('prodi'))
  return (prodiId: unknown) => !prodi || prodi.has(str(prodiId))
}
const diLuarWilayah = (apa: string) => new ApiError(`${apa} ini berada di luar wilayah Anda.`, 403, 'FORBIDDEN')

// ======================= KRS =======================

export async function fetchMonitoringKrs(user: User): Promise<MonitoringKrs> {
  if (!USE_MOCK)
    return http<MonitoringKrs>('/akademik/monitoring/krs')
  await mockDelay(450)
  const boleh = dalamWilayah(user)
  const periode = periodeAktif()
  const kelas = perkuliahan.kelas.filter(k => k.periodeId === periode.id)
  const prodiBerkelas = new Set(kelas.map(k => k.prodiId))
  const sksMk = new Map(mockTable('mata-kuliah').map(m => [m.id, Number(m.sks ?? 0)]))
  const sksKelas = new Map(kelas.map(k => [k.id, sksMk.get(k.mataKuliahId) ?? 0]))
  const wajibKrs = new Set(mockTable('status-mahasiswa').filter(s => s.bolehKrs).map(s => s.id))
  const items = mockTable('mahasiswa')
    .filter(m => boleh(m.prodiId) && wajibKrs.has(str(m.statusId)))
    .map((m): MonitoringKrsRow => {
      const r = ringkasan(m)
      const krs = krsAktif(m.id)
      return {
        mahasiswaId: m.id,
        nim: r.nim,
        nama: r.nama,
        email: str(m.email),
        angkatan: r.angkatan,
        semesterKe: r.semesterKe,
        prodiId: r.prodiId,
        prodi: r.prodi,
        dosenWaliId: str(m.dosenWaliId),
        dosenWali: r.dosenWali,
        status: krs?.status ?? 'belum',
        sks: (krs?.kelasIds ?? []).reduce((s, id) => s + (sksKelas.get(id) ?? 0), 0),
        maksSks: r.maksSks,
        diajukanPada: krs && krs.status !== 'draft' ? krs.riwayat.filter(x => x.status === 'diajukan').at(-1)?.waktu : undefined,
        adaKelas: prodiBerkelas.has(r.prodiId),
      }
    })
    .sort((a, b) => a.nim.localeCompare(b.nim))
  return { periode: str(periode.nama), jendela: jendelaKrs(), items }
}

export async function fetchKrsMahasiswa(user: User, mahasiswaId: string): Promise<KrsDetail & { issues: KrsIssue[] }> {
  if (!USE_MOCK)
    return http(`/akademik/monitoring/krs/${mahasiswaId}`)
  await mockDelay(300)
  const mhs = mockTable('mahasiswa').find(m => m.id === mahasiswaId)
  if (!mhs)
    throw new ApiError('Mahasiswa tidak ditemukan.', 404)
  if (!dalamWilayah(user)(mhs.prodiId))
    throw diLuarWilayah('Mahasiswa')
  const d = detailKrs(mahasiswaId)
  return { ...d, issues: d.krs ? issuesFor(mahasiswaId, d.krs.kelasIds) : [] }
}

// ======================= NILAI =======================

const lembarKelas = (kelas: KelasKuliah) => nilaiDb.lembar.find(l => l.kelasId === kelas.id)

function toRow(kelas: KelasKuliah): MonitoringNilaiRow {
  const r = rowNilai(kelas)
  const lembar = lembarKelas(kelas)
  let persen = r.peserta ? r.lengkap / r.peserta : 0
  if (r.sumber === 'dosen' && lembar && r.peserta) {
    const ids = komponenDipakai(lembar.komponen).map(k => k.id)
    const terisi = pesertaKelas(kelas).reduce((s, m) => s + ids.filter(id => lembar.nilai[m.id]?.[id] !== undefined).length, 0)
    persen = ids.length ? terisi / (ids.length * r.peserta) : 0
  }
  // Dibulatkan ke bawah supaya 100% hanya muncul bila benar-benar lengkap
  return { ...r, persen: Math.floor(persen * 100), terakhir: lembar?.riwayat.at(-1)?.waktu }
}

export async function fetchMonitoringNilai(user: User): Promise<MonitoringNilai> {
  if (!USE_MOCK)
    return http<MonitoringNilai>('/akademik/monitoring/nilai')
  await mockDelay(450)
  const boleh = dalamWilayah(user)
  const periode = periodeAktif()
  return {
    periode: str(periode.nama),
    jendela: jendelaNilai(),
    items: perkuliahan.kelas
      .filter(k => k.periodeId === periode.id && boleh(k.prodiId))
      .map(toRow)
      .sort((a, b) => a.kelas.kodeMk.localeCompare(b.kelas.kodeMk) || a.kelas.nama.localeCompare(b.kelas.nama)),
  }
}

export async function fetchMonitoringKelas(user: User, kelasId: string): Promise<MonitoringKelas> {
  if (!USE_MOCK)
    return http<MonitoringKelas>(`/akademik/monitoring/nilai/${kelasId}`)
  await mockDelay(300)
  const kelas = perkuliahan.kelas.find(k => k.id === kelasId && k.periodeId === periodeAktif().id)
  if (!kelas)
    throw new ApiError('Kelas tidak ditemukan.', 404)
  if (!dalamWilayah(user)(kelas.prodiId))
    throw diLuarWilayah('Kelas')
  const r = toRow(kelas)
  const lembar = lembarKelas(kelas)
  const mhs = pesertaKelas(kelas)
  const lengkap = (id: string) => (r.sumber === 'dosen' ? !!lembar && hitungAkhir(lembar.nilai[id] ?? {}, lembar.komponen) !== null : !!hasilTerbit(kelas, id))
  return {
    ...r,
    pengampu: kelas.dosenIds.flatMap((id) => {
      const d = mockTable('dosen').find(x => x.id === id)
      return d ? [{ id, nama: str(d.nama), email: str(d.email), telepon: str(d.telepon) }] : []
    }),
    komponen: r.sumber === 'dosen'
      ? komponenDipakai(lembar?.komponen ?? komponenBawaan()).map(k => ({ id: k.id, nama: k.nama, bobot: k.bobot, terisi: mhs.filter(m => lembar?.nilai[m.id]?.[k.id] !== undefined).length }))
      : [],
    belumLengkap: mhs.filter(m => !lengkap(m.id)).map(m => ({ nim: str(m.nim), nama: str(m.nama) })),
    riwayat: clone(lembar?.riwayat ?? []),
  }
}
