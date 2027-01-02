import type { User } from '@/types/auth'
import type { JendelaNilai, KelasNilaiRow, KomponenKelas, LembarNilai, LembarNilaiView, NilaiKomponen } from '@/types/nilai'
import type { KelasKuliah } from '@/types/perkuliahan'
import { USE_MOCK } from '@/config/site'
import { waktuLokal } from '@/lib/format'
import { hitungAkhir, komponenDipakai, konversiNilai, totalBobot } from '@/lib/nilai'
import { ApiError, http, mockDelay } from '../http'
import { mockTable } from './master.service'
import { db, hasilTerbit, jendelaNilai, komponenBawaan, persist, skalaNilai, sumberNilai } from './nilai.mock'
import { clone, dosenByUsername, db as perkuliahan, periodeAktif, toView } from './perkuliahan.mock'

/*
 * Input nilai oleh dosen pengampu (dosen dari sesi), periode aktif.
 * Draf boleh dicicil kapan saja; penerbitan hanya selama masa "Input Nilai" di kalender akademik.
 *
 * Kontrak endpoint backend (rencana):
 *   GET  /akademik/nilai/kelas                    -> { items: KelasNilaiRow[], jendela }
 *   GET  /akademik/nilai/kelas/:id                -> LembarNilaiView
 *   PUT  /akademik/nilai/kelas/:id                body: { komponen, nilai } -> LembarNilaiView   (simpan draf)
 *   POST /akademik/nilai/kelas/:id/terbitkan      body: { komponen, nilai } -> LembarNilaiView   (422 bila belum lengkap)
 *   POST /akademik/nilai/kelas/:id/buka-kembali   body: { alasan }          -> LembarNilaiView
 */

export interface LembarInput { komponen: KomponenKelas[], nilai: NilaiKomponen }

const invalid = (pesan: string) => new ApiError(pesan, 422, 'NILAI_INVALID')

/** Peserta = mahasiswa dengan KRS disetujui di kelas ini, urut NIM. */
export function pesertaKelas(kelas: KelasKuliah) {
  const ids = new Set(perkuliahan.krs.filter(k => k.periodeId === kelas.periodeId && k.status === 'disetujui' && k.kelasIds.includes(kelas.id)).map(k => k.mahasiswaId))
  return mockTable('mahasiswa').filter(m => ids.has(m.id)).sort((a, b) => String(a.nim).localeCompare(String(b.nim)))
}

export function rowNilai(kelas: KelasKuliah): KelasNilaiRow {
  const sumber = sumberNilai(kelas)
  const lembar = db.lembar.find(l => l.kelasId === kelas.id)
  const mhs = pesertaKelas(kelas)
  const lengkap = mhs.filter(m => (sumber === 'dosen' ? lembar && hitungAkhir(lembar.nilai[m.id] ?? {}, lembar.komponen) !== null : hasilTerbit(kelas, m.id))).length
  return {
    kelas: toView([kelas])[0]!,
    sumber,
    status: lembar?.status ?? 'belum',
    peserta: mhs.length,
    lengkap,
  }
}

function view(kelas: KelasKuliah): LembarNilaiView {
  const lembar = db.lembar.find(l => l.kelasId === kelas.id)
  return {
    ...rowNilai(kelas),
    periode: String(periodeAktif().nama),
    komponen: clone(lembar?.komponen ?? komponenBawaan()),
    skala: skalaNilai(),
    mahasiswa: pesertaKelas(kelas).map(m => ({
      id: m.id,
      nim: String(m.nim),
      nama: String(m.nama),
      nilai: clone(lembar?.nilai[m.id] ?? {}),
      hasil: hasilTerbit(kelas, m.id),
    })),
    jendela: jendelaNilai(),
    riwayat: clone(lembar?.riwayat ?? []),
  }
}

function kelasSaya(user: User, kelasId: string) {
  const dosen = dosenByUsername(user.username)
  const kelas = perkuliahan.kelas.find(k => k.id === kelasId && k.periodeId === periodeAktif().id)
  if (!kelas)
    throw new ApiError('Kelas tidak ditemukan.', 404)
  if (!kelas.dosenIds.includes(dosen.id))
    throw new ApiError('Anda bukan pengampu kelas ini.', 403, 'FORBIDDEN')
  return { kelas, nama: String(dosen.nama) }
}

export async function fetchKelasNilai(user: User): Promise<{ items: KelasNilaiRow[], jendela: JendelaNilai }> {
  if (!USE_MOCK)
    return http('/akademik/nilai/kelas')
  await mockDelay(400)
  const dosen = dosenByUsername(user.username)
  const periode = periodeAktif()
  return {
    items: perkuliahan.kelas.filter(k => k.periodeId === periode.id && k.dosenIds.includes(dosen.id)).map(rowNilai),
    jendela: jendelaNilai(),
  }
}

export async function fetchLembarNilai(user: User, kelasId: string): Promise<LembarNilaiView> {
  if (!USE_MOCK)
    return http<LembarNilaiView>(`/akademik/nilai/kelas/${kelasId}`)
  await mockDelay(400)
  return view(kelasSaya(user, kelasId).kelas)
}

/** Validasi lalu tulis isi lembar (belum menyimpan ke localStorage). */
function tulis(kelas: KelasKuliah, input: LembarInput): LembarNilai {
  if (sumberNilai(kelas) !== 'dosen')
    throw new ApiError('Nilai mata kuliah ini diambil otomatis dari modulnya.', 409)
  let lembar = db.lembar.find(l => l.kelasId === kelas.id)
  if (lembar?.status === 'terbit')
    throw new ApiError('Nilai kelas ini sudah terbit. Buka kembali untuk mengubahnya.', 409)

  const dasar = lembar?.komponen ?? komponenBawaan()
  const komponen = dasar.map(k => ({ ...k, bobot: Number(input.komponen.find(x => x.id === k.id)?.bobot ?? 0) }))
  if (komponen.some(k => !Number.isInteger(k.bobot) || k.bobot < 0 || k.bobot > 100))
    throw invalid('Bobot komponen harus bilangan bulat 0–100.')
  if (totalBobot(komponen) !== 100)
    throw invalid(`Total bobot komponen harus 100% (sekarang ${totalBobot(komponen)}%).`)

  const nilai: NilaiKomponen = {}
  for (const m of pesertaKelas(kelas)) {
    nilai[m.id] = {}
    for (const k of komponen) {
      const n = input.nilai[m.id]?.[k.id]
      if (n === undefined)
        continue
      if (!Number.isFinite(n) || n < 0 || n > 100)
        throw invalid(`Nilai ${k.nama} ${m.nama} harus di antara 0 dan 100.`)
      nilai[m.id]![k.id] = n
    }
  }
  if (!lembar) {
    lembar = { kelasId: kelas.id, komponen, nilai, status: 'draft', hasil: {}, riwayat: [] }
    db.lembar.push(lembar)
  }
  Object.assign(lembar, { komponen, nilai })
  return lembar
}

export async function simpanLembarNilai(user: User, kelasId: string, input: LembarInput): Promise<LembarNilaiView> {
  if (!USE_MOCK)
    return http<LembarNilaiView>(`/akademik/nilai/kelas/${kelasId}`, { method: 'PUT', body: JSON.stringify(input) })
  await mockDelay(400)
  const { kelas, nama } = kelasSaya(user, kelasId)
  tulis(kelas, input).riwayat.push({ waktu: waktuLokal(), oleh: nama, aksi: 'Menyimpan draf nilai' })
  persist()
  return view(kelas)
}

export async function terbitkanNilai(user: User, kelasId: string, input: LembarInput): Promise<LembarNilaiView> {
  if (!USE_MOCK)
    return http<LembarNilaiView>(`/akademik/nilai/kelas/${kelasId}/terbitkan`, { method: 'POST', body: JSON.stringify(input) })
  await mockDelay(500)
  const { kelas, nama } = kelasSaya(user, kelasId)
  if (!jendelaNilai().buka)
    throw new ApiError('Nilai hanya bisa diterbitkan selama masa Input Nilai.', 409, 'PERIOD_CLOSED')
  const mhs = pesertaKelas(kelas)
  if (!mhs.length)
    throw invalid('Kelas ini belum memiliki peserta.')
  const kosong = mhs.filter(m => komponenDipakai(input.komponen).some(k => input.nilai[m.id]?.[k.id] === undefined))
  if (kosong.length)
    throw invalid(`Nilai belum lengkap untuk ${kosong.length} mahasiswa: ${kosong.slice(0, 3).map(m => m.nama).join(', ')}${kosong.length > 3 ? ', …' : ''}.`)
  const lembar = tulis(kelas, input)
  const skala = skalaNilai()
  lembar.hasil = Object.fromEntries(mhs.map(m => [m.id, konversiNilai(hitungAkhir(lembar.nilai[m.id]!, lembar.komponen)!, skala)]))
  lembar.status = 'terbit'
  lembar.riwayat.push({ waktu: waktuLokal(), oleh: nama, aksi: `Menerbitkan nilai ${mhs.length} mahasiswa` })
  persist()
  return view(kelas)
}

/** Koreksi setelah terbit: nilai ditarik dari KHS sampai diterbitkan lagi. */
export async function bukaKembaliNilai(user: User, kelasId: string, alasan: string): Promise<LembarNilaiView> {
  if (!USE_MOCK)
    return http<LembarNilaiView>(`/akademik/nilai/kelas/${kelasId}/buka-kembali`, { method: 'POST', body: JSON.stringify({ alasan }) })
  await mockDelay(400)
  const { kelas, nama } = kelasSaya(user, kelasId)
  const lembar = db.lembar.find(l => l.kelasId === kelas.id)
  if (lembar?.status !== 'terbit')
    throw new ApiError('Nilai kelas ini belum terbit.', 409)
  if (!jendelaNilai().buka)
    throw new ApiError('Masa Input Nilai sudah ditutup. Hubungi admin prodi untuk koreksi nilai.', 409, 'PERIOD_CLOSED')
  if (!alasan.trim())
    throw invalid('Tuliskan alasan koreksi nilai.')
  lembar.status = 'draft'
  lembar.hasil = {}
  lembar.riwayat.push({ waktu: waktuLokal(), oleh: nama, aksi: 'Membuka kembali nilai untuk koreksi', catatan: alasan.trim() })
  persist()
  return view(kelas)
}

/** Mode demo: buka/tutup masa Input Nilai tanpa mengubah kalender akademik. */
export async function setInputNilaiDemo(buka: boolean) {
  db.dibukaDemo = buka
  persist()
}
