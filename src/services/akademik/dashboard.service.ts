import type { AdminDashboard, AgendaItem, DosenDashboard, JadwalItem, KrsStatusLabel, MahasiswaDashboard, PeriodeRingkas } from '@/types/akademik'
import type { KrsStatus } from '@/types/perkuliahan'
import type { AdminScope, User } from '@/types/auth'
import { USE_MOCK } from '@/config/site'
import { allowedFakultasIds, allowedProdiIds, levelOf } from '@/lib/admin-scope'
import { http, mockDelay } from '../http'
import { mockTable } from './master.service'
import { khsLengkap, ringkasan } from './nilai.mock'
import { db, dosenByUsername, krsAktif, mahasiswaByNim, toView } from './perkuliahan.mock'
import { sksSyaratLulus } from './yudisium.mock'

/*
 * Kontrak endpoint backend (rencana):
 *   GET /akademik/dashboard/admin       -> AdminDashboard       (dirangkum sesuai wilayah admin dari token)
 *   GET /akademik/dashboard/mahasiswa   -> MahasiswaDashboard   (mahasiswa dari token)
 *   GET /akademik/dashboard/dosen       -> DosenDashboard       (dosen dari token)
 */

const byId = (entity: string) => new Map(mockTable(entity).map(r => [r.id, r]))

const statusLabel: Record<KrsStatus, KrsStatusLabel> = {
  disetujui: 'Disetujui',
  diajukan: 'Menunggu persetujuan',
  draft: 'Draf',
  ditolak: 'Ditolak',
}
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
    const s = krsAktif(m.id)?.status
    if (s === 'disetujui')
      krs.disetujui++
    else if (s === 'diajukan')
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

  const mhs = mahasiswaByNim(user.username)
  const periode = activePeriode()
  const prodi = byId('prodi').get(str(mhs.prodiId))
  const status = byId('status-mahasiswa').get(str(mhs.statusId))
  const r = ringkasan(mhs)
  const riwayat = khsLengkap(mhs).filter(s => !s.belumTerbit?.length).map(s => ({
    periodeKode: s.periodeKode,
    periodeNama: s.periodeNama,
    semesterKe: s.semesterKe,
    status: s.status,
    sks: s.sks,
    ips: s.ips,
    ipk: s.ipk,
  }))

  // Jadwal dari KRS yang sudah disetujui
  const krs = krsAktif(mhs.id)
  const kelas = krs ? toView(db.kelas.filter(k => krs.kelasIds.includes(k.id))) : []
  const jadwal: JadwalItem[] = krs?.status === 'disetujui'
    ? kelas.filter(k => k.hari).map(k => ({
        hari: k.hari!,
        mulai: k.mulai!,
        selesai: k.selesai!,
        kodeMk: k.kodeMk,
        namaMk: k.namaMk,
        sks: k.sks,
        ruang: k.ruang ?? '-',
        dosen: k.dosen.join(', '),
        kelas: k.nama,
      })).sort((a, b) => a.hari - b.hari || a.mulai.localeCompare(b.mulai))
    : []
  const hari = new Date().getDay()
  const jadwalHariIni = jadwal.filter(j => j.hari === hari)
  let jadwalBerikutnya: MahasiswaDashboard['jadwalBerikutnya'] = null
  if (!jadwalHariIni.length && jadwal.length) {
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
      dosenWali: r.dosenWali,
      status: str(status?.nama),
      statusKode: str(status?.kode),
      bolehKrs: !!status?.bolehKrs,
      kelasProgram: str(byId('kelas-program').get(str(mhs.kelasProgramId))?.nama),
    },
    periode,
    semesterKe: r.semesterKe,
    ipk: r.ipk,
    sksLulus: r.sksLulus,
    sksTarget: sksSyaratLulus(mhs),
    riwayat,
    krs: {
      status: krs ? statusLabel[krs.status] : 'Belum diisi',
      sks: kelas.reduce((s, k) => s + k.sks, 0),
      jumlahMk: kelas.length,
      maksSks: r.maksSks,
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

  const dsn = dosenByUsername(user.username)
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
      krsMenunggu: aktif.filter(m => krsAktif(m.id)?.status === 'diajukan').length,
    },
    agenda: agenda(periode?.id),
  }
}
