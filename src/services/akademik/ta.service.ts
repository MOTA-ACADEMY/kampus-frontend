import type { AdminScope, User } from '@/types/auth'
import type { BerkasKp } from '@/types/kp'
import type { MasterRecord } from '@/types/master'
import type { TaHasilUjian, TaJadwal, TaPengajuanInput, TaPengaturan, TaUjianJenis, TaUjianView, TaView, TugasAkhir } from '@/types/ta'
import { USE_MOCK } from '@/config/site'
import { allowedProdiIds } from '@/lib/admin-scope'
import { tanggalLokal, waktuLokal } from '@/lib/format'
import { toMinutes } from '@/lib/jadwal'
import { UJIAN_TA } from '@/types/ta'
import { ApiError, http, mockDelay } from '../http'
import { cekBentrokUjian } from './jadwal-ujian.mock'
import { mockTable } from './master.service'
import { ringkasan } from './nilai.mock'
import { clone, dosenByUsername, mahasiswaByNim, periodeAktif } from './perkuliahan.mock'
import { db, persist } from './ta.mock'

/*
 * Tugas Akhir: pengajuan judul → ujian proposal → seminar hasil → ujian akhir → dokumen final → selesai.
 * Tiap ujian: bimbingan (logbook) → pendaftaran → persetujuan SEMUA pembimbing → jadwal → hasil.
 * Tidak lulus = mendaftar ujian yang sama lagi. Aturan angka dari master "Pengaturan Tugas Akhir".
 *
 * Kontrak endpoint backend (rencana), user & peran dari sesi:
 * Mahasiswa
 *   GET  /akademik/ta                               -> TaSaya
 *   PUT  /akademik/ta/pengajuan     body: TaPengajuanInput & { ajukan }                  -> TaSaya
 *   POST /akademik/ta/logbook       body: { tanggal, topik, uraian, pembimbingId }       -> TaSaya
 *   PUT  /akademik/ta/logbook/:id   body: { tanggal, topik, uraian, pembimbingId }       -> TaSaya  (hanya entri berstatus revisi)
 *   POST /akademik/ta/ujian/daftar  body: { naskah }                                     -> TaSaya  (ujian = tahap berjalan)
 *   PUT  /akademik/ta/dokumen-final body: { berkas, ajukan }                             -> TaSaya
 * Dosen pembimbing
 *   GET  /akademik/ta/bimbingan                     -> TaView[]
 *   POST /akademik/ta/:id/logbook/:logId/review     body: { status, catatan }            -> TaView
 *   POST /akademik/ta/:id/ujian/persetujuan         body: { setuju, catatan }            -> TaView
 * Admin / TU (dibatasi wilayah prodi)
 *   GET  /akademik/ta/admin                         -> TaView[]
 *   POST /akademik/ta/:id/pengajuan/keputusan       body: { setuju, pembimbingIds, catatan } -> TaView
 *   POST /akademik/ta/:id/ujian/jadwal              body: TaJadwal                       -> TaView (409 bila bentrok)
 *   POST /akademik/ta/:id/ujian/hasil               body: { hasil, nilai, catatan }      -> TaView
 *   POST /akademik/ta/:id/dokumen-final/verifikasi  body: { setuju, catatan }            -> TaView
 */

export interface LogbookTaInput { tanggal: string, topik: string, uraian: string, pembimbingId: string }

export interface TaSaya {
  ta: TaView | null
  /** Sebutan karya sesuai jenjang: "Skripsi", "Tesis", ... */
  karya: string
  pengaturan: TaPengaturan
  dosen: { id: string, nama: string }[]
}

const str = (v: unknown) => (v === undefined || v === null ? '' : String(v))
const cari = (entity: string, id: unknown) => mockTable(entity).find(r => r.id === id)
const namaDosen = (id: string) => str(cari('dosen', id)?.nama)
const post = <T>(path: string, body: unknown, method = 'POST') => http<T>(`/akademik/ta${path}`, { method, body: JSON.stringify(body) })

function log(ta: TugasAkhir, oleh: string, aksi: string, catatan?: string) {
  ta.riwayat.push({ waktu: waktuLokal(), oleh, aksi, catatan: catatan?.trim() || undefined })
}
const invalid = (pesan: string) => new ApiError(pesan, 422, 'TA_INVALID')
const konflik = (pesan: string) => new ApiError(pesan, 409)

// =====================================================================
// Aturan & tampilan
// =====================================================================

export function pengaturanTa(): TaPengaturan {
  const p = mockTable('pengaturan-ta')[0]
  const angka = (key: string, bawaan: number) => Math.floor(Number(p?.[key] ?? bawaan))
  return {
    minPembimbing: angka('minPembimbing', 2),
    minPenguji: angka('minPenguji', 2),
    minBimbingan: { proposal: angka('minBimbinganProposal', 3), hasil: angka('minBimbinganHasil', 3), akhir: angka('minBimbinganAkhir', 3) },
    nilaiLulus: Number(p?.nilaiLulus ?? 55),
  }
}

function jenjangMhs(mhs: MasterRecord) {
  return str(cari('jenjang', cari('prodi', mhs.prodiId)?.jenjangId)?.nama)
}

function karyaUntuk(jenjang: string) {
  return ({ S1: 'Skripsi', S2: 'Tesis', S3: 'Disertasi' } as Record<string, string>)[jenjang] ?? 'Tugas Akhir'
}

function labelUjian(jenis: TaUjianJenis, karya: string) {
  return jenis === 'proposal' ? 'Ujian Proposal' : jenis === 'hasil' ? 'Seminar Hasil' : `Ujian ${karya}`
}

/** Dosen aktif di fakultas yang sama (pembimbing/penguji lintas prodi diperbolehkan). */
function kandidatDosen(mhs: MasterRecord) {
  const fakultasId = cari('prodi', mhs.prodiId)?.fakultasId
  const prodi = new Set(mockTable('prodi').filter(p => p.fakultasId === fakultasId).map(p => p.id))
  return mockTable('dosen').filter(d => d.status === 'Aktif' && prodi.has(str(d.prodiId)))
}

/** Ujian yang sedang berjalan, atau null di tahap pengajuan/dokumen/selesai. */
function ujianBerjalan(ta: TugasAkhir): TaUjianJenis | null {
  return UJIAN_TA.find(j => j === ta.tahap) ?? null
}
const bimbinganDisetujui = (ta: TugasAkhir, jenis: TaUjianJenis) => ta.logbook.filter(l => l.ujian === jenis && l.status === 'disetujui').length
const bisaDaftar = (ta: TugasAkhir, jenis: TaUjianJenis) => ['belum', 'dikembalikan', 'mengulang'].includes(ta.ujian[jenis].status)

function statusUntuk(ta: TugasAkhir, karya: string): Pick<TaView, 'menunggu' | 'ringkasStatus'> {
  const jenis = ujianBerjalan(ta)
  if (jenis) {
    const label = labelUjian(jenis, karya)
    const n = bimbinganDisetujui(ta, jenis)
    const min = pengaturanTa().minBimbingan[jenis]
    switch (ta.ujian[jenis].status) {
      case 'menunggu-pembimbing': return { menunggu: 'pembimbing', ringkasStatus: `${label}: menunggu persetujuan pembimbing` }
      case 'menunggu-jadwal': return { menunggu: 'admin', ringkasStatus: `${label}: menunggu jadwal` }
      case 'dijadwalkan': return { menunggu: 'admin', ringkasStatus: `${label}: dijadwalkan` }
      case 'dikembalikan': return { menunggu: 'mahasiswa', ringkasStatus: `${label}: pendaftaran dikembalikan` }
      case 'mengulang': return { menunggu: 'mahasiswa', ringkasStatus: `${label}: mengulang` }
      default: return {
        menunggu: ta.logbook.some(l => l.status === 'menunggu') ? 'pembimbing' : 'mahasiswa',
        ringkasStatus: n >= min ? `Siap daftar ${label}` : `Bimbingan ${label} ${n}/${min}`,
      }
    }
  }
  if (ta.tahap === 'pengajuan') {
    return {
      menunggu: ta.pengajuan.status === 'diajukan' ? 'admin' : 'mahasiswa',
      ringkasStatus: { draft: 'Draf pengajuan', diajukan: 'Menunggu persetujuan judul', disetujui: 'Judul disetujui', ditolak: 'Pengajuan dikembalikan' }[ta.pengajuan.status],
    }
  }
  if (ta.tahap === 'dokumen-final') {
    return {
      menunggu: ta.dokumenFinal.status === 'diajukan' ? 'admin' : 'mahasiswa',
      ringkasStatus: { belum: 'Unggah dokumen final', diajukan: 'Menunggu verifikasi dokumen final', revisi: 'Dokumen final perlu revisi', diverifikasi: 'Dokumen final diverifikasi' }[ta.dokumenFinal.status],
    }
  }
  return { menunggu: null, ringkasStatus: 'Selesai' }
}

function toView(ta: TugasAkhir): TaView {
  const mhs = cari('mahasiswa', ta.mahasiswaId)!
  const prodi = cari('prodi', mhs.prodiId)
  const r = ringkasan(mhs)
  const jenjang = jenjangMhs(mhs)
  const karya = karyaUntuk(jenjang)
  const { minBimbingan } = pengaturanTa()
  const ujian = UJIAN_TA.map((jenis): TaUjianView => {
    const u = clone(ta.ujian[jenis])
    return {
      ...u,
      jenis,
      label: labelUjian(jenis, karya),
      ruang: u.jadwal ? str(cari('ruang', u.jadwal.ruangId)?.kode) : undefined,
      penguji: (u.jadwal?.pengujiIds ?? []).map(namaDosen),
      namaPersetujuan: u.persetujuan.map(p => ({ ...p, nama: namaDosen(p.dosenId) })),
      bimbinganDisetujui: bimbinganDisetujui(ta, jenis),
      minimalBimbingan: minBimbingan[jenis],
    }
  })
  return {
    ...clone(ta),
    logbook: ta.logbook.map(l => ({ ...clone(l), pembimbing: namaDosen(l.pembimbingId) })),
    mahasiswa: {
      id: mhs.id,
      nim: str(mhs.nim),
      nama: str(mhs.nama),
      prodi: str(prodi?.nama),
      fakultasId: str(prodi?.fakultasId),
      jenjang,
      semesterKe: r.semesterKe,
      ipk: r.ipk,
      sksLulus: r.sksLulus,
    },
    karya,
    langkah: [{ key: 'pengajuan', label: 'Pengajuan' }, ...ujian.map(u => ({ key: u.jenis, label: u.label })), { key: 'dokumen-final', label: 'Dokumen Final' }],
    pembimbing: (ta.tahap === 'pengajuan' ? ta.pengajuan.pembimbingIds : ta.pembimbingIds).filter(Boolean).map(id => ({ id, nama: namaDosen(id) })),
    ujian,
    dokumenWajib: [
      { id: 'proposal', nama: 'Naskah proposal final', wajib: true },
      { id: 'hasil', nama: 'Naskah seminar hasil final', wajib: true },
      { id: 'akhir', nama: `Naskah ${karya.toLowerCase()} final`, wajib: true },
      { id: 'pengesahan', nama: 'Lembar pengesahan', wajib: false },
    ],
    ...statusUntuk(ta, karya),
  }
}

// =====================================================================
// MAHASISWA
// =====================================================================

function taSaya(user: User): TaSaya {
  const mhs = mahasiswaByNim(user.username)
  const ta = db.ta.find(t => t.mahasiswaId === mhs.id)
  return {
    ta: ta ? toView(ta) : null,
    karya: karyaUntuk(jenjangMhs(mhs)),
    pengaturan: pengaturanTa(),
    dosen: kandidatDosen(mhs).map(d => ({ id: d.id, nama: str(d.nama) })),
  }
}

export async function fetchTaSaya(user: User): Promise<TaSaya> {
  if (!USE_MOCK)
    return http<TaSaya>('/akademik/ta')
  await mockDelay(400)
  return taSaya(user)
}

/** Pembimbing/penguji: tidak dobel, dosen aktif di fakultas, dan cukup jumlahnya. */
function cekDosen(ids: string[], mhs: MasterRecord, min: number, sebutan: string) {
  if (ids.length < min)
    throw invalid(`Pilih minimal ${min} dosen ${sebutan}.`)
  if (new Set(ids).size !== ids.length)
    throw invalid(`Dosen ${sebutan} tidak boleh sama.`)
  const boleh = new Set(kandidatDosen(mhs).map(d => d.id))
  if (ids.some(id => !boleh.has(id)))
    throw invalid(`Dosen ${sebutan} harus dosen aktif di fakultas mahasiswa.`)
}

export async function simpanPengajuanTa(user: User, input: TaPengajuanInput, ajukan: boolean): Promise<TaSaya> {
  if (!USE_MOCK)
    return post<TaSaya>('/pengajuan', { ...input, ajukan }, 'PUT')
  await mockDelay(500)
  const mhs = mahasiswaByNim(user.username)
  let ta = db.ta.find(t => t.mahasiswaId === mhs.id)
  if (ta && (ta.tahap !== 'pengajuan' || ta.pengajuan.status === 'diajukan'))
    throw konflik('Pengajuan judul sudah diproses dan tidak bisa diubah lagi.')
  if (!cari('status-mahasiswa', mhs.statusId)?.bolehKrs)
    throw new ApiError('Status Anda saat ini tidak memungkinkan pengajuan tugas akhir.', 403, 'FORBIDDEN')

  const isi: TaPengajuanInput = {
    judul: input.judul.trim(),
    latarBelakang: input.latarBelakang.trim(),
    deskripsi: input.deskripsi.trim(),
    pembimbingIds: input.pembimbingIds.filter(Boolean),
  }
  if (ajukan) {
    if (!isi.judul || !isi.latarBelakang || !isi.deskripsi)
      throw invalid('Judul, latar belakang, dan deskripsi penelitian wajib diisi.')
    cekDosen(isi.pembimbingIds, mhs, pengaturanTa().minPembimbing, 'pembimbing')
  }

  if (!ta) {
    ta = {
      id: `ta-${mhs.nim}`,
      mahasiswaId: mhs.id,
      periodeId: periodeAktif().id,
      tahap: 'pengajuan',
      pengajuan: { ...isi, status: 'draft' },
      pembimbingIds: [],
      logbook: [],
      ujian: { proposal: { status: 'belum', persetujuan: [] }, hasil: { status: 'belum', persetujuan: [] }, akhir: { status: 'belum', persetujuan: [] } },
      dokumenFinal: { status: 'belum', berkas: {} },
      riwayat: [],
    }
    db.ta.push(ta)
  }
  // Draf perbaikan tetap berstatus "ditolak" supaya catatan admin masih terlihat
  Object.assign(ta.pengajuan, isi)
  if (ajukan) {
    ta.pengajuan.status = 'diajukan'
    ta.pengajuan.catatanAdmin = undefined
    log(ta, str(mhs.nama), 'Mengajukan judul tugas akhir')
  }
  persist()
  return taSaya(user)
}

function taMahasiswa(user: User) {
  const mhs = mahasiswaByNim(user.username)
  const ta = db.ta.find(t => t.mahasiswaId === mhs.id)
  if (!ta)
    throw new ApiError('Anda belum mengajukan tugas akhir.', 404)
  return { ta, nama: str(mhs.nama) }
}

function cekLogbook(ta: TugasAkhir, e: LogbookTaInput) {
  if (!e.tanggal || !e.topik.trim() || !e.uraian.trim())
    throw invalid('Tanggal, topik, dan uraian bimbingan wajib diisi.')
  if (e.tanggal > tanggalLokal())
    throw invalid('Tanggal bimbingan tidak boleh di masa depan.')
  if (!ta.pembimbingIds.includes(e.pembimbingId))
    throw invalid('Pilih pembimbing yang ditemui.')
  return { tanggal: e.tanggal, topik: e.topik.trim(), uraian: e.uraian.trim(), pembimbingId: e.pembimbingId, status: 'menunggu' as const }
}

/** Tanpa `id` = catatan baru; dengan `id` = memperbaiki catatan yang diminta revisi. */
export async function simpanLogbookTa(user: User, entry: LogbookTaInput, id?: string): Promise<TaSaya> {
  if (!USE_MOCK)
    return post<TaSaya>(id ? `/logbook/${id}` : '/logbook', entry, id ? 'PUT' : 'POST')
  await mockDelay(400)
  const { ta, nama } = taMahasiswa(user)
  const jenis = ujianBerjalan(ta)
  if (!jenis || !bisaDaftar(ta, jenis))
    throw konflik('Bimbingan hanya bisa dicatat sebelum mendaftar ujian.')
  const isi = cekLogbook(ta, entry)
  if (id) {
    const l = ta.logbook.find(x => x.id === id)
    if (l?.status !== 'revisi')
      throw konflik('Hanya catatan yang diminta revisi yang bisa diubah.')
    Object.assign(l, isi)
  }
  else {
    ta.logbook.push({ id: `log-${crypto.randomUUID().slice(0, 8)}`, ujian: jenis, ...isi })
  }
  ta.logbook.sort((a, b) => a.tanggal.localeCompare(b.tanggal))
  log(ta, nama, `${id ? 'Memperbaiki' : 'Mencatat'} bimbingan: ${isi.topik}`)
  persist()
  return taSaya(user)
}

export async function daftarUjianTa(user: User, naskah?: BerkasKp): Promise<TaSaya> {
  if (!USE_MOCK)
    return post<TaSaya>('/ujian/daftar', { naskah })
  await mockDelay(500)
  const { ta, nama } = taMahasiswa(user)
  const jenis = ujianBerjalan(ta)
  if (!jenis || !bisaDaftar(ta, jenis))
    throw konflik('Pendaftaran ujian tidak tersedia pada tahap ini.')
  const min = pengaturanTa().minBimbingan[jenis]
  const n = bimbinganDisetujui(ta, jenis)
  if (n < min)
    throw invalid(`Butuh minimal ${min} bimbingan disetujui (saat ini ${n}).`)
  if (!naskah)
    throw invalid('Unggah naskah yang akan diujikan.')
  ta.ujian[jenis] = { status: 'menunggu-pembimbing', naskah: clone(naskah), persetujuan: ta.pembimbingIds.map(dosenId => ({ dosenId, status: 'menunggu' })) }
  log(ta, nama, `Mendaftar ${toView(ta).ujian.find(u => u.jenis === jenis)!.label}`)
  persist()
  return taSaya(user)
}

export async function simpanDokumenFinalTa(user: User, berkas: Record<string, BerkasKp>, ajukan: boolean): Promise<TaSaya> {
  if (!USE_MOCK)
    return post<TaSaya>('/dokumen-final', { berkas, ajukan }, 'PUT')
  await mockDelay(500)
  const { ta, nama } = taMahasiswa(user)
  if (ta.tahap !== 'dokumen-final' || !['belum', 'revisi'].includes(ta.dokumenFinal.status))
    throw konflik('Dokumen final tidak bisa diubah pada tahap ini.')
  const kurang = toView(ta).dokumenWajib.filter(d => d.wajib && !berkas[d.id])
  if (ajukan && kurang.length)
    throw invalid(`Lengkapi dokumen: ${kurang.map(d => d.nama).join(', ')}.`)
  ta.dokumenFinal.berkas = clone(berkas)
  if (ajukan) {
    ta.dokumenFinal.status = 'diajukan'
    ta.dokumenFinal.catatanAdmin = undefined
    log(ta, nama, 'Mengajukan dokumen final')
  }
  persist()
  return taSaya(user)
}

// =====================================================================
// DOSEN PEMBIMBING
// =====================================================================

export async function fetchBimbinganTa(user: User): Promise<TaView[]> {
  if (!USE_MOCK)
    return http<TaView[]>('/akademik/ta/bimbingan')
  await mockDelay(400)
  const dosen = dosenByUsername(user.username)
  return db.ta.filter(t => t.pembimbingIds.includes(dosen.id)).map(toView)
}

function taPembimbing(user: User, id: string) {
  const dosen = dosenByUsername(user.username)
  const ta = db.ta.find(t => t.id === id)
  if (!ta?.pembimbingIds.includes(dosen.id))
    throw new ApiError('Anda bukan pembimbing tugas akhir ini.', 403, 'FORBIDDEN')
  return { ta, dosen }
}

export async function reviewLogbookTa(user: User, id: string, logId: string, status: 'disetujui' | 'revisi', catatan?: string): Promise<TaView> {
  if (!USE_MOCK)
    return post<TaView>(`/${id}/logbook/${logId}/review`, { status, catatan })
  await mockDelay(350)
  const { ta, dosen } = taPembimbing(user, id)
  const l = ta.logbook.find(x => x.id === logId)
  if (!l || l.pembimbingId !== dosen.id)
    throw new ApiError('Catatan bimbingan ini ditujukan ke pembimbing lain.', 403, 'FORBIDDEN')
  if (l.status !== 'menunggu')
    throw konflik('Catatan bimbingan ini sudah diperiksa.')
  if (status === 'revisi' && !catatan?.trim())
    throw invalid('Tuliskan catatan revisi untuk mahasiswa.')
  l.status = status
  l.catatanDosen = catatan?.trim() || undefined
  log(ta, str(dosen.nama), `${status === 'disetujui' ? 'Menyetujui' : 'Meminta revisi'} bimbingan: ${l.topik}`, catatan)
  persist()
  return toView(ta)
}

export async function putuskanUjianPembimbing(user: User, id: string, setuju: boolean, catatan?: string): Promise<TaView> {
  if (!USE_MOCK)
    return post<TaView>(`/${id}/ujian/persetujuan`, { setuju, catatan })
  await mockDelay(400)
  const { ta, dosen } = taPembimbing(user, id)
  const jenis = ujianBerjalan(ta)
  const u = jenis && ta.ujian[jenis]
  const p = u && u.status === 'menunggu-pembimbing' ? u.persetujuan.find(x => x.dosenId === dosen.id) : undefined
  if (!u || p?.status !== 'menunggu')
    throw konflik('Pendaftaran ujian ini tidak sedang menunggu persetujuan Anda.')
  if (!setuju && !catatan?.trim())
    throw invalid('Tuliskan alasan agar mahasiswa bisa memperbaiki.')
  p.status = setuju ? 'disetujui' : 'dikembalikan'
  p.catatan = catatan?.trim() || undefined
  if (!setuju)
    u.status = 'dikembalikan'
  else if (u.persetujuan.every(x => x.status === 'disetujui'))
    u.status = 'menunggu-jadwal'
  const label = toView(ta).ujian.find(x => x.jenis === jenis)!.label
  log(ta, str(dosen.nama), `${setuju ? 'Menyetujui' : 'Mengembalikan'} pendaftaran ${label}`, catatan)
  persist()
  return toView(ta)
}

// =====================================================================
// ADMIN / TU
// =====================================================================

const namaAdmin = (scope?: AdminScope) => (scope?.level === 'prodi' ? 'Admin Prodi' : scope?.level === 'fakultas' ? 'Admin Fakultas' : 'Admin Universitas')

function dalamWilayah(ta: TugasAkhir, scope?: AdminScope) {
  const prodi = allowedProdiIds(scope, mockTable('prodi'))
  return !prodi || prodi.has(str(cari('mahasiswa', ta.mahasiswaId)?.prodiId))
}

function taAdmin(scope: AdminScope | undefined, id: string) {
  const ta = db.ta.find(t => t.id === id)
  if (!ta)
    throw new ApiError('Tugas akhir tidak ditemukan.', 404)
  if (!dalamWilayah(ta, scope))
    throw new ApiError('Tugas akhir ini berada di luar wilayah Anda.', 403, 'FORBIDDEN')
  return { ta, mhs: cari('mahasiswa', ta.mahasiswaId)! }
}

export async function fetchTaAdmin(scope?: AdminScope): Promise<{ items: TaView[], pengaturan: TaPengaturan }> {
  if (!USE_MOCK)
    return http('/akademik/ta/admin')
  await mockDelay(400)
  return { items: db.ta.filter(t => t.pengajuan.status !== 'draft' && dalamWilayah(t, scope)).map(toView), pengaturan: pengaturanTa() }
}

export async function putuskanPengajuanTa(scope: AdminScope | undefined, id: string, input: { setuju: boolean, pembimbingIds: string[], catatan?: string }): Promise<TaView> {
  if (!USE_MOCK)
    return post<TaView>(`/${id}/pengajuan/keputusan`, input)
  await mockDelay(450)
  const { ta, mhs } = taAdmin(scope, id)
  if (ta.tahap !== 'pengajuan' || ta.pengajuan.status !== 'diajukan')
    throw konflik('Pengajuan ini tidak sedang menunggu persetujuan.')
  if (input.setuju) {
    const ids = input.pembimbingIds.filter(Boolean)
    cekDosen(ids, mhs, pengaturanTa().minPembimbing, 'pembimbing')
    ta.pembimbingIds = ids
    ta.pengajuan.status = 'disetujui'
    ta.tahap = 'proposal'
    log(ta, namaAdmin(scope), `Judul disetujui, pembimbing: ${ids.map(namaDosen).join('; ')}`, input.catatan)
  }
  else {
    if (!input.catatan?.trim())
      throw invalid('Tuliskan alasan pengajuan dikembalikan.')
    ta.pengajuan.status = 'ditolak'
    ta.pengajuan.catatanAdmin = input.catatan.trim()
    log(ta, namaAdmin(scope), 'Pengajuan judul dikembalikan', input.catatan)
  }
  persist()
  return toView(ta)
}

export async function jadwalkanUjianTa(scope: AdminScope | undefined, id: string, jadwal: TaJadwal): Promise<TaView> {
  if (!USE_MOCK)
    return post<TaView>(`/${id}/ujian/jadwal`, jadwal)
  await mockDelay(450)
  const { ta, mhs } = taAdmin(scope, id)
  const jenis = ujianBerjalan(ta)
  const u = jenis && ta.ujian[jenis]
  if (!u || (u.status !== 'menunggu-jadwal' && u.status !== 'dijadwalkan'))
    throw konflik('Pendaftaran ujian belum disetujui semua pembimbing atau ujian sudah selesai.')
  if (!jadwal.tanggal || !jadwal.mulai || !jadwal.selesai || !jadwal.ruangId)
    throw invalid('Tanggal, jam, dan ruang wajib diisi.')
  if (jadwal.tanggal < tanggalLokal())
    throw invalid('Tanggal ujian tidak boleh di masa lalu.')
  if (toMinutes(jadwal.selesai) <= toMinutes(jadwal.mulai))
    throw invalid('Jam selesai harus setelah jam mulai.')
  cekDosen(jadwal.pengujiIds, mhs, pengaturanTa().minPenguji, 'penguji')
  if (jadwal.pengujiIds.some(x => ta.pembimbingIds.includes(x)))
    throw invalid('Dosen pembimbing tidak boleh menjadi penguji.')
  cekBentrokUjian({ ...jadwal, kecuali: ta.id, dosenIds: [...jadwal.pengujiIds, ...ta.pembimbingIds] })
  const label = toView(ta).ujian.find(x => x.jenis === jenis)!.label
  log(ta, namaAdmin(scope), `${u.status === 'dijadwalkan' ? 'Mengubah jadwal' : 'Menjadwalkan'} ${label}`)
  u.jadwal = clone(jadwal)
  u.status = 'dijadwalkan'
  persist()
  return toView(ta)
}

export async function inputHasilUjianTa(scope: AdminScope | undefined, id: string, input: { hasil: TaHasilUjian, nilai: number, catatan?: string }): Promise<TaView> {
  if (!USE_MOCK)
    return post<TaView>(`/${id}/ujian/hasil`, input)
  await mockDelay(450)
  const { ta } = taAdmin(scope, id)
  const jenis = ujianBerjalan(ta)
  const u = jenis && ta.ujian[jenis]
  if (!jenis || u?.status !== 'dijadwalkan')
    throw konflik('Hasil hanya bisa diinput untuk ujian yang sudah dijadwalkan.')
  if (!Number.isFinite(input.nilai) || input.nilai < 0 || input.nilai > 100)
    throw invalid('Nilai harus di antara 0 dan 100.')
  const { nilaiLulus } = pengaturanTa()
  const lulus = input.hasil !== 'tidak-lulus'
  if (lulus && input.nilai < nilaiLulus)
    throw invalid(`Nilai di bawah ${nilaiLulus} tidak bisa dinyatakan lulus.`)
  if (input.hasil !== 'lulus' && !input.catatan?.trim())
    throw invalid('Tuliskan catatan perbaikan untuk mahasiswa.')
  Object.assign(u, { hasil: input.hasil, nilai: input.nilai, catatan: input.catatan?.trim() || undefined, status: lulus ? 'lulus' : 'mengulang' })
  const label = toView(ta).ujian.find(x => x.jenis === jenis)!.label
  log(ta, namaAdmin(scope), `${label}: ${{ 'lulus': 'lulus', 'lulus-revisi': 'lulus dengan revisi', 'tidak-lulus': 'tidak lulus' }[input.hasil]} (nilai ${input.nilai})`, input.catatan)
  if (lulus)
    ta.tahap = UJIAN_TA[UJIAN_TA.indexOf(jenis) + 1] ?? 'dokumen-final'
  persist()
  return toView(ta)
}

export async function verifikasiDokumenTa(scope: AdminScope | undefined, id: string, setuju: boolean, catatan?: string): Promise<TaView> {
  if (!USE_MOCK)
    return post<TaView>(`/${id}/dokumen-final/verifikasi`, { setuju, catatan })
  await mockDelay(450)
  const { ta } = taAdmin(scope, id)
  if (ta.dokumenFinal.status !== 'diajukan')
    throw konflik('Dokumen final tidak sedang menunggu verifikasi.')
  if (setuju) {
    // Nilai akhir = nilai ujian skripsi/tesis/disertasi
    const angka = ta.ujian.akhir.nilai ?? 0
    const skala = [...mockTable('skala-nilai')].sort((a, b) => Number(b.nilaiMin) - Number(a.nilaiMin)).find(s => angka >= Number(s.nilaiMin))
    ta.dokumenFinal.status = 'diverifikasi'
    ta.tahap = 'selesai'
    ta.nilaiAkhir = { angka, huruf: str(skala?.huruf) || '—' }
    log(ta, namaAdmin(scope), `Dokumen final diverifikasi, tugas akhir selesai (nilai ${ta.nilaiAkhir.huruf})`, catatan)
  }
  else {
    if (!catatan?.trim())
      throw invalid('Tuliskan bagian yang perlu direvisi.')
    ta.dokumenFinal.status = 'revisi'
    ta.dokumenFinal.catatanAdmin = catatan.trim()
    log(ta, namaAdmin(scope), 'Dokumen final perlu revisi', catatan)
  }
  persist()
  return toView(ta)
}
