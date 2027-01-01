import type { JendelaCuti, LogStatus, Permohonan, Surat } from '@/types/layanan'
import type { MasterRecord } from '@/types/master'
import { formatAngka, formatTanggal, tanggalLokal } from '@/lib/format'
import { seedLayanan } from '@/mocks/akademik/layanan'
import { loadDemo, saveDemo } from '@/mocks/demo-store'
import { mockTable } from './master.service'
import { ringkasan } from './nilai.mock'
import { periodeAktif } from './perkuliahan.mock'
import { kelulusanMhs, db as yudisiumDb } from './yudisium.mock'

/** "Database" tiruan layanan akademik + penyusun isi surat (hanya saat VITE_USE_MOCK = true). */

const str = (v: unknown) => (v === undefined || v === null ? '' : String(v))
export const cari = (entity: string, id: unknown) => mockTable(entity).find(r => r.id === id)

// =====================================================================
// Surat
// =====================================================================

const romawi = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII']

/** Pejabat yang masih menjabat; bila belum didata, pakai dekan/kaprodi dari data fakultas & prodi. */
export function penandatangan(jabatan: string, prodi?: MasterRecord, fakultas?: MasterRecord): Surat['penandatangan'] {
  const unit = jabatan === 'Dekan' ? str(fakultas?.nama) : jabatan === 'Ketua Program Studi' ? str(prodi?.nama) : ''
  const hariIni = tanggalLokal()
  const pejabat = mockTable('pejabat').find(p => p.jabatan === jabatan && (!unit || p.unit === unit) && (!p.selesai || str(p.selesai) >= hariIni))
  const dosenId = pejabat?.dosenId ?? (jabatan === 'Dekan' ? fakultas?.dekanId : jabatan === 'Ketua Program Studi' ? prodi?.kaprodiId : undefined)
  const dosen = cari('dosen', dosenId)
  return {
    jabatan: unit ? `${jabatan} ${unit}` : jabatan,
    nama: str(dosen?.nama) || '(pejabat belum ditetapkan)',
    nomorInduk: dosen?.nip ? `NIP ${dosen.nip}` : dosen?.nidn ? `NIDN ${dosen.nidn}` : '',
  }
}

export function kopSurat(fakultas?: MasterRecord): Surat['kop'] {
  const pt = mockTable('perguruan-tinggi')[0]
  return {
    nama: str(pt?.nama),
    unit: str(fakultas?.nama),
    alamat: [pt?.alamat, pt?.kota, pt?.kodePos].map(str).filter(Boolean).join(', '),
    kontak: [pt?.telepon, pt?.email, pt?.website].map(str).filter(Boolean).join(' · '),
    kota: str(pt?.kota),
  }
}

/** Susun isi surat dari template master `jenis-surat`. Tanpa `nomor` = pratinjau. */
export function susunSurat(p: Permohonan, tanggal = tanggalLokal(), nomor = ''): Surat {
  const jenis = cari('jenis-surat', p.jenis)
  const mhs = cari('mahasiswa', p.mahasiswaId)!
  const prodi = cari('prodi', mhs.prodiId)
  const fakultas = cari('fakultas', prodi?.fakultasId)
  const pt = mockTable('perguruan-tinggi')[0]
  const r = ringkasan(mhs)
  // Lulusan memakai hasil resmi dari yudisium
  const lulus = kelulusanMhs(mhs.id)
  const prodiLengkap = `${str(prodi?.nama)} (${str(cari('jenjang', prodi?.jenjangId)?.nama)})`
  const isian: Record<string, string> = {
    kampus: str(pt?.nama),
    nama: str(mhs.nama),
    nim: str(mhs.nim),
    prodi: prodiLengkap,
    semester: String(r.semesterKe),
    periode: str(cari('periode', p.periodeId)?.nama),
    ipk: formatAngka(lulus?.ipk ?? r.ipk, 2),
    sks: String(lulus?.sksLulus ?? r.sksLulus),
    keperluan: p.keperluan.replace(/\.$/, ''),
    tanggalLulus: lulus ? formatTanggal(lulus.tanggal, { day: 'numeric', month: 'long', year: 'numeric' }) : '—',
    predikat: lulus?.predikat ?? '—',
  }
  const isi = (teks: unknown) => str(teks).replace(/\{(\w+)\}/g, (asli, k: string) => isian[k] ?? asli)
  return {
    nomor,
    tanggal,
    judul: str(jenis?.nama),
    tujuan: p.tujuan,
    pembuka: isi(jenis?.pembuka),
    identitas: [
      ['Nama', isian.nama!],
      ['NIM', isian.nim!],
      ['Tempat, tanggal lahir', [str(mhs.tempatLahir), formatTanggal(str(mhs.tanggalLahir), { day: 'numeric', month: 'long', year: 'numeric' })].filter(Boolean).join(', ')],
      ['Program studi', prodiLengkap],
      ['Fakultas', str(fakultas?.nama)],
    ],
    isi: isi(jenis?.isi),
    penandatangan: penandatangan(str(jenis?.penandatangan), prodi, fakultas),
    kop: kopSurat(fakultas),
  }
}

/** Nomor urut berlanjut per tahun untuk semua jenis surat, mis. "012/UNUS/SKA/I/2027". */
function nomorSurat(daftar: Permohonan[], jenisId: string, tanggal: string) {
  const [tahun, bulan] = tanggal.split('-')
  const terpakai = daftar.map(p => p.surat?.nomor ?? '').filter(n => n.endsWith(`/${tahun}`)).map(n => Number.parseInt(n))
  const urut = Math.max(0, ...terpakai) + 1
  return `${String(urut).padStart(3, '0')}/${str(mockTable('perguruan-tinggi')[0]?.singkatan)}/${str(cari('jenis-surat', jenisId)?.kode)}/${romawi[Number(bulan) - 1]}/${tahun}`
}

export function terbitkan(daftar: Permohonan[], p: Permohonan, tanggal = tanggalLokal()) {
  p.surat = susunSurat(p, tanggal, nomorSurat(daftar, p.jenis, tanggal))
}

// =====================================================================
// Database
// =====================================================================

interface LayananDb {
  permohonan: Permohonan[]
  log: LogStatus[]
  /** Mode demo: masa pengajuan cuti dibuka di luar jadwal kalender akademik */
  dibukaDemo: boolean
}

const DEMO_KEY = 'akademik.layanan'
export const db = loadDemo<LayananDb>(DEMO_KEY, () => {
  const seed = seedLayanan(mockTable, periodeAktif())
  const terbit = seed.permohonan.filter(p => p.kategori === 'surat' && p.tahap === 'selesai')
  for (const p of terbit.sort((a, b) => a.riwayat[0]!.waktu.localeCompare(b.riwayat[0]!.waktu)))
    terbitkan(seed.permohonan, p, p.riwayat[0]!.waktu.slice(0, 10))
  for (const p of yudisiumDb.peserta) {
    if (p.kelulusan) {
      const waktu = `${p.kelulusan.tanggal}T10:00:00`
      seed.log.unshift({ id: `ls-${p.id}`, mahasiswaId: p.mahasiswaId, periode: str(cari('periode', p.periodeId)?.nama), dari: 'Aktif', ke: 'Lulus', waktu, oleh: 'Administrator', alasan: 'Lulus yudisium', noSk: p.kelulusan.noSk })
    }
  }
  return { ...seed, dibukaDemo: false }
})
export const persist = () => saveDemo(DEMO_KEY, db)

export function jendelaCuti(): JendelaCuti {
  const kal = mockTable('kalender-akademik').find(k => k.periodeId === periodeAktif().id && k.kegiatan === 'Pengajuan Cuti')
  const mulai = str(kal?.mulai)
  const selesai = str(kal?.selesai)
  const hariIni = tanggalLokal()
  const buka = !!kal && hariIni >= mulai && hariIni <= selesai
  return { mulai, selesai, buka: buka || db.dibukaDemo, demoDibuka: !buka && db.dibukaDemo }
}
