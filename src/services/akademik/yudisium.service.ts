import type { User } from '@/types/auth'
import type { MasterRecord } from '@/types/master'
import type { BiodataLulusan, DaftarLulusan, DaftarYudisiumInput, DokumenYudisium, IjazahInput, PesertaView, PesertaYudisium, TetapkanInput, YudisiumSaya } from '@/types/yudisium'
import type { PutusanInput } from './layanan.service'
import { USE_MOCK } from '@/config/site'
import { allowedProdiIds, levelOf } from '@/lib/admin-scope'
import { formatTanggal, tanggalLokal, waktuLokal } from '@/lib/format'
import { ApiError, http, mockDelay } from '../http'
import { cari, kopSurat, db as layananDb, penandatangan, persist as persistLayanan } from './layanan.mock'
import { terapkanStatus } from './layanan.service'
import { mockTable } from './master.service'
import { clone, mahasiswaByNim, periodeAktif } from './perkuliahan.mock'
import { db, hasilStudi, jendelaYudisium, persist, syaratLulus } from './yudisium.mock'

/*
 * Yudisium & kelulusan.
 * Mahasiswa mendaftar -> admin (prodi ke atas) memeriksa berkas -> admin fakultas/universitas
 * menetapkan kelulusan dengan SK (status mahasiswa menjadi Lulus) -> nomor & penyerahan ijazah.
 *
 * Kontrak endpoint backend (rencana), user, peran, dan wilayah dari sesi:
 * Mahasiswa
 *   GET  /akademik/yudisium                        -> YudisiumSaya
 *   POST /akademik/yudisium      body: DaftarYudisiumInput -> YudisiumSaya  (422 bila syarat belum terpenuhi)
 * Admin
 *   GET  /akademik/yudisium/peserta                -> PesertaView[]
 *   POST /akademik/yudisium/:id/verifikasi  body: { setuju, catatan } -> PesertaView
 *   POST /akademik/yudisium/penetapan       body: TetapkanInput       -> PesertaView[]  (fakultas & universitas)
 *   PUT  /akademik/yudisium/:id/ijazah      body: IjazahInput         -> PesertaView    (fakultas & universitas)
 *   GET  /akademik/yudisium/daftar-lulusan?noSk=   -> DaftarLulusan
 */

const str = (v: unknown) => (v === undefined || v === null ? '' : String(v))
const invalid = (pesan: string) => new ApiError(pesan, 422, 'YUDISIUM_INVALID')
const konflik = (pesan: string) => new ApiError(pesan, 409)
const kirim = <T>(path: string, body: unknown, method = 'POST') => http<T>(`/akademik/yudisium${path}`, { method, body: JSON.stringify(body) })

function log(p: PesertaYudisium, oleh: string, aksi: string, catatan?: string) {
  p.riwayat.push({ waktu: waktuLokal(), oleh, aksi, catatan: catatan?.trim() || undefined })
}

function biodata(mhs: MasterRecord): BiodataLulusan {
  const prodi = cari('prodi', mhs.prodiId)
  const fakultas = cari('fakultas', prodi?.fakultasId)
  return {
    nim: str(mhs.nim),
    nama: str(mhs.nama),
    lahir: [str(mhs.tempatLahir), formatTanggal(str(mhs.tanggalLahir), { day: 'numeric', month: 'long', year: 'numeric' })].filter(Boolean).join(', '),
    prodi: str(prodi?.nama),
    jenjang: str(cari('jenjang', prodi?.jenjangId)?.nama),
    fakultasId: str(fakultas?.id),
    fakultas: str(fakultas?.nama),
    angkatan: Number(mhs.angkatan),
  }
}

const dokumenYudisium = (): DokumenYudisium[] => mockTable('persyaratan-yudisium')
  .filter(d => d.aktif)
  .map(d => ({ id: d.id, nama: str(d.nama), wajib: !!d.wajib, keterangan: str(d.keterangan) }))

function toView(p: PesertaYudisium): PesertaView {
  const mhs = cari('mahasiswa', p.mahasiswaId)!
  return {
    ...clone(p),
    mahasiswa: biodata(mhs),
    periode: str(cari('periode', p.periodeId)?.nama),
    diajukan: p.riwayat.filter(r => r.aksi.startsWith('Mendaftar')).at(-1)?.waktu ?? p.riwayat[0]?.waktu ?? '',
    dokumen: dokumenYudisium(),
    syarat: p.kelulusan ? [] : syaratLulus(mhs),
    hasil: p.kelulusan ? clone(p.kelulusan) : hasilStudi(mhs),
  }
}

// =====================================================================
// MAHASISWA
// =====================================================================

function yudisiumSaya(user: User): YudisiumSaya {
  const mhs = mahasiswaByNim(user.username)
  const p = db.peserta.find(x => x.mahasiswaId === mhs.id)
  return {
    periode: str(periodeAktif().nama),
    jendela: jendelaYudisium(),
    mahasiswa: biodata(mhs),
    syarat: p?.kelulusan ? [] : syaratLulus(mhs),
    dokumen: dokumenYudisium(),
    hasil: p?.kelulusan ? clone(p.kelulusan) : hasilStudi(mhs),
    peserta: p ? toView(p) : null,
  }
}

export async function fetchYudisiumSaya(user: User): Promise<YudisiumSaya> {
  if (!USE_MOCK)
    return http<YudisiumSaya>('/akademik/yudisium')
  await mockDelay(400)
  return yudisiumSaya(user)
}

export async function daftarYudisium(user: User, input: DaftarYudisiumInput): Promise<YudisiumSaya> {
  if (!USE_MOCK)
    return kirim<YudisiumSaya>('', input)
  await mockDelay(500)
  const mhs = mahasiswaByNim(user.username)
  const lama = db.peserta.find(x => x.mahasiswaId === mhs.id)
  if (lama && lama.tahap !== 'dikembalikan')
    throw konflik(lama.tahap === 'lulus' ? 'Anda sudah dinyatakan lulus.' : 'Anda sudah terdaftar di yudisium ini.')
  // Perbaikan berkas yang dikembalikan tetap diterima setelah pendaftaran ditutup
  if (!lama && !jendelaYudisium().buka)
    throw konflik('Pendaftaran yudisium sedang tidak dibuka.')
  const belum = syaratLulus(mhs).filter(s => !s.terpenuhi)
  if (belum.length)
    throw invalid(`Syarat belum terpenuhi: ${belum.map(s => s.nama.toLowerCase()).join(', ')}.`)
  const dokumen = dokumenYudisium()
  const kurang = dokumen.filter(d => d.wajib && !input.berkas[d.id])
  if (kurang.length)
    throw invalid(`Dokumen wajib belum diunggah: ${kurang.map(d => d.nama.toLowerCase()).join(', ')}.`)
  if (!input.dataBenar)
    throw invalid('Nyatakan dulu bahwa data diri Anda sudah benar.')

  const p: PesertaYudisium = lama ?? { id: `yd-${mhs.nim}`, mahasiswaId: mhs.id, periodeId: '', tahap: 'diajukan', berkas: {}, riwayat: [] }
  Object.assign(p, {
    periodeId: periodeAktif().id,
    tahap: 'diajukan',
    catatan: undefined,
    berkas: clone(Object.fromEntries(Object.entries(input.berkas).filter(([id, b]) => b && dokumen.some(d => d.id === id)))),
  } satisfies Partial<PesertaYudisium>)
  log(p, str(mhs.nama), lama ? 'Mendaftar ulang setelah perbaikan' : 'Mendaftar yudisium')
  if (!lama)
    db.peserta.push(p)
  persist()
  return yudisiumSaya(user)
}

/** Mode demo: buka/tutup pendaftaran tanpa mengubah kalender akademik. */
export async function setYudisiumDibukaDemo(buka: boolean) {
  db.dibukaDemo = buka
  persist()
}

// =====================================================================
// ADMIN
// =====================================================================

const dalamWilayah = (user: User, mahasiswaId: string) => {
  const prodi = allowedProdiIds(user.adminScope, mockTable('prodi'))
  return !prodi || prodi.has(str(cari('mahasiswa', mahasiswaId)?.prodiId))
}

function pesertaAdmin(user: User, id: string) {
  const p = db.peserta.find(x => x.id === id)
  if (!p)
    throw new ApiError('Peserta yudisium tidak ditemukan.', 404)
  if (!dalamWilayah(user, p.mahasiswaId))
    throw new ApiError('Mahasiswa ini berada di luar wilayah Anda.', 403, 'FORBIDDEN')
  return p
}

function pastikanFakultas(user: User) {
  if (levelOf(user.adminScope) === 'prodi')
    throw new ApiError('Kelulusan ditetapkan di tingkat fakultas atau universitas.', 403, 'FORBIDDEN')
}

export async function fetchPesertaYudisium(user: User): Promise<PesertaView[]> {
  if (!USE_MOCK)
    return http<PesertaView[]>('/akademik/yudisium/peserta')
  await mockDelay(400)
  return db.peserta.filter(p => dalamWilayah(user, p.mahasiswaId)).map(toView).sort((a, b) => a.diajukan.localeCompare(b.diajukan))
}

/** `setuju: false` mengembalikan berkas; bisa juga untuk peserta yang sudah terverifikasi. */
export async function verifikasiYudisium(user: User, id: string, input: PutusanInput): Promise<PesertaView> {
  if (!USE_MOCK)
    return kirim<PesertaView>(`/${id}/verifikasi`, input)
  await mockDelay(450)
  const p = pesertaAdmin(user, id)
  if (p.tahap !== 'diajukan' && (input.setuju || p.tahap !== 'diverifikasi'))
    throw konflik('Pendaftaran ini tidak sedang menunggu pemeriksaan.')
  if (input.setuju) {
    const belum = syaratLulus(cari('mahasiswa', p.mahasiswaId)!).filter(s => !s.terpenuhi)
    if (belum.length)
      throw invalid(`Syarat belum terpenuhi: ${belum.map(s => s.nama.toLowerCase()).join(', ')}.`)
  }
  else if (!input.catatan.trim()) {
    throw invalid('Tuliskan apa yang perlu diperbaiki.')
  }
  p.tahap = input.setuju ? 'diverifikasi' : 'dikembalikan'
  p.catatan = input.setuju ? undefined : input.catatan.trim()
  log(p, user.name, input.setuju ? 'Berkas dinyatakan lengkap' : 'Pendaftaran dikembalikan', input.catatan)
  persist()
  return toView(p)
}

/** Tetapkan kelulusan beberapa peserta sekaligus dengan satu SK. Semua berhasil atau tidak sama sekali. */
export async function tetapkanLulus(user: User, input: TetapkanInput): Promise<PesertaView[]> {
  if (!USE_MOCK)
    return kirim<PesertaView[]>('/penetapan', input)
  await mockDelay(600)
  pastikanFakultas(user)
  const noSk = input.noSk.trim()
  const peserta = [...new Set(input.ids)].map(id => pesertaAdmin(user, id))
  if (!peserta.length)
    throw invalid('Pilih minimal satu peserta.')
  if (!noSk)
    throw invalid('Nomor SK wajib diisi.')
  if (!input.tanggal)
    throw invalid('Tanggal yudisium wajib diisi.')
  if (input.tanggal > tanggalLokal())
    throw invalid('Tanggal yudisium tidak boleh setelah hari ini.')
  const mhsOf = (p: PesertaYudisium) => cari('mahasiswa', p.mahasiswaId)!
  const fakultasOf = (p: PesertaYudisium) => str(cari('prodi', mhsOf(p).prodiId)?.fakultasId)
  const fakultasId = fakultasOf(peserta[0]!)
  if (peserta.some(p => fakultasOf(p) !== fakultasId))
    throw invalid('Satu SK hanya untuk satu fakultas. Pilih peserta dari fakultas yang sama.')
  const sama = db.peserta.find(p => p.kelulusan?.noSk === noSk)
  if (sama && (fakultasOf(sama) !== fakultasId || sama.kelulusan!.tanggal !== input.tanggal))
    throw konflik('Nomor SK ini sudah dipakai untuk fakultas atau tanggal yudisium lain.')
  for (const p of peserta) {
    const nama = str(mhsOf(p).nama)
    if (p.tahap !== 'diverifikasi')
      throw konflik(`Berkas ${nama} belum selesai diperiksa.`)
    if (layananDb.permohonan.some(x => x.mahasiswaId === p.mahasiswaId && x.kategori === 'status' && ['wali', 'admin'].includes(x.tahap)))
      throw konflik(`${nama} punya permohonan perubahan status yang masih diproses. Putuskan permohonannya lebih dulu.`)
    const belum = syaratLulus(mhsOf(p)).filter(s => !s.terpenuhi)
    if (belum.length)
      throw invalid(`${nama} belum memenuhi syarat: ${belum.map(s => s.nama.toLowerCase()).join(', ')}.`)
  }

  const lulus = mockTable('status-mahasiswa').find(s => s.kode === 'L')!
  for (const p of peserta) {
    const mhs = mhsOf(p)
    p.kelulusan = { ...hasilStudi(mhs), noSk, tanggal: input.tanggal }
    p.tahap = 'lulus'
    log(p, user.name, 'Ditetapkan lulus', `SK ${noSk}`)
    terapkanStatus(mhs, lulus, { oleh: user.name, alasan: 'Lulus yudisium', noSk })
  }
  persist()
  persistLayanan()
  return peserta.map(toView)
}

export async function simpanIjazah(user: User, id: string, input: IjazahInput): Promise<PesertaView> {
  if (!USE_MOCK)
    return kirim<PesertaView>(`/${id}/ijazah`, input, 'PUT')
  await mockDelay(400)
  pastikanFakultas(user)
  const p = pesertaAdmin(user, id)
  if (!p.kelulusan)
    throw konflik('Mahasiswa ini belum ditetapkan lulus.')
  const nomor = input.nomorIjazah.trim()
  if (!nomor)
    throw invalid('Nomor ijazah wajib diisi.')
  if (db.peserta.some(x => x.id !== p.id && x.kelulusan?.nomorIjazah === nomor))
    throw konflik('Nomor ijazah ini sudah dipakai lulusan lain.')
  if (input.diserahkan && input.diserahkan < p.kelulusan.tanggal)
    throw invalid('Ijazah tidak bisa diserahkan sebelum tanggal yudisium.')
  if (input.diserahkan > tanggalLokal())
    throw invalid('Tanggal penyerahan tidak boleh setelah hari ini.')
  const baruDiserahkan = input.diserahkan && !p.kelulusan.diserahkan
  p.kelulusan.nomorIjazah = nomor
  p.kelulusan.diserahkan = input.diserahkan || undefined
  log(p, user.name, baruDiserahkan ? 'Ijazah diserahkan' : 'Data ijazah disimpan', `Nomor ijazah ${nomor}`)
  persist()
  return toView(p)
}

export async function fetchDaftarLulusan(user: User, noSk: string): Promise<DaftarLulusan> {
  if (!USE_MOCK)
    return http<DaftarLulusan>(`/akademik/yudisium/daftar-lulusan?noSk=${encodeURIComponent(noSk)}`)
  await mockDelay(300)
  const peserta = db.peserta.filter(p => p.kelulusan?.noSk === noSk && dalamWilayah(user, p.mahasiswaId))
  const mhs = cari('mahasiswa', peserta[0]?.mahasiswaId)
  if (!mhs)
    throw new ApiError('SK yudisium tidak ditemukan di wilayah Anda.', 404)
  const fakultas = cari('fakultas', cari('prodi', mhs.prodiId)?.fakultasId)
  return {
    noSk,
    tanggal: peserta[0]!.kelulusan!.tanggal,
    periode: str(cari('periode', peserta[0]!.periodeId)?.nama),
    kop: kopSurat(fakultas),
    penandatangan: penandatangan('Dekan', undefined, fakultas),
    lulusan: peserta.map((p) => {
      const b = biodata(cari('mahasiswa', p.mahasiswaId)!)
      const { ipk, sksLulus, masaStudi, predikat } = p.kelulusan!
      return { nim: b.nim, nama: b.nama, prodi: `${b.prodi} (${b.jenjang})`, ipk, sksLulus, masaStudi, predikat }
    }).sort((a, b) => a.nim.localeCompare(b.nim)),
  }
}
