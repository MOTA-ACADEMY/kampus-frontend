import type { AdminScope, User } from '@/types/auth'
import type { BerkasKp, KerjaPraktek, KpView, LogbookEntry, PersyaratanStatus } from '@/types/kp'
import type { MasterRecord } from '@/types/master'
import { USE_MOCK } from '@/config/site'
import { allowedProdiIds } from '@/lib/admin-scope'
import { bentrok, toMinutes } from '@/lib/jadwal'
import { seedKp } from '@/mocks/akademik/kp'
import { loadDemo, saveDemo } from '@/mocks/demo-store'
import { DOKUMEN_FINAL } from '@/types/kp'
import { ApiError, http, mockDelay } from '../http'
import { mockTable } from './master.service'
import { clone, db as perkuliahan, dosenByUsername, krsAktif, mahasiswaByNim, nilaiTerbaik, periodeAktif, ringkasan } from './perkuliahan.mock'

/*
 * Kerja Praktek: pengajuan → bimbingan (logbook) → seminar → dokumen final → selesai.
 *
 * Kontrak endpoint backend (rencana), user & peran dari sesi:
 * Mahasiswa
 *   GET  /akademik/kp                              -> KpSaya
 *   PUT  /akademik/kp/pengajuan   body: PengajuanInput & { ajukan } -> KpView
 *   POST /akademik/kp/logbook     body: { tanggal, topik, uraian }  -> KpView
 *   PUT  /akademik/kp/logbook/:id body: { tanggal, topik, uraian }  -> KpView   (hanya entri berstatus revisi)
 *   POST /akademik/kp/seminar     body: { judulLaporan, draftLaporan } -> KpView
 *   PUT  /akademik/kp/dokumen-final body: { berkas, ajukan }        -> KpView
 * Dosen pembimbing
 *   GET  /akademik/kp/bimbingan                    -> KpView[]
 *   POST /akademik/kp/:id/logbook/:logId/review  body: { status, catatan } -> KpView
 *   POST /akademik/kp/:id/seminar/persetujuan    body: { setuju, catatan } -> KpView
 * Admin (dibatasi wilayah prodi)
 *   GET  /akademik/kp/admin                        -> KpView[]
 *   GET  /akademik/kp/:id/persyaratan              -> PersyaratanStatus[]
 *   POST /akademik/kp/:id/pengajuan/keputusan    body: { setuju, pembimbingId, catatan } -> KpView
 *   POST /akademik/kp/:id/seminar/jadwal         body: { tanggal, mulai, selesai, ruangId, pengujiIds } -> KpView (409 bila bentrok)
 *   POST /akademik/kp/:id/seminar/nilai          body: { nilai, catatan } -> KpView
 *   POST /akademik/kp/:id/dokumen-final/verifikasi body: { setuju, catatan } -> KpView
 * Berkas diunggah lewat endpoint unggah terpisah (multipart); di sini hanya metadata.
 */

/** Minimal bimbingan disetujui sebelum boleh daftar seminar (template "Kartu/Logbook Bimbingan"). */
export const MINIMAL_BIMBINGAN = 8

const str = (v: unknown) => (v === undefined || v === null ? '' : String(v))
const byId = (entity: string) => new Map(mockTable(entity).map(r => [r.id, r]))
const now = () => new Date().toISOString().slice(0, 19)

const DEMO_KEY = 'akademik.kp'
const db = loadDemo<{ kp: KerjaPraktek[] }>(DEMO_KEY, () => ({ kp: seedKp(mockTable, periodeAktif()) }))
const persist = () => saveDemo(DEMO_KEY, db)

function log(kp: KerjaPraktek, oleh: string, aksi: string, catatan?: string) {
  kp.riwayat.push({ waktu: now(), oleh, aksi, catatan: catatan?.trim() || undefined })
}

// =====================================================================
// Persyaratan
// =====================================================================

/**
 * Cek persyaratan KP dari master "Persyaratan KP" prodi mahasiswa.
 * Persyaratan akademik yang dikenali dicek otomatis; lainnya ditandai "manual" (dicek admin).
 */
export function cekPersyaratan(mhs: MasterRecord, berkas: Record<string, BerkasKp> = {}): PersyaratanStatus[] {
  const r = ringkasan(mhs)
  const best = nilaiTerbaik(mhs)
  const krs = krsAktif(mhs.id)
  const mkKrs = new Set(krs ? perkuliahan.kelas.filter(k => krs.kelasIds.includes(k.id)).map(k => k.mataKuliahId) : [])
  const mk = mockTable('mata-kuliah').filter(m => m.prodiId === mhs.prodiId)

  return mockTable('persyaratan-kp')
    .filter(p => p.prodiId === mhs.prodiId)
    .map((p) => {
      const nama = str(p.nama)
      const base = { id: p.id, nama, jenis: p.jenis as 'Akademik' | 'Dokumen', wajib: !!p.wajib, ketentuan: str(p.nilai) }
      if (p.jenis === 'Dokumen') {
        const b = berkas[p.id]
        return { ...base, hasil: b ? 'terpenuhi' : 'belum', keterangan: b ? b.nama : 'Belum diunggah' } satisfies PersyaratanStatus
      }
      const sks = nama.match(/(\d+)\s*SKS/i)
      if (sks)
        return { ...base, hasil: r.sksLulus >= Number(sks[1]) ? 'terpenuhi' : 'belum', keterangan: `SKS lulus Anda: ${r.sksLulus}` } satisfies PersyaratanStatus
      const ipk = nama.match(/IPK\s*minimal\s*([\d.,]+)/i)
      if (ipk)
        return { ...base, hasil: r.ipk >= Number(ipk[1]!.replace(',', '.')) ? 'terpenuhi' : 'belum', keterangan: `IPK Anda: ${r.ipk.toFixed(2).replace('.', ',')}` } satisfies PersyaratanStatus
      const lulusMk = nama.match(/Lulus mata kuliah (.+)/i)
      if (lulusMk) {
        const target = mk.find(m => str(m.nama).toLowerCase() === lulusMk[1]!.trim().toLowerCase())
        const n = target ? best.get(target.id) : undefined
        const ok = !!n && n.bobot >= 2
        return { ...base, hasil: ok ? 'terpenuhi' : 'belum', keterangan: n ? `Nilai Anda: ${n.huruf}` : 'Belum pernah mengambil' } satisfies PersyaratanStatus
      }
      if (/KRS.*Kerja Praktek/i.test(nama)) {
        const kpMk = mk.find(m => /kerja praktek/i.test(str(m.nama)))
        const ok = !!kpMk && mkKrs.has(kpMk.id)
        return { ...base, hasil: ok ? 'terpenuhi' : 'belum', keterangan: ok ? `Tercantum di KRS (${krs?.status})` : 'Ambil MK Kerja Praktek di KRS semester ini' } satisfies PersyaratanStatus
      }
      return { ...base, hasil: 'manual', keterangan: 'Diperiksa admin prodi' } satisfies PersyaratanStatus
    })
}

// =====================================================================
// Tampilan
// =====================================================================

function menunggu(kp: KerjaPraktek): KpView['menunggu'] {
  switch (kp.tahap) {
    case 'pengajuan': return kp.pengajuan.status === 'diajukan' ? 'admin' : 'mahasiswa'
    case 'bimbingan': return kp.logbook.some(l => l.status === 'menunggu') ? 'pembimbing' : 'mahasiswa'
    case 'seminar':
      if (kp.seminar.status === 'menunggu-pembimbing')
        return 'pembimbing'
      if (kp.seminar.status === 'menunggu-jadwal' || kp.seminar.status === 'dijadwalkan')
        return 'admin'
      return 'mahasiswa'
    case 'dokumen-final': return kp.dokumenFinal.status === 'diajukan' ? 'admin' : 'mahasiswa'
    default: return null
  }
}

function ringkasStatus(kp: KerjaPraktek, disetujui: number): string {
  switch (kp.tahap) {
    case 'pengajuan': return { draft: 'Draf pengajuan', diajukan: 'Menunggu verifikasi pengajuan', disetujui: 'Pengajuan disetujui', ditolak: 'Pengajuan dikembalikan' }[kp.pengajuan.status]
    case 'bimbingan': return `Bimbingan ${disetujui}/${MINIMAL_BIMBINGAN}${kp.logbook.some(l => l.status === 'menunggu') ? ' · ada logbook menunggu' : ''}`
    case 'seminar': return {
      'belum': 'Siap daftar seminar',
      'menunggu-pembimbing': 'Seminar menunggu persetujuan pembimbing',
      'ditolak-pembimbing': 'Pendaftaran seminar dikembalikan',
      'menunggu-jadwal': 'Menunggu jadwal seminar',
      'dijadwalkan': 'Seminar dijadwalkan',
      'selesai': 'Seminar selesai',
    }[kp.seminar.status]
    case 'dokumen-final': return { belum: 'Unggah dokumen final', diajukan: 'Menunggu verifikasi dokumen final', revisi: 'Dokumen final perlu revisi', diverifikasi: 'Dokumen final diverifikasi' }[kp.dokumenFinal.status]
    default: return 'Selesai'
  }
}

function toView(kp: KerjaPraktek): KpView {
  const mhs = mockTable('mahasiswa').find(m => m.id === kp.mahasiswaId)!
  const dosen = byId('dosen')
  const ins = kp.pengajuan.instansiId ? byId('instansi-kp').get(kp.pengajuan.instansiId) : undefined
  const disetujui = kp.logbook.filter(l => l.status === 'disetujui').length
  return {
    ...clone(kp),
    mahasiswa: {
      id: mhs.id,
      nim: str(mhs.nim),
      nama: str(mhs.nama),
      prodi: str(byId('prodi').get(str(mhs.prodiId))?.nama),
      prodiId: str(mhs.prodiId),
      angkatan: Number(mhs.angkatan),
    },
    instansi: ins
      ? { nama: str(ins.nama), kota: str(ins.kota), mitra: true }
      : { nama: kp.pengajuan.instansiBaru?.nama ?? '—', kota: kp.pengajuan.instansiBaru?.kota ?? '', mitra: false },
    pembimbing: kp.pembimbingId ? str(dosen.get(kp.pembimbingId)?.nama) : undefined,
    usulanPembimbing: kp.pengajuan.usulanPembimbingId ? str(dosen.get(kp.pengajuan.usulanPembimbingId)?.nama) : undefined,
    logbookDisetujui: disetujui,
    minimalBimbingan: MINIMAL_BIMBINGAN,
    ruangSeminar: kp.seminar.jadwal ? str(byId('ruang').get(kp.seminar.jadwal.ruangId)?.kode) : undefined,
    penguji: (kp.seminar.jadwal?.pengujiIds ?? []).map(id => str(dosen.get(id)?.nama)),
    menunggu: menunggu(kp),
    ringkasStatus: ringkasStatus(kp, disetujui),
  }
}

const kpAktif = (mahasiswaId: string) => db.kp.find(k => k.mahasiswaId === mahasiswaId) ?? null

// =====================================================================
// MAHASISWA
// =====================================================================

export interface KpSaya {
  kp: KpView | null
  persyaratan: PersyaratanStatus[]
  instansi: { id: string, nama: string, kota: string, bidang: string }[]
  dosen: { id: string, nama: string }[]
  template: { id: string, nama: string, tahap: string, format: string, berkas: string }[]
  minimalBimbingan: number
}

function kpSaya(nim: string): KpSaya {
  const mhs = mahasiswaByNim(nim)
  const kp = kpAktif(mhs.id)
  return {
    kp: kp ? toView(kp) : null,
    persyaratan: cekPersyaratan(mhs, kp?.pengajuan.berkas),
    instansi: mockTable('instansi-kp').map(i => ({ id: i.id, nama: str(i.nama), kota: str(i.kota), bidang: str(i.bidang) })),
    dosen: mockTable('dosen').filter(d => d.prodiId === mhs.prodiId && d.status === 'Aktif').map(d => ({ id: d.id, nama: str(d.nama) })),
    template: mockTable('template-dokumen').map(t => ({ id: t.id, nama: str(t.nama), tahap: str(t.tahap), format: str(t.format), berkas: str(t.berkas) })),
    minimalBimbingan: MINIMAL_BIMBINGAN,
  }
}

export async function fetchKpSaya(user: User): Promise<KpSaya> {
  if (!USE_MOCK)
    return http<KpSaya>('/akademik/kp')
  await mockDelay(400)
  return kpSaya(user.username)
}

export interface PengajuanInput {
  instansiId?: string
  instansiBaru?: { nama: string, kota: string, alamat: string }
  bagian: string
  topik: string
  deskripsi: string
  mulai: string
  selesai: string
  pembimbingLapangan: { nama: string, jabatan: string, kontak: string }
  usulanPembimbingId?: string
  berkas: Record<string, BerkasKp>
}

export async function simpanPengajuan(user: User, input: PengajuanInput, ajukan: boolean): Promise<KpSaya> {
  if (!USE_MOCK)
    return http<KpSaya>('/akademik/kp/pengajuan', { method: 'PUT', body: JSON.stringify({ ...input, ajukan }) })
  await mockDelay(600)
  const mhs = mahasiswaByNim(user.username)
  let kp = kpAktif(mhs.id)
  if (kp && !(kp.tahap === 'pengajuan' && (kp.pengajuan.status === 'draft' || kp.pengajuan.status === 'ditolak')))
    throw new ApiError('Pengajuan KP sudah diproses dan tidak bisa diubah lagi.', 409)

  if (ajukan) {
    const errors: string[] = []
    if (!input.instansiId && !input.instansiBaru?.nama.trim())
      errors.push('Pilih instansi mitra atau isi instansi baru.')
    if (!input.topik.trim())
      errors.push('Topik / rencana kegiatan wajib diisi.')
    if (!input.mulai || !input.selesai)
      errors.push('Tanggal pelaksanaan wajib diisi.')
    else if (input.selesai <= input.mulai)
      errors.push('Tanggal selesai harus setelah tanggal mulai.')
    if (!input.pembimbingLapangan.nama.trim())
      errors.push('Nama pembimbing lapangan wajib diisi.')
    const belum = cekPersyaratan(mhs, input.berkas).filter(p => p.wajib && p.hasil === 'belum')
    for (const p of belum)
      errors.push(`Persyaratan belum terpenuhi: ${p.nama}.`)
    if (errors.length)
      throw new ApiError(errors.join(' '), 422, 'KP_INVALID')
  }

  if (!kp) {
    kp = {
      id: `kp-${mhs.nim}`,
      mahasiswaId: mhs.id,
      periodeId: periodeAktif().id,
      tahap: 'pengajuan',
      pengajuan: { status: 'draft', ...clone(input) },
      logbook: [],
      seminar: { status: 'belum' },
      dokumenFinal: { status: 'belum', berkas: {} },
      riwayat: [],
    }
    db.kp.push(kp)
  }
  else {
    kp.pengajuan = { ...kp.pengajuan, ...clone(input) }
  }
  if (ajukan) {
    kp.pengajuan.status = 'diajukan'
    kp.pengajuan.catatanAdmin = undefined
    log(kp, str(mhs.nama), 'Mengajukan KP')
  }
  else {
    kp.pengajuan.status = 'draft'
  }
  persist()
  return kpSaya(user.username)
}

function kpMahasiswa(user: User) {
  const mhs = mahasiswaByNim(user.username)
  const kp = kpAktif(mhs.id)
  if (!kp)
    throw new ApiError('Anda belum memiliki KP.', 404)
  return { mhs, kp }
}

function validLogbook(e: { tanggal: string, topik: string, uraian: string }) {
  if (!e.tanggal || !e.topik.trim() || !e.uraian.trim())
    throw new ApiError('Tanggal, topik, dan uraian bimbingan wajib diisi.', 422)
  if (e.tanggal > now().slice(0, 10))
    throw new ApiError('Tanggal bimbingan tidak boleh di masa depan.', 422)
}

export async function tambahLogbook(user: User, entry: { tanggal: string, topik: string, uraian: string }): Promise<KpSaya> {
  if (!USE_MOCK)
    return http<KpSaya>('/akademik/kp/logbook', { method: 'POST', body: JSON.stringify(entry) })
  await mockDelay(450)
  const { mhs, kp } = kpMahasiswa(user)
  if (kp.tahap !== 'bimbingan' && !(kp.tahap === 'seminar' && kp.seminar.status === 'belum'))
    throw new ApiError('Logbook hanya bisa diisi selama tahap bimbingan.', 409)
  validLogbook(entry)
  kp.logbook.push({ id: `log-${crypto.randomUUID().slice(0, 8)}`, tanggal: entry.tanggal, topik: entry.topik.trim(), uraian: entry.uraian.trim(), status: 'menunggu' })
  kp.logbook.sort((a, b) => a.tanggal.localeCompare(b.tanggal))
  log(kp, str(mhs.nama), `Menambah logbook: ${entry.topik.trim()}`)
  persist()
  return kpSaya(user.username)
}

export async function perbaikiLogbook(user: User, id: string, entry: { tanggal: string, topik: string, uraian: string }): Promise<KpSaya> {
  if (!USE_MOCK)
    return http<KpSaya>(`/akademik/kp/logbook/${id}`, { method: 'PUT', body: JSON.stringify(entry) })
  await mockDelay(450)
  const { mhs, kp } = kpMahasiswa(user)
  const l = kp.logbook.find(x => x.id === id)
  if (!l)
    throw new ApiError('Logbook tidak ditemukan.', 404)
  if (l.status !== 'revisi')
    throw new ApiError('Hanya logbook yang diminta revisi yang bisa diubah.', 409)
  validLogbook(entry)
  Object.assign(l, { tanggal: entry.tanggal, topik: entry.topik.trim(), uraian: entry.uraian.trim(), status: 'menunggu' })
  log(kp, str(mhs.nama), `Memperbaiki logbook: ${l.topik}`)
  persist()
  return kpSaya(user.username)
}

export async function daftarSeminar(user: User, input: { judulLaporan: string, draftLaporan?: BerkasKp }): Promise<KpSaya> {
  if (!USE_MOCK)
    return http<KpSaya>('/akademik/kp/seminar', { method: 'POST', body: JSON.stringify(input) })
  await mockDelay(500)
  const { mhs, kp } = kpMahasiswa(user)
  const bolehDaftar = kp.tahap === 'bimbingan' || (kp.tahap === 'seminar' && (kp.seminar.status === 'belum' || kp.seminar.status === 'ditolak-pembimbing'))
  if (!bolehDaftar)
    throw new ApiError('Pendaftaran seminar tidak tersedia pada tahap ini.', 409)
  const disetujui = kp.logbook.filter(l => l.status === 'disetujui').length
  if (disetujui < MINIMAL_BIMBINGAN)
    throw new ApiError(`Butuh minimal ${MINIMAL_BIMBINGAN} bimbingan disetujui (saat ini ${disetujui}).`, 422)
  if (!input.judulLaporan.trim() || !input.draftLaporan)
    throw new ApiError('Judul laporan dan draf laporan wajib diisi.', 422)
  kp.tahap = 'seminar'
  kp.seminar = { ...kp.seminar, status: 'menunggu-pembimbing', judulLaporan: input.judulLaporan.trim(), draftLaporan: input.draftLaporan, catatanPembimbing: undefined }
  log(kp, str(mhs.nama), 'Mendaftar seminar KP')
  persist()
  return kpSaya(user.username)
}

export async function simpanDokumenFinal(user: User, berkas: Record<string, BerkasKp>, ajukan: boolean): Promise<KpSaya> {
  if (!USE_MOCK)
    return http<KpSaya>('/akademik/kp/dokumen-final', { method: 'PUT', body: JSON.stringify({ berkas, ajukan }) })
  await mockDelay(500)
  const { mhs, kp } = kpMahasiswa(user)
  if (kp.tahap !== 'dokumen-final' || kp.dokumenFinal.status === 'diajukan' || kp.dokumenFinal.status === 'diverifikasi')
    throw new ApiError('Dokumen final tidak bisa diubah pada tahap ini.', 409)
  kp.dokumenFinal.berkas = clone(berkas)
  if (ajukan) {
    const kurang = DOKUMEN_FINAL.filter(d => d.wajib && !berkas[d.id])
    if (kurang.length)
      throw new ApiError(`Lengkapi dokumen: ${kurang.map(d => d.nama).join(', ')}.`, 422)
    kp.dokumenFinal.status = 'diajukan'
    kp.dokumenFinal.catatanAdmin = undefined
    log(kp, str(mhs.nama), 'Mengajukan dokumen final')
  }
  persist()
  return kpSaya(user.username)
}

// =====================================================================
// DOSEN PEMBIMBING
// =====================================================================

export async function fetchBimbingan(user: User): Promise<KpView[]> {
  if (!USE_MOCK)
    return http<KpView[]>('/akademik/kp/bimbingan')
  await mockDelay(400)
  const dosen = dosenByUsername(user.username)
  return db.kp.filter(k => k.pembimbingId === dosen.id).map(toView)
    .sort((a, b) => Number(b.menunggu === 'pembimbing') - Number(a.menunggu === 'pembimbing') || a.mahasiswa.nim.localeCompare(b.mahasiswa.nim))
}

function kpPembimbing(user: User, kpId: string) {
  const dosen = dosenByUsername(user.username)
  const kp = db.kp.find(k => k.id === kpId)
  if (!kp)
    throw new ApiError('KP tidak ditemukan.', 404)
  if (kp.pembimbingId !== dosen.id)
    throw new ApiError('Anda bukan pembimbing KP ini.', 403, 'FORBIDDEN')
  return { dosen, kp }
}

export async function reviewLogbook(user: User, kpId: string, logId: string, status: 'disetujui' | 'revisi', catatan?: string): Promise<KpView> {
  if (!USE_MOCK)
    return http<KpView>(`/akademik/kp/${kpId}/logbook/${logId}/review`, { method: 'POST', body: JSON.stringify({ status, catatan }) })
  await mockDelay(400)
  const { dosen, kp } = kpPembimbing(user, kpId)
  const l: LogbookEntry | undefined = kp.logbook.find(x => x.id === logId)
  if (!l)
    throw new ApiError('Logbook tidak ditemukan.', 404)
  if (l.status !== 'menunggu')
    throw new ApiError('Logbook ini sudah diperiksa.', 409)
  if (status === 'revisi' && !catatan?.trim())
    throw new ApiError('Tuliskan catatan revisi untuk mahasiswa.', 422)
  l.status = status
  l.catatanDosen = catatan?.trim() || undefined
  log(kp, str(dosen.nama), `${status === 'disetujui' ? 'Menyetujui' : 'Meminta revisi'} logbook: ${l.topik}`, catatan)
  persist()
  return toView(kp)
}

export async function putuskanSeminarPembimbing(user: User, kpId: string, setuju: boolean, catatan?: string): Promise<KpView> {
  if (!USE_MOCK)
    return http<KpView>(`/akademik/kp/${kpId}/seminar/persetujuan`, { method: 'POST', body: JSON.stringify({ setuju, catatan }) })
  await mockDelay(450)
  const { dosen, kp } = kpPembimbing(user, kpId)
  if (kp.seminar.status !== 'menunggu-pembimbing')
    throw new ApiError('Pendaftaran seminar ini tidak sedang menunggu persetujuan.', 409)
  if (!setuju && !catatan?.trim())
    throw new ApiError('Tuliskan alasan agar mahasiswa bisa memperbaiki.', 422)
  kp.seminar.status = setuju ? 'menunggu-jadwal' : 'ditolak-pembimbing'
  kp.seminar.catatanPembimbing = catatan?.trim() || undefined
  log(kp, str(dosen.nama), setuju ? 'Menyetujui pendaftaran seminar' : 'Mengembalikan pendaftaran seminar', catatan)
  persist()
  return toView(kp)
}

// =====================================================================
// ADMIN
// =====================================================================

function kpAdmin(scope: AdminScope | undefined, kpId: string) {
  const kp = db.kp.find(k => k.id === kpId)
  if (!kp)
    throw new ApiError('KP tidak ditemukan.', 404)
  const mhs = mockTable('mahasiswa').find(m => m.id === kp.mahasiswaId)
  const prodiSet = allowedProdiIds(scope, mockTable('prodi'))
  if (prodiSet && !prodiSet.has(str(mhs?.prodiId)))
    throw new ApiError('KP ini berada di luar wilayah Anda.', 403, 'FORBIDDEN')
  return kp
}
const namaAdmin = (scope?: AdminScope) => (scope?.level === 'prodi' ? 'Admin Prodi' : scope?.level === 'fakultas' ? 'Admin Fakultas' : 'Admin Universitas')

export async function fetchKpAdmin(scope?: AdminScope): Promise<KpView[]> {
  if (!USE_MOCK)
    return http<KpView[]>('/akademik/kp/admin')
  await mockDelay(400)
  const prodiSet = allowedProdiIds(scope, mockTable('prodi'))
  const mhsProdi = new Map(mockTable('mahasiswa').map(m => [m.id, str(m.prodiId)]))
  return db.kp.filter(k => !prodiSet || prodiSet.has(mhsProdi.get(k.mahasiswaId) ?? '')).map(toView)
    .sort((a, b) => Number(b.menunggu === 'admin') - Number(a.menunggu === 'admin') || a.mahasiswa.nim.localeCompare(b.mahasiswa.nim))
}

/** Persyaratan mahasiswa (untuk admin memeriksa pengajuan). */
export async function fetchPersyaratanKp(scope: AdminScope | undefined, kpId: string): Promise<PersyaratanStatus[]> {
  if (!USE_MOCK)
    return http<PersyaratanStatus[]>(`/akademik/kp/${kpId}/persyaratan`)
  await mockDelay(200)
  const kp = kpAdmin(scope, kpId)
  const mhs = mockTable('mahasiswa').find(m => m.id === kp.mahasiswaId)!
  return cekPersyaratan(mhs, kp.pengajuan.berkas)
}

export async function putuskanPengajuan(scope: AdminScope | undefined, kpId: string, input: { setuju: boolean, pembimbingId?: string, catatan?: string }): Promise<KpView> {
  if (!USE_MOCK)
    return http<KpView>(`/akademik/kp/${kpId}/pengajuan/keputusan`, { method: 'POST', body: JSON.stringify(input) })
  await mockDelay(500)
  const kp = kpAdmin(scope, kpId)
  if (kp.tahap !== 'pengajuan' || kp.pengajuan.status !== 'diajukan')
    throw new ApiError('Pengajuan ini tidak sedang menunggu verifikasi.', 409)
  if (input.setuju) {
    const dosen = mockTable('dosen').find(d => d.id === input.pembimbingId)
    if (!dosen)
      throw new ApiError('Pilih dosen pembimbing.', 422)
    kp.pembimbingId = dosen.id
    kp.pengajuan.status = 'disetujui'
    kp.tahap = 'bimbingan'
    log(kp, namaAdmin(scope), `Pengajuan disetujui, pembimbing: ${str(dosen.nama)}`, input.catatan)
  }
  else {
    if (!input.catatan?.trim())
      throw new ApiError('Tuliskan alasan pengajuan dikembalikan.', 422)
    kp.pengajuan.status = 'ditolak'
    kp.pengajuan.catatanAdmin = input.catatan.trim()
    log(kp, namaAdmin(scope), 'Pengajuan dikembalikan', input.catatan)
  }
  persist()
  return toView(kp)
}

/** Hari (1=Senin … 6=Sabtu, 7=Minggu) dari tanggal ISO. */
function hariDari(iso: string) {
  const d = new Date(`${iso}T00:00:00`).getDay()
  return d === 0 ? 7 : d
}

export async function jadwalkanSeminar(scope: AdminScope | undefined, kpId: string, jadwal: { tanggal: string, mulai: string, selesai: string, ruangId: string, pengujiIds: string[] }): Promise<KpView> {
  if (!USE_MOCK)
    return http<KpView>(`/akademik/kp/${kpId}/seminar/jadwal`, { method: 'POST', body: JSON.stringify(jadwal) })
  await mockDelay(500)
  const kp = kpAdmin(scope, kpId)
  if (kp.seminar.status !== 'menunggu-jadwal' && kp.seminar.status !== 'dijadwalkan')
    throw new ApiError('Seminar belum disetujui pembimbing atau sudah selesai.', 409)
  if (!jadwal.tanggal || !jadwal.mulai || !jadwal.selesai || !jadwal.ruangId)
    throw new ApiError('Tanggal, jam, dan ruang wajib diisi.', 422)
  if (toMinutes(jadwal.selesai) <= toMinutes(jadwal.mulai))
    throw new ApiError('Jam selesai harus setelah jam mulai.', 422)
  if (!jadwal.pengujiIds.length)
    throw new ApiError('Pilih minimal satu dosen penguji.', 422)
  if (kp.pembimbingId && jadwal.pengujiIds.includes(kp.pembimbingId))
    throw new ApiError('Dosen pembimbing tidak boleh menjadi penguji.', 422)

  const dosen = byId('dosen')
  const ruang = byId('ruang').get(jadwal.ruangId)
  const slot = { hari: 1, mulai: jadwal.mulai, selesai: jadwal.selesai }
  // Bentrok dengan seminar lain di tanggal yang sama
  for (const lain of db.kp) {
    const j = lain.seminar.jadwal
    if (lain.id === kp.id || !j || j.tanggal !== jadwal.tanggal || lain.seminar.status === 'selesai')
      continue
    if (!bentrok(slot, { hari: 1, mulai: j.mulai, selesai: j.selesai }))
      continue
    if (j.ruangId === jadwal.ruangId)
      throw new ApiError(`Ruang ${str(ruang?.kode)} sudah dipakai seminar lain pada ${j.mulai}–${j.selesai}.`, 409, 'CONFLICT')
    const sama = jadwal.pengujiIds.find(id => j.pengujiIds.includes(id) || lain.pembimbingId === id)
    if (sama)
      throw new ApiError(`${str(dosen.get(sama)?.nama)} sudah terjadwal di seminar lain pada ${j.mulai}–${j.selesai}.`, 409, 'CONFLICT')
  }
  // Bentrok dengan kelas kuliah mingguan di hari yang sama
  const hari = hariDari(jadwal.tanggal)
  const kelasSlot = { hari, mulai: jadwal.mulai, selesai: jadwal.selesai }
  for (const k of perkuliahan.kelas) {
    if (!k.hari || !bentrok(k, kelasSlot))
      continue
    const mk = byId('mata-kuliah').get(k.mataKuliahId)
    if (k.ruangId === jadwal.ruangId)
      throw new ApiError(`Ruang ${str(ruang?.kode)} dipakai kuliah ${str(mk?.nama)} kelas ${k.nama} pada jam itu.`, 409, 'CONFLICT')
    const sama = jadwal.pengujiIds.find(id => k.dosenIds.includes(id))
    if (sama)
      throw new ApiError(`${str(dosen.get(sama)?.nama)} sedang mengajar ${str(mk?.nama)} kelas ${k.nama} pada jam itu.`, 409, 'CONFLICT')
  }
  const ulang = kp.seminar.status === 'dijadwalkan'
  kp.seminar.jadwal = clone(jadwal)
  kp.seminar.status = 'dijadwalkan'
  log(kp, namaAdmin(scope), ulang ? 'Mengubah jadwal seminar' : 'Menjadwalkan seminar')
  persist()
  return toView(kp)
}

export async function inputNilaiSeminar(scope: AdminScope | undefined, kpId: string, nilai: number, catatan?: string): Promise<KpView> {
  if (!USE_MOCK)
    return http<KpView>(`/akademik/kp/${kpId}/seminar/nilai`, { method: 'POST', body: JSON.stringify({ nilai, catatan }) })
  await mockDelay(450)
  const kp = kpAdmin(scope, kpId)
  if (kp.seminar.status !== 'dijadwalkan')
    throw new ApiError('Nilai hanya bisa diinput untuk seminar yang sudah dijadwalkan.', 409)
  if (Number.isNaN(nilai) || nilai < 0 || nilai > 100)
    throw new ApiError('Nilai harus di antara 0 dan 100.', 422)
  kp.seminar.status = 'selesai'
  kp.seminar.nilai = nilai
  kp.seminar.catatanSeminar = catatan?.trim() || undefined
  kp.tahap = 'dokumen-final'
  log(kp, namaAdmin(scope), `Nilai seminar diinput: ${nilai}`, catatan)
  persist()
  return toView(kp)
}

export async function verifikasiDokumenFinal(scope: AdminScope | undefined, kpId: string, setuju: boolean, catatan?: string): Promise<KpView> {
  if (!USE_MOCK)
    return http<KpView>(`/akademik/kp/${kpId}/dokumen-final/verifikasi`, { method: 'POST', body: JSON.stringify({ setuju, catatan }) })
  await mockDelay(500)
  const kp = kpAdmin(scope, kpId)
  if (kp.dokumenFinal.status !== 'diajukan')
    throw new ApiError('Dokumen final tidak sedang menunggu verifikasi.', 409)
  if (setuju) {
    const angka = kp.seminar.nilai ?? 0
    const skala = mockTable('skala-nilai').find(s => angka >= Number(s.nilaiMin) && angka <= Number(s.nilaiMax))
    kp.dokumenFinal.status = 'diverifikasi'
    kp.tahap = 'selesai'
    kp.nilaiAkhir = { angka, huruf: str(skala?.huruf) || '—' }
    log(kp, namaAdmin(scope), `Dokumen final diverifikasi, KP selesai (nilai ${kp.nilaiAkhir.huruf})`, catatan)
  }
  else {
    if (!catatan?.trim())
      throw new ApiError('Tuliskan bagian yang perlu direvisi.', 422)
    kp.dokumenFinal.status = 'revisi'
    kp.dokumenFinal.catatanAdmin = catatan.trim()
    log(kp, namaAdmin(scope), 'Dokumen final perlu revisi', catatan)
  }
  persist()
  return toView(kp)
}
