import type { AdminScope, User } from '@/types/auth'
import type { JenisStatus, LayananSaya, MahasiswaStatusRow, Permohonan, PermohonanInput, PermohonanView, Surat, Syarat, UbahStatusInput } from '@/types/layanan'
import type { MasterRecord } from '@/types/master'
import { jenisStatus } from '@/config/akademik/layanan'
import { USE_MOCK } from '@/config/site'
import { allowedProdiIds, levelOf } from '@/lib/admin-scope'
import { formatRentang, waktuLokal } from '@/lib/format'
import { ApiError, http, mockDelay } from '../http'
import { db as kpDb, persist as persistKp } from './kp.mock'
import { cari, db, jendelaCuti, persist, susunSurat, terbitkan } from './layanan.mock'
import { mockPatch, mockTable } from './master.service'
import { khsBerjalan, persist as persistNilai, ringkasan } from './nilai.mock'
import { batasStudi, clone, dosenByUsername, khsMahasiswa, krsAktif, mahasiswaByNim, periodeAktif, persist as persistPerkuliahan } from './perkuliahan.mock'
import { db as taDb } from './ta.mock'
import { kelulusanMhs } from './yudisium.mock'

/*
 * Layanan akademik.
 * Status : mahasiswa mengajukan -> dosen wali -> admin (SK) -> status mahasiswa berubah.
 * Surat  : mahasiswa mengajukan -> admin menerbitkan (nomor otomatis) -> mahasiswa mencetak.
 *
 * Kontrak endpoint backend (rencana), user, peran, dan wilayah dari sesi:
 * Mahasiswa
 *   GET  /akademik/layanan                          -> LayananSaya
 *   POST /akademik/layanan           body: PermohonanInput  -> LayananSaya   (422 bila syarat belum terpenuhi)
 *   POST /akademik/layanan/:id/batal                -> LayananSaya
 * Mahasiswa (miliknya) & admin (wilayahnya)
 *   GET  /akademik/layanan/:id/surat                -> Surat
 * Dosen wali
 *   GET  /akademik/layanan/wali                     -> { mahasiswa: MahasiswaStatusRow[], permohonan: PermohonanView[] }
 *   POST /akademik/layanan/:id/wali  body: { setuju, catatan } -> PermohonanView
 * Admin
 *   GET  /akademik/layanan/admin?kategori=          -> PermohonanView[]
 *   POST /akademik/layanan/:id/keputusan  body: { setuju, catatan, noSk } -> PermohonanView
 *   GET  /akademik/status-mahasiswa                 -> MahasiswaStatusRow[]
 *   POST /akademik/status-mahasiswa/:mahasiswaId    body: UbahStatusInput -> MahasiswaStatusRow
 */

export interface PutusanInput { setuju: boolean, catatan: string, noSk?: string }

const str = (v: unknown) => (v === undefined || v === null ? '' : String(v))
const invalid = (pesan: string) => new ApiError(pesan, 422, 'LAYANAN_INVALID')
const konflik = (pesan: string) => new ApiError(pesan, 409)
const berjalan = (p: Permohonan) => p.tahap === 'wali' || p.tahap === 'admin'
const statusMhs = (mhs: MasterRecord) => cari('status-mahasiswa', mhs.statusId)
const post = <T>(path: string, body?: unknown) => http<T>(`/akademik/${path}`, { method: 'POST', body: JSON.stringify(body ?? {}) })

function log(p: Permohonan, oleh: string, aksi: string, catatan?: string) {
  p.riwayat.push({ waktu: waktuLokal(), oleh, aksi, catatan: catatan?.trim() || undefined })
}

// =====================================================================
// Aturan perubahan status
// =====================================================================

/** `memutuskan`: diajukan dalam masanya, jadi jadwal tidak dicek lagi saat admin memutuskan. */
function cekSyarat(mhs: MasterRecord, jenis: JenisStatus, memutuskan = false): Syarat[] {
  const aturan = jenisStatus[jenis]
  const status = statusMhs(mhs)
  const hasil: Syarat[] = []
  if (memutuskan)
    hasil.push({ nama: 'Status mahasiswa sesuai', terpenuhi: aturan.dari.includes(str(status?.kode)), keterangan: `Status saat ini: ${str(status?.nama)}` })
  if (aturan.terjadwal && !memutuskan) {
    const j = jendelaCuti()
    hasil.push({ nama: 'Masa pengajuan dibuka', terpenuhi: j.buka, keterangan: j.demoDibuka ? 'Dibuka (mode demo)' : j.mulai ? formatRentang(j.mulai, j.selesai) : 'Belum dijadwalkan' })
  }
  if (jenis === 'cuti') {
    const atur = mockTable('pengaturan-layanan')[0]
    const minSemester = Number(atur?.minSemesterCuti ?? 2)
    const maksCuti = Number(atur?.maksCuti ?? 4)
    const ditempuh = ringkasan(mhs).semesterKe - 1
    const pernah = khsMahasiswa(mhs).filter(s => s.status === 'Cuti').length
    const terbit = khsBerjalan(mhs)?.nilai.length ?? 0
    hasil.push(
      { nama: `Sudah menempuh minimal ${minSemester} semester`, terpenuhi: ditempuh >= minSemester, keterangan: `${ditempuh} semester ditempuh` },
      { nama: `Total cuti maksimal ${maksCuti} semester`, terpenuhi: pernah < maksCuti, keterangan: pernah ? `Sudah cuti ${pernah} semester` : 'Belum pernah cuti' },
      { nama: 'Belum ada nilai terbit semester ini', terpenuhi: !terbit, keterangan: terbit ? `${terbit} mata kuliah sudah bernilai` : 'Belum ada nilai terbit' },
    )
  }
  if (jenis === 'aktif-kembali') {
    const periode = str(periodeAktif().nama)
    const baru = db.log.some(l => l.mahasiswaId === mhs.id && l.ke === 'Cuti' && l.periode === periode)
    hasil.push({ nama: 'Masa cuti sudah berakhir', terpenuhi: !baru, keterangan: baru ? `Cuti berlaku sampai akhir ${periode}` : 'Tidak ada cuti yang berlaku semester ini' })
  }
  return hasil
}

/** KRS semester ini dibatalkan bila status barunya tidak boleh kuliah dan belum ada nilai terbit. */
function krsAkanBatal(mhs: MasterRecord, statusBaru?: MasterRecord) {
  const krs = krsAktif(mhs.id)
  return krs?.kelasIds.length && !statusBaru?.bolehKrs && !khsBerjalan(mhs)?.nilai.length ? krs : null
}

function dampak(mhs: MasterRecord, statusBaru?: MasterRecord): string[] {
  if (statusBaru?.bolehKrs)
    return []
  const hasil: string[] = []
  const krs = krsAkanBatal(mhs, statusBaru)
  if (krs)
    hasil.push(`KRS semester ini (${krs.kelasIds.length} kelas) akan dibatalkan.`)
  if (kpDb.kp.some(k => k.mahasiswaId === mhs.id && k.tahap !== 'selesai'))
    hasil.push('Kerja Praktek sedang berjalan dan tidak bisa dilanjutkan selama tidak aktif.')
  if (taDb.ta.some(t => t.mahasiswaId === mhs.id && t.tahap !== 'selesai'))
    hasil.push('Tugas Akhir sedang berjalan dan tidak bisa dilanjutkan selama tidak aktif.')
  return hasil
}

const statusByKode = (kode: string) => mockTable('status-mahasiswa').find(s => s.kode === kode)

/** Ubah status + catat riwayat. Pemanggil wajib memanggil `persist` layanan. */
export function terapkanStatus(mhs: MasterRecord, statusBaru: MasterRecord, info: { oleh: string, alasan: string, noSk?: string }) {
  const krs = krsAkanBatal(mhs, statusBaru)
  if (krs) {
    krs.kelasIds = []
    krs.status = 'draft'
    krs.catatanWali = undefined
    krs.riwayat.push({ status: 'draft', waktu: waktuLokal(), oleh: info.oleh, catatan: `KRS dibatalkan: status menjadi ${str(statusBaru.nama)}` })
  }
  // Data awal KRS, KP, dan nilai dibangkitkan dari status mahasiswa: simpan dulu supaya tidak
  // berubah saat halaman dimuat ulang
  persistPerkuliahan()
  persistKp()
  persistNilai()
  db.log.push({
    id: `ls-${crypto.randomUUID().slice(0, 8)}`,
    mahasiswaId: mhs.id,
    periode: str(periodeAktif().nama),
    dari: str(statusMhs(mhs)?.nama),
    ke: str(statusBaru.nama),
    waktu: waktuLokal(),
    oleh: info.oleh,
    alasan: info.alasan,
    noSk: info.noSk || undefined,
  })
  mockPatch('mahasiswa', mhs.id, { statusId: statusBaru.id })
}

// =====================================================================
// Tampilan
// =====================================================================

function toView(p: Permohonan, pratinjauSurat = false): PermohonanView {
  const mhs = cari('mahasiswa', p.mahasiswaId)!
  const r = ringkasan(mhs)
  const status = statusMhs(mhs)
  const aturan = p.kategori === 'status' ? jenisStatus[p.jenis as JenisStatus] : null
  return {
    ...clone(p),
    surat: p.surat ? clone(p.surat) : pratinjauSurat && p.kategori === 'surat' && berjalan(p) ? susunSurat(p) : undefined,
    namaJenis: aturan?.label ?? (str(cari('jenis-surat', p.jenis)?.nama) || p.surat?.judul || 'Surat'),
    diajukan: p.riwayat[0]?.waktu ?? '',
    mahasiswa: {
      nim: r.nim,
      nama: r.nama,
      prodi: r.prodi,
      semesterKe: r.semesterKe,
      ipk: r.ipk,
      sksLulus: r.sksLulus,
      statusKode: str(status?.kode),
      status: str(status?.nama),
      dosenWali: r.dosenWali,
    },
    syarat: aturan && berjalan(p) ? cekSyarat(mhs, p.jenis as JenisStatus, true) : [],
    dampak: aturan && berjalan(p) ? dampak(mhs, statusByKode(aturan.ke)) : [],
    khususUniversitas: !!aturan?.khususUniversitas,
  }
}

const terbaruDulu = (a: PermohonanView, b: PermohonanView) => b.diajukan.localeCompare(a.diajukan)

function rowStatus(mhs: MasterRecord): MahasiswaStatusRow {
  const r = ringkasan(mhs)
  const status = statusMhs(mhs)
  const krs = krsAktif(mhs.id)
  // Lulusan: hasil resmi dari yudisium
  const lulus = kelulusanMhs(mhs.id)
  return {
    id: mhs.id,
    nim: r.nim,
    nama: r.nama,
    prodi: r.prodi,
    angkatan: r.angkatan,
    semesterKe: lulus?.masaStudi ?? r.semesterKe,
    batasSemester: batasStudi(mhs),
    ipk: lulus?.ipk ?? r.ipk,
    sksLulus: lulus?.sksLulus ?? r.sksLulus,
    statusId: str(mhs.statusId),
    statusKode: str(status?.kode),
    status: str(status?.nama),
    krs: !status?.bolehKrs ? '—' : !krs ? 'Belum diisi' : { draft: 'Draf', diajukan: 'Menunggu wali', disetujui: 'Disetujui', ditolak: 'Dikembalikan' }[krs.status],
    riwayat: clone(db.log.filter(l => l.mahasiswaId === mhs.id)),
    adaPermohonan: db.permohonan.some(p => p.mahasiswaId === mhs.id && p.kategori === 'status' && berjalan(p)),
  }
}

// =====================================================================
// MAHASISWA
// =====================================================================

/** Jenis surat yang boleh diminta sesuai status mahasiswa. */
function suratTersedia(mhs: MasterRecord) {
  const status = statusMhs(mhs)
  return mockTable('jenis-surat').filter(j => j.aktif && (
    j.untuk === 'Semua' || (j.untuk === 'Lulusan' ? status?.kode === 'L' : !!status?.bolehKrs)
  ))
}

function layananSaya(user: User): LayananSaya {
  const mhs = mahasiswaByNim(user.username)
  const status = statusMhs(mhs)
  return {
    status: { kode: str(status?.kode), nama: str(status?.nama) },
    periode: str(periodeAktif().nama),
    jendela: jendelaCuti(),
    perubahanStatus: (Object.keys(jenisStatus) as JenisStatus[])
      .filter(j => jenisStatus[j].dari.includes(str(status?.kode)))
      .map(jenis => ({ jenis, syarat: cekSyarat(mhs, jenis) })),
    surat: suratTersedia(mhs).map(j => ({
      id: j.id,
      nama: str(j.nama),
      keterangan: str(j.keterangan),
      labelKeperluan: str(j.labelKeperluan) || 'Keperluan',
      contohKeperluan: str(j.contohKeperluan),
      perluTujuan: !!j.perluTujuan,
    })),
    permohonan: db.permohonan.filter(p => p.mahasiswaId === mhs.id).map(p => toView(p)).sort(terbaruDulu),
  }
}

export async function fetchLayananSaya(user: User): Promise<LayananSaya> {
  if (!USE_MOCK)
    return http<LayananSaya>('/akademik/layanan')
  await mockDelay(400)
  return layananSaya(user)
}

export async function ajukanPermohonan(user: User, input: PermohonanInput): Promise<LayananSaya> {
  if (!USE_MOCK)
    return post<LayananSaya>('layanan', input)
  await mockDelay(500)
  const mhs = mahasiswaByNim(user.username)
  const keperluan = input.keperluan.trim()
  const tujuan = input.tujuan?.trim()
  const milik = db.permohonan.filter(p => p.mahasiswaId === mhs.id && berjalan(p))

  if (input.kategori === 'status') {
    const aturan = jenisStatus[input.jenis as JenisStatus]
    if (!aturan?.dari.includes(str(statusMhs(mhs)?.kode)))
      throw konflik('Permohonan ini tidak tersedia untuk status Anda saat ini.')
    if (milik.some(p => p.kategori === 'status'))
      throw konflik('Masih ada permohonan perubahan status yang diproses.')
    const belum = cekSyarat(mhs, input.jenis as JenisStatus).filter(s => !s.terpenuhi)
    if (belum.length)
      throw invalid(`Syarat belum terpenuhi: ${belum.map(s => s.nama.toLowerCase()).join(', ')}.`)
    if (!keperluan)
      throw invalid('Alasan wajib diisi.')
    if (aturan.berkasWajib && !input.berkas)
      throw invalid(`${aturan.berkas} wajib diunggah.`)
  }
  else {
    const jenis = suratTersedia(mhs).find(j => j.id === input.jenis)
    if (!jenis)
      throw konflik('Surat ini tidak tersedia untuk status Anda saat ini.')
    if (milik.some(p => p.jenis === input.jenis))
      throw konflik('Permohonan surat yang sama masih diproses.')
    if (!keperluan)
      throw invalid(`${str(jenis.labelKeperluan) || 'Keperluan'} wajib diisi.`)
    if (jenis.perluTujuan && !tujuan)
      throw invalid('Penerima surat wajib diisi.')
  }

  const p: Permohonan = {
    id: `pm-${crypto.randomUUID().slice(0, 8)}`,
    kategori: input.kategori,
    jenis: input.jenis,
    mahasiswaId: mhs.id,
    periodeId: periodeAktif().id,
    keperluan,
    tujuan: tujuan || undefined,
    berkas: input.berkas ? clone(input.berkas) : undefined,
    // Mahasiswa tanpa dosen wali langsung ke admin
    tahap: input.kategori === 'status' && mhs.dosenWaliId ? 'wali' : 'admin',
    riwayat: [],
  }
  log(p, str(mhs.nama), 'Mengajukan permohonan')
  db.permohonan.push(p)
  persist()
  return layananSaya(user)
}

export async function batalkanPermohonan(user: User, id: string): Promise<LayananSaya> {
  if (!USE_MOCK)
    return post<LayananSaya>(`layanan/${id}/batal`)
  await mockDelay(350)
  const mhs = mahasiswaByNim(user.username)
  const p = db.permohonan.find(x => x.id === id && x.mahasiswaId === mhs.id)
  if (!p)
    throw new ApiError('Permohonan tidak ditemukan.', 404)
  if (!berjalan(p))
    throw konflik('Permohonan ini sudah selesai diproses.')
  p.tahap = 'dibatalkan'
  log(p, str(mhs.nama), 'Membatalkan permohonan')
  persist()
  return layananSaya(user)
}

/** Mode demo: buka/tutup masa pengajuan cuti tanpa mengubah kalender akademik. */
export async function setCutiDibukaDemo(buka: boolean) {
  db.dibukaDemo = buka
  persist()
}

export async function fetchSurat(user: User, id: string): Promise<Surat> {
  if (!USE_MOCK)
    return http<Surat>(`/akademik/layanan/${id}/surat`)
  await mockDelay(300)
  const p = db.permohonan.find(x => x.id === id)
  const mhs = p && cari('mahasiswa', p.mahasiswaId)
  if (!p?.surat || !mhs)
    throw new ApiError('Surat tidak ditemukan atau belum terbit.', 404)
  const boleh = user.roles.includes('admin') ? dalamWilayah(user.adminScope, mhs) : mhs.nim === user.username
  if (!boleh)
    throw new ApiError('Anda tidak berhak membuka surat ini.', 403, 'FORBIDDEN')
  return clone(p.surat)
}

// =====================================================================
// DOSEN WALI
// =====================================================================

export interface DataWali { mahasiswa: MahasiswaStatusRow[], permohonan: PermohonanView[] }

export async function fetchDataWali(user: User): Promise<DataWali> {
  if (!USE_MOCK)
    return http<DataWali>('/akademik/layanan/wali')
  await mockDelay(400)
  const dosen = dosenByUsername(user.username)
  const mhs = mockTable('mahasiswa').filter(m => m.dosenWaliId === dosen.id)
  const ids = new Set(mhs.map(m => m.id))
  return {
    mahasiswa: mhs.map(rowStatus).sort((a, b) => a.nim.localeCompare(b.nim)),
    permohonan: db.permohonan.filter(p => p.kategori === 'status' && ids.has(p.mahasiswaId)).map(p => toView(p)).sort(terbaruDulu),
  }
}

export async function putuskanWali(user: User, id: string, input: PutusanInput): Promise<PermohonanView> {
  if (!USE_MOCK)
    return post<PermohonanView>(`layanan/${id}/wali`, input)
  await mockDelay(400)
  const dosen = dosenByUsername(user.username)
  const p = db.permohonan.find(x => x.id === id)
  if (!p || cari('mahasiswa', p.mahasiswaId)?.dosenWaliId !== dosen.id)
    throw new ApiError('Mahasiswa ini bukan mahasiswa wali Anda.', 403, 'FORBIDDEN')
  if (p.tahap !== 'wali')
    throw konflik('Permohonan ini tidak sedang menunggu dosen wali.')
  if (!input.setuju && !input.catatan.trim())
    throw invalid('Tuliskan alasan penolakan.')
  p.tahap = input.setuju ? 'admin' : 'ditolak'
  p.catatan = input.setuju ? undefined : input.catatan.trim()
  log(p, str(dosen.nama), input.setuju ? 'Dosen wali menyetujui' : 'Dosen wali menolak', input.catatan)
  persist()
  return toView(p)
}

// =====================================================================
// ADMIN
// =====================================================================

function dalamWilayah(scope: AdminScope | undefined, mhs?: MasterRecord) {
  const prodi = allowedProdiIds(scope, mockTable('prodi'))
  return !!mhs && (!prodi || prodi.has(str(mhs.prodiId)))
}
function pastikanWilayah(scope: AdminScope | undefined, mhs?: MasterRecord): asserts mhs is MasterRecord {
  if (!mhs)
    throw new ApiError('Mahasiswa tidak ditemukan.', 404)
  if (!dalamWilayah(scope, mhs))
    throw new ApiError('Mahasiswa ini berada di luar wilayah Anda.', 403, 'FORBIDDEN')
}

export async function fetchPermohonanAdmin(user: User, kategori: Permohonan['kategori']): Promise<PermohonanView[]> {
  if (!USE_MOCK)
    return http<PermohonanView[]>(`/akademik/layanan/admin?kategori=${kategori}`)
  await mockDelay(400)
  return db.permohonan
    .filter(p => p.kategori === kategori && dalamWilayah(user.adminScope, cari('mahasiswa', p.mahasiswaId)))
    .map(p => toView(p, true))
    .sort(terbaruDulu)
}

export async function putuskanPermohonan(user: User, id: string, input: PutusanInput): Promise<PermohonanView> {
  if (!USE_MOCK)
    return post<PermohonanView>(`layanan/${id}/keputusan`, input)
  await mockDelay(500)
  const p = db.permohonan.find(x => x.id === id)
  if (!p)
    throw new ApiError('Permohonan tidak ditemukan.', 404)
  const mhs = cari('mahasiswa', p.mahasiswaId)
  pastikanWilayah(user.adminScope, mhs)
  if (p.tahap !== 'admin')
    throw konflik('Permohonan ini tidak sedang menunggu admin.')
  const aturan = p.kategori === 'status' ? jenisStatus[p.jenis as JenisStatus] : null
  if (aturan?.khususUniversitas && levelOf(user.adminScope) !== 'universitas')
    throw new ApiError('Permohonan ini diputuskan oleh Admin Universitas.', 403, 'FORBIDDEN')

  if (!input.setuju) {
    if (!input.catatan.trim())
      throw invalid('Tuliskan alasan penolakan.')
    p.tahap = 'ditolak'
    p.catatan = input.catatan.trim()
    log(p, user.name, 'Permohonan ditolak', input.catatan)
  }
  else if (aturan) {
    const belum = cekSyarat(mhs, p.jenis as JenisStatus, true).filter(s => !s.terpenuhi)
    if (belum.length)
      throw invalid(`Tidak bisa disetujui: ${belum.map(s => `${s.nama.toLowerCase()} (${s.keterangan.toLowerCase()})`).join(', ')}.`)
    const noSk = input.noSk?.trim()
    if (!noSk)
      throw invalid('Nomor SK wajib diisi.')
    terapkanStatus(mhs, statusByKode(aturan.ke)!, { oleh: user.name, alasan: p.keperluan, noSk })
    p.noSk = noSk
    p.tahap = 'selesai'
    log(p, user.name, 'Permohonan disetujui', input.catatan)
  }
  else {
    terbitkan(db.permohonan, p)
    p.tahap = 'selesai'
    log(p, user.name, 'Surat diterbitkan', input.catatan)
  }
  persist()
  return toView(p, true)
}

export async function fetchStatusMahasiswa(user: User): Promise<MahasiswaStatusRow[]> {
  if (!USE_MOCK)
    return http<MahasiswaStatusRow[]>('/akademik/status-mahasiswa')
  await mockDelay(400)
  return mockTable('mahasiswa').filter(m => dalamWilayah(user.adminScope, m)).map(rowStatus).sort((a, b) => a.nim.localeCompare(b.nim))
}

/** Penetapan langsung oleh admin, mis. non-aktif karena tidak registrasi atau drop-out. */
export async function ubahStatus(user: User, mahasiswaId: string, input: UbahStatusInput): Promise<MahasiswaStatusRow> {
  if (!USE_MOCK)
    return post<MahasiswaStatusRow>(`status-mahasiswa/${mahasiswaId}`, input)
  await mockDelay(450)
  const mhs = cari('mahasiswa', mahasiswaId)
  pastikanWilayah(user.adminScope, mhs)
  const lama = statusMhs(mhs)
  const baru = cari('status-mahasiswa', input.statusId)
  if (!baru || baru.id === lama?.id)
    throw invalid('Pilih status baru.')
  if (baru.kode === 'L' || lama?.kode === 'L')
    throw konflik('Status lulus hanya berubah lewat proses yudisium.')
  if ((baru.akhir || lama?.akhir) && levelOf(user.adminScope) !== 'universitas')
    throw new ApiError(`Status ${str((baru.akhir ? baru : lama)?.nama)} hanya bisa diubah Admin Universitas.`, 403, 'FORBIDDEN')
  if (db.permohonan.some(p => p.mahasiswaId === mhs.id && p.kategori === 'status' && berjalan(p)))
    throw konflik('Mahasiswa ini punya permohonan status yang masih diproses. Putuskan permohonannya lebih dulu.')
  if (!input.alasan.trim())
    throw invalid('Alasan wajib diisi.')
  if (baru.akhir && !input.noSk.trim())
    throw invalid('Nomor SK wajib diisi untuk status akhir.')
  terapkanStatus(mhs, baru, { oleh: user.name, alasan: input.alasan.trim(), noSk: input.noSk.trim() })
  persist()
  return rowStatus(mhs)
}
