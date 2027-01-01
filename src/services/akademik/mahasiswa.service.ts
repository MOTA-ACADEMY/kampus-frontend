import type { User } from '@/types/auth'
import type {
  DosenProdi,
  KalenderAkademik,
  KontakMahasiswa,
  KurikulumProdi,
  MkKurikulum,
  ProfilMahasiswa,
  RiwayatStatus,
  TemanAngkatan,
} from '@/types/mahasiswa'
import { USE_MOCK } from '@/config/site'
import { ApiError, http, mockDelay } from '../http'
import { db as layananDb } from './layanan.mock'
import { mockPatch, mockTable } from './master.service'
import { khsBerjalan, nilaiTerbaikLengkap, ringkasan } from './nilai.mock'
import { batasStudi, db, khsMahasiswa, krsAktif, mahasiswaByNim, periodeAktif } from './perkuliahan.mock'
import { sksSyaratLulus } from './yudisium.mock'

/*
 * Halaman-halaman mahasiswa (data dari sesi; mahasiswa hanya melihat datanya sendiri
 * dan data umum prodinya).
 * Kontrak endpoint backend (rencana):
 *   GET /akademik/mahasiswa/profil                     -> ProfilMahasiswa
 *   PUT /akademik/mahasiswa/kontak    body: KontakMahasiswa -> ProfilMahasiswa
 *   GET /akademik/mahasiswa/kurikulum                  -> KurikulumProdi
 *   GET /akademik/mahasiswa/teman-angkatan             -> TemanAngkatan[]   (hanya NIM, nama, status: tanpa kontak/alamat)
 *   GET /akademik/mahasiswa/dosen-prodi                -> DosenProdi[]
 *   GET /akademik/kalender?periodeId=                  -> KalenderAkademik
 */

const str = (v: unknown) => (v === undefined || v === null ? '' : String(v))
const byId = (entity: string) => new Map(mockTable(entity).map(r => [r.id, r]))
const jkLabel = (v: unknown) => (v === 'L' ? 'Laki-laki' : v === 'P' ? 'Perempuan' : '—')

function today() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

// ---------------------------------------------------------------- profil
function buildProfil(nim: string): ProfilMahasiswa {
  const mhs = mahasiswaByNim(nim)
  const r = ringkasan(mhs)
  const prodi = byId('prodi').get(str(mhs.prodiId))
  const jenjang = byId('jenjang').get(str(prodi?.jenjangId))
  const status = byId('status-mahasiswa').get(str(mhs.statusId))
  const periode = periodeAktif()

  const riwayat: RiwayatStatus[] = khsMahasiswa(mhs).map(s => ({
    semesterKe: s.semesterKe,
    periodeKode: s.periodeKode,
    periodeNama: s.periodeNama,
    status: s.status,
    berjalan: false,
    sks: s.sks,
    ips: s.ips,
    ipk: s.ipk,
    keterangan: s.status === 'Cuti' ? 'Cuti akademik' : undefined,
  }))
  // Periode berjalan: status dari data induk, SKS dari KRS
  const krs = krsAktif(mhs.id)
  const berjalan = khsBerjalan(mhs)
  const jumlahMk = (berjalan?.nilai.length ?? 0) + (berjalan?.belumTerbit?.length ?? 0)
  const sksKrs = krs ? db.kelas.filter(k => krs.kelasIds.includes(k.id)).reduce((s, k) => s + Number(byId('mata-kuliah').get(k.mataKuliahId)?.sks ?? 0), 0) : 0
  const perubahan = layananDb.log.filter(l => l.mahasiswaId === mhs.id && l.periode === periode.nama).at(-1)
  const ketPerubahan = perubahan && `${perubahan.dari} → ${perubahan.ke}${perubahan.noSk ? `, SK ${perubahan.noSk}` : ''}`
  riwayat.push({
    semesterKe: r.semesterKe,
    periodeKode: str(periode.kode),
    periodeNama: str(periode.nama),
    status: str(status?.nama),
    berjalan: true,
    sks: sksKrs,
    ips: berjalan?.ips ?? null,
    ipk: berjalan?.nilai.length ? berjalan.ipk : null,
    keterangan: !status?.bolehKrs ? ketPerubahan : berjalan?.nilai.length ? `Nilai terbit ${berjalan.nilai.length} dari ${jumlahMk} mata kuliah` : !krs ? 'KRS belum diisi' : krs.status === 'disetujui' ? 'KRS disetujui' : krs.status === 'diajukan' ? 'KRS menunggu persetujuan' : 'KRS masih draf',
  })

  return {
    id: mhs.id,
    nim: str(mhs.nim),
    nama: str(mhs.nama),
    statusKode: str(status?.kode),
    status: str(status?.nama),
    akademik: {
      prodi: str(prodi?.nama),
      jenjang: str(jenjang?.nama),
      fakultas: str(byId('fakultas').get(str(prodi?.fakultasId))?.nama),
      angkatan: Number(mhs.angkatan),
      kelasProgram: str(byId('kelas-program').get(str(mhs.kelasProgramId))?.nama) || '—',
      jalurMasuk: str(byId('jalur-masuk').get(str(mhs.jalurMasukId))?.nama) || '—',
      jenisPendaftaran: str(mhs.jenisPendaftaran) || '—',
      dosenWali: r.dosenWali,
      semesterKe: r.semesterKe,
      batasSemester: batasStudi(mhs),
      ipk: r.ipk,
      sksLulus: r.sksLulus,
      sksTarget: sksSyaratLulus(mhs),
    },
    pribadi: {
      jenisKelamin: jkLabel(mhs.jenisKelamin),
      tempatLahir: str(mhs.tempatLahir) || '—',
      tanggalLahir: str(mhs.tanggalLahir),
      agama: str(byId('agama').get(str(mhs.agamaId))?.nama) || '—',
    },
    kontak: { email: str(mhs.email), telepon: str(mhs.telepon), alamat: str(mhs.alamat) },
    riwayat,
  }
}

export async function fetchProfil(user: User): Promise<ProfilMahasiswa> {
  if (!USE_MOCK)
    return http<ProfilMahasiswa>('/akademik/mahasiswa/profil')
  await mockDelay(400)
  return buildProfil(user.username)
}

/** Mahasiswa hanya boleh mengubah kontaknya sendiri (email, telepon, alamat). */
export async function updateKontak(user: User, kontak: KontakMahasiswa): Promise<ProfilMahasiswa> {
  if (!USE_MOCK)
    return http<ProfilMahasiswa>('/akademik/mahasiswa/kontak', { method: 'PUT', body: JSON.stringify(kontak) })
  await mockDelay(500)
  const email = kontak.email.trim()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    throw new ApiError('Format email tidak valid.', 422)
  if (kontak.telepon && !/^[0-9+\-\s()]{8,20}$/.test(kontak.telepon.trim()))
    throw new ApiError('Nomor telepon tidak valid.', 422)
  const mhs = mahasiswaByNim(user.username)
  mockPatch('mahasiswa', mhs.id, { email, telepon: kontak.telepon.trim(), alamat: kontak.alamat.trim() })
  return buildProfil(user.username)
}

// ---------------------------------------------------------------- kurikulum
export async function fetchKurikulum(user: User): Promise<KurikulumProdi> {
  if (!USE_MOCK)
    return http<KurikulumProdi>('/akademik/mahasiswa/kurikulum')
  await mockDelay(400)
  const mhs = mahasiswaByNim(user.username)
  const kurikulum = mockTable('kurikulum').find(k => k.prodiId === mhs.prodiId && k.aktif)
  if (!kurikulum)
    throw new ApiError('Kurikulum aktif untuk prodi Anda belum ditetapkan.', 404)
  const mkById = byId('mata-kuliah')
  const best = nilaiTerbaikLengkap(mhs)
  const terbit = new Set(khsBerjalan(mhs)?.nilai.map(n => n.mataKuliahId))
  const krs = krsAktif(mhs.id)
  const diambil = new Set(krs ? db.kelas.filter(k => krs.kelasIds.includes(k.id)).map(k => k.mataKuliahId) : [])

  const mataKuliah: MkKurikulum[] = mockTable('mata-kuliah')
    .filter(mk => mk.kurikulumId === kurikulum.id)
    .sort((a, b) => Number(a.semester) - Number(b.semester) || str(a.kode).localeCompare(str(b.kode)))
    .map((mk) => {
      const n = best.get(mk.id)
      const status = diambil.has(mk.id) && !terbit.has(mk.id) ? 'diambil' : n ? (n.lulus ? 'lulus' : 'mengulang') : 'belum'
      return {
        id: mk.id,
        kode: str(mk.kode),
        nama: str(mk.nama),
        semester: Number(mk.semester),
        sks: Number(mk.sks),
        sksTeori: Number(mk.sksTeori ?? 0),
        sksPraktik: Number(mk.sksPraktik ?? 0),
        sifat: str(mk.sifat),
        jenis: str(mk.jenis),
        prasyarat: ((mk.prasyaratIds as string[] | undefined) ?? []).map((id) => {
          const p = mkById.get(id)
          return { kode: str(p?.kode), nama: str(p?.nama) }
        }),
        status,
        nilai: n?.huruf,
      } satisfies MkKurikulum
    })

  return {
    kurikulum: {
      kode: str(kurikulum.kode),
      nama: str(kurikulum.nama),
      tahunBerlaku: Number(kurikulum.tahunBerlaku),
      sksWajib: Number(kurikulum.sksWajib ?? 0),
      sksPilihan: Number(kurikulum.sksPilihan ?? 0),
    },
    prodi: str(byId('prodi').get(str(mhs.prodiId))?.nama),
    semesterKe: ringkasan(mhs).semesterKe,
    mataKuliah,
  }
}

// ---------------------------------------------------------------- teman angkatan
export async function fetchTemanAngkatan(user: User): Promise<TemanAngkatan[]> {
  if (!USE_MOCK)
    return http<TemanAngkatan[]>('/akademik/mahasiswa/teman-angkatan')
  await mockDelay(350)
  const mhs = mahasiswaByNim(user.username)
  const status = byId('status-mahasiswa')
  const kelas = byId('kelas-program')
  // Hanya data yang pantas dilihat sesama mahasiswa: tanpa kontak & alamat
  return mockTable('mahasiswa')
    .filter(m => m.prodiId === mhs.prodiId && m.angkatan === mhs.angkatan)
    .map(m => ({
      id: m.id,
      nim: str(m.nim),
      nama: str(m.nama),
      jenisKelamin: str(m.jenisKelamin),
      status: str(status.get(str(m.statusId))?.nama),
      statusKode: str(status.get(str(m.statusId))?.kode),
      kelasProgram: str(kelas.get(str(m.kelasProgramId))?.nama),
      saya: m.id === mhs.id,
    }))
    .sort((a, b) => a.nim.localeCompare(b.nim))
}

// ---------------------------------------------------------------- dosen prodi
export async function fetchDosenProdi(user: User): Promise<DosenProdi[]> {
  if (!USE_MOCK)
    return http<DosenProdi[]>('/akademik/mahasiswa/dosen-prodi')
  await mockDelay(350)
  const mhs = mahasiswaByNim(user.username)
  const prodi = byId('prodi').get(str(mhs.prodiId))
  const fakultas = byId('fakultas').get(str(prodi?.fakultasId))
  const jf = byId('jabatan-fungsional')
  const mkById = byId('mata-kuliah')
  const periode = periodeAktif()
  return mockTable('dosen')
    .filter(d => d.prodiId === mhs.prodiId)
    .map((d) => {
      const peran: string[] = []
      if (prodi?.kaprodiId === d.id)
        peran.push('Ketua Program Studi')
      if (fakultas?.dekanId === d.id)
        peran.push('Dekan')
      if (mhs.dosenWaliId === d.id)
        peran.push('Dosen wali Anda')
      const mengajar = db.kelas
        .filter(k => k.periodeId === periode.id && k.dosenIds.includes(d.id))
        .map(k => ({ kode: str(mkById.get(k.mataKuliahId)?.kode), nama: str(mkById.get(k.mataKuliahId)?.nama), kelas: k.nama }))
        .sort((a, b) => a.kode.localeCompare(b.kode))
      return {
        id: d.id,
        nama: str(d.nama),
        nidn: str(d.nidn),
        jabatanFungsional: str(jf.get(str(d.jabatanFungsionalId))?.nama) || '—',
        pendidikan: str(d.pendidikan) || '—',
        email: str(d.email),
        status: str(d.status) || 'Aktif',
        peran,
        mengajar,
      } satisfies DosenProdi
    })
    // Pejabat & dosen wali di atas, lalu urut nama (tanpa gelar)
    .sort((a, b) => b.peran.length - a.peran.length || a.nama.replace(/^(Prof\.|Dr\.|Ir\.|Hj\.|\s)+/g, '').localeCompare(b.nama.replace(/^(Prof\.|Dr\.|Ir\.|Hj\.|\s)+/g, '')))
}

// ---------------------------------------------------------------- kalender
export async function fetchKalender(periodeId?: string): Promise<KalenderAkademik> {
  if (!USE_MOCK)
    return http<KalenderAkademik>(`/akademik/kalender${periodeId ? `?periodeId=${periodeId}` : ''}`)
  await mockDelay(300)
  const aktif = periodeAktif()
  const periode = (periodeId && mockTable('periode').find(p => p.id === periodeId)) || aktif
  const t = today()
  const semua = mockTable('kalender-akademik')
  const items = semua
    .filter(k => k.periodeId === periode.id)
    .sort((a, b) => str(a.mulai).localeCompare(str(b.mulai)))
    .map(k => ({
      id: k.id,
      kegiatan: str(k.kegiatan),
      mulai: str(k.mulai),
      selesai: str(k.selesai) || str(k.mulai),
      keterangan: str(k.keterangan),
      waktu: (str(k.selesai) < t ? 'selesai' : str(k.mulai) <= t ? 'berlangsung' : 'akan-datang') as KalenderAkademik['items'][number]['waktu'],
    }))
  const adaKegiatan = new Set(semua.map(k => str(k.periodeId)))
  return {
    periode: { id: periode.id, nama: str(periode.nama), mulai: str(periode.mulai), selesai: str(periode.selesai) },
    periodeLain: mockTable('periode')
      .filter(p => adaKegiatan.has(p.id))
      .sort((a, b) => str(b.kode).localeCompare(str(a.kode)))
      .map(p => ({ id: p.id, nama: `${str(p.nama)}${p.id === aktif.id ? ' (aktif)' : ''}` })),
    items,
  }
}
