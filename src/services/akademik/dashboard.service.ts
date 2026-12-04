import type { AdminDashboard, AgendaItem, DosenDashboard, MahasiswaDashboard, PeriodeRingkas } from '@/types/akademik'
import type { AdminScope, User } from '@/types/auth'
import type { MasterRecord } from '@/types/master'
import { USE_MOCK } from '@/config/site'
import { allowedFakultasIds, allowedProdiIds, levelOf } from '@/lib/admin-scope'
import { mockJadwal, mockKrsStatus, mockRiwayat, semesterKe } from '@/mocks/akademik/akademik-mahasiswa'
import { ApiError, http, mockDelay } from '../http'
import { mockTable } from './master.service'

/*
 * Kontrak endpoint backend (rencana):
 *   GET /akademik/dashboard/admin       -> AdminDashboard       (dirangkum sesuai wilayah admin dari token)
 *   GET /akademik/dashboard/mahasiswa   -> MahasiswaDashboard   (mahasiswa dari token)
 *   GET /akademik/dashboard/dosen       -> DosenDashboard       (dosen dari token)
 */

const byId = (entity: string) => new Map(mockTable(entity).map(r => [r.id, r]))
const str = (v: unknown) => (v === undefined || v === null ? '' : String(v))

function todayIso() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function activePeriode(): PeriodeRingkas | null {
  const p = mockTable('periode').find(r => r.aktif)
  return p ? { id: p.id, kode: str(p.kode), nama: str(p.nama), mulai: str(p.mulai), selesai: str(p.selesai) } : null
}

function agenda(periodeId: string | undefined, limit = 5): AgendaItem[] {
  const today = todayIso()
  return mockTable('kalender-akademik')
    .filter(k => str(k.selesai) >= today && (!periodeId || k.periodeId === periodeId))
    .sort((a, b) => str(a.mulai).localeCompare(str(b.mulai)))
    .slice(0, limit)
    .map(k => ({
      id: k.id,
      kegiatan: str(k.kegiatan),
      mulai: str(k.mulai),
      selesai: str(k.selesai),
      keterangan: str(k.keterangan),
      waktu: str(k.mulai) <= today ? 'berlangsung' : 'akan-datang',
    }))
}

export async function fetchAdminDashboard(scope?: AdminScope): Promise<AdminDashboard> {
  if (!USE_MOCK)
    return http<AdminDashboard>('/akademik/dashboard/admin')
  await mockDelay(500)

  // Batasi semua angka ke wilayah admin
  const prodiSet = allowedProdiIds(scope, mockTable('prodi'))
  const fakSet = allowedFakultasIds(scope, mockTable('prodi'))
  const inProdi = (id: unknown) => !prodiSet || prodiSet.has(str(id))

  const periode = activePeriode()
  const mahasiswa = mockTable('mahasiswa').filter(m => inProdi(m.prodiId))
  const status = byId('status-mahasiswa')
  const prodi = mockTable('prodi').filter(p => inProdi(p.id))
  const jenjang = byId('jenjang')
  const aktifIds = new Set(['st-a', 'st-m'])
  const aktif = mahasiswa.filter(m => aktifIds.has(str(m.statusId)))
  const bolehKrs = mahasiswa.filter(m => status.get(str(m.statusId))?.bolehKrs)
  const angkatanBaru = periode ? Number(periode.kode.slice(0, 4)) : new Date().getFullYear()

  const krs = { disetujui: 0, menunggu: 0, belum: 0 }
  for (const m of bolehKrs) {
    const s = mockKrsStatus(str(m.nim))
    if (s === 'Disetujui')
      krs.disetujui++
    else if (s === 'Menunggu persetujuan')
      krs.menunggu++
    else krs.belum++
  }

  const perAngkatan = new Map<number, number>()
  for (const m of mahasiswa)
    perAngkatan.set(Number(m.angkatan), (perAngkatan.get(Number(m.angkatan)) ?? 0) + 1)

  const kurikulumAktif = new Set(mockTable('kurikulum').filter(k => k.aktif).map(k => k.id))
  const dosen = mockTable('dosen').filter(d => inProdi(d.prodiId))

  return {
    wilayah: { level: levelOf(scope), label: scope?.unitLabel ?? 'Seluruh universitas' },
    periode,
    stats: {
      mahasiswaAktif: aktif.length,
      mahasiswaTotal: mahasiswa.length,
      mahasiswaBaru: mahasiswa.filter(m => Number(m.angkatan) === angkatanBaru).length,
      dosenAktif: dosen.filter(d => d.status === 'Aktif').length,
      dosenTotal: dosen.length,
      prodiAktif: prodi.filter(p => p.aktif).length,
      fakultas: mockTable('fakultas').filter(f => !fakSet || fakSet.has(f.id)).length,
      mataKuliah: mockTable('mata-kuliah').filter(mk => kurikulumAktif.has(str(mk.kurikulumId)) && inProdi(mk.prodiId)).length,
    },
    perProdi: prodi
      .map(p => ({
        prodiId: p.id,
        nama: str(p.nama),
        jenjang: str(jenjang.get(str(p.jenjangId))?.nama),
        jumlah: aktif.filter(m => m.prodiId === p.id).length,
      }))
      .sort((a, b) => b.jumlah - a.jumlah),
    perKelas: mockTable('kelas-program')
      .map(k => ({ kelasId: k.id, nama: str(k.nama), jumlah: aktif.filter(m => m.kelasProgramId === k.id).length }))
      .sort((a, b) => b.jumlah - a.jumlah),
    perStatus: mockTable('status-mahasiswa').map(s => ({
      statusId: s.id,
      kode: str(s.kode),
      nama: str(s.nama),
      jumlah: mahasiswa.filter(m => m.statusId === s.id).length,
    })),
    perAngkatan: [...perAngkatan.entries()].sort((a, b) => a[0] - b[0]).map(([angkatan, jumlah]) => ({ angkatan, jumlah })),
    krs,
    agenda: agenda(periode?.id),
  }
}

export async function fetchMahasiswaDashboard(user: User): Promise<MahasiswaDashboard> {
  if (!USE_MOCK)
    return http<MahasiswaDashboard>('/akademik/dashboard/mahasiswa')
  await mockDelay(500)

  const mhs = mockTable('mahasiswa').find(m => m.nim === user.username)
  if (!mhs)
    throw new ApiError('Data mahasiswa untuk akun ini tidak ditemukan.', 404)

  const periode = activePeriode()
  const prodi = byId('prodi').get(str(mhs.prodiId))
  const status = byId('status-mahasiswa').get(str(mhs.statusId))
  const sem = periode ? semesterKe(Number(mhs.angkatan), periode.kode) : 1
  const riwayat = mockRiwayat(mhs, periode?.kode ?? '20261')
  const terakhir = [...riwayat].reverse().find(r => r.ips !== null)
  const sksLulus = riwayat.reduce((s, r) => s + r.sks, 0)
  const maksSks = Number(mockTable('beban-sks').find(b => terakhir?.ips != null && terakhir.ips >= Number(b.ipsMin) && terakhir.ips <= Number(b.ipsMax))?.maksSks ?? 24)

  const jadwal = mockJadwal(mhs, sem, mockTable('mata-kuliah'), mockTable('ruang'), mockTable('sesi-kuliah'), mockTable('dosen'))
  const krsStatus = mockKrsStatus(str(mhs.nim))
  const hari = new Date().getDay()
  const jadwalHariIni = krsStatus === 'Disetujui' ? jadwal.filter(j => j.hari === hari) : []
  let jadwalBerikutnya: MahasiswaDashboard['jadwalBerikutnya'] = null
  if (krsStatus === 'Disetujui' && !jadwalHariIni.length && jadwal.length) {
    for (let i = 1; i <= 7; i++) {
      const h = (hari + i) % 7
      const items = jadwal.filter(j => j.hari === h)
      if (items.length) {
        jadwalBerikutnya = { hari: h, items }
        break
      }
    }
  }

  return {
    mahasiswa: {
      id: mhs.id,
      nim: str(mhs.nim),
      nama: str(mhs.nama),
      angkatan: Number(mhs.angkatan),
      prodi: str(prodi?.nama),
      jenjang: str(byId('jenjang').get(str(prodi?.jenjangId))?.nama),
      fakultas: str(byId('fakultas').get(str(prodi?.fakultasId))?.nama),
      dosenWali: str(byId('dosen').get(str(mhs.dosenWaliId))?.nama) || '—',
      status: str(status?.nama),
      statusKode: str(status?.kode),
      kelasProgram: str(byId('kelas-program').get(str(mhs.kelasProgramId))?.nama),
    },
    periode,
    semesterKe: sem,
    ipk: terakhir?.ipk ?? 0,
    sksLulus,
    sksTarget: 144,
    riwayat,
    krs: {
      status: krsStatus,
      sks: krsStatus === 'Belum diisi' ? 0 : jadwal.reduce((s, j) => s + j.sks, 0),
      jumlahMk: krsStatus === 'Belum diisi' ? 0 : jadwal.length,
      maksSks,
    },
    jadwalHariIni,
    jadwalBerikutnya,
    agenda: agenda(periode?.id, 4),
  }
}

export async function fetchDosenDashboard(user: User): Promise<DosenDashboard> {
  if (!USE_MOCK)
    return http<DosenDashboard>('/akademik/dashboard/dosen')
  await mockDelay(400)

  const dsn = mockTable('dosen').find((d: MasterRecord) => d.nip === user.username || d.nidn === user.username)
  if (!dsn)
    throw new ApiError('Data dosen untuk akun ini tidak ditemukan.', 404)
  const periode = activePeriode()
  const wali = mockTable('mahasiswa').filter(m => m.dosenWaliId === dsn.id)
  const aktif = wali.filter(m => m.statusId === 'st-a' || m.statusId === 'st-m')
  return {
    dosen: {
      id: dsn.id,
      nama: str(dsn.nama),
      nidn: str(dsn.nidn),
      prodi: str(byId('prodi').get(str(dsn.prodiId))?.nama),
      jabatanFungsional: str(byId('jabatan-fungsional').get(str(dsn.jabatanFungsionalId))?.nama),
    },
    periode,
    mahasiswaWali: {
      total: wali.length,
      aktif: aktif.length,
      krsMenunggu: aktif.filter(m => mockKrsStatus(str(m.nim)) === 'Menunggu persetujuan').length,
    },
    agenda: agenda(periode?.id),
  }
}
