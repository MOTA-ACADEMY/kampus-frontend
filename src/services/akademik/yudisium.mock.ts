import type { Syarat } from '@/types/layanan'
import type { MasterRecord } from '@/types/master'
import type { HasilStudi, JendelaYudisium, Kelulusan, PesertaYudisium } from '@/types/yudisium'
import { formatAngka, tanggalLokal } from '@/lib/format'
import { CALON_LULUS, LULUSAN_AWAL } from '@/mocks/akademik/perkuliahan'
import { judulLulusanAwal } from '@/mocks/akademik/yudisium'
import { loadDemo, saveDemo } from '@/mocks/demo-store'
import { mockTable } from './master.service'
import { khsBerjalan, nilaiTerbaikLengkap, ringkasan } from './nilai.mock'
import { batasStudi, khsMahasiswa, periodeAktif } from './perkuliahan.mock'
import { db as taDb } from './ta.mock'

/** "Database" tiruan yudisium + aturan kelulusan dan predikat (hanya saat VITE_USE_MOCK = true). */

const str = (v: unknown) => (v === undefined || v === null ? '' : String(v))
const cari = (entity: string, id: unknown) => mockTable(entity).find(r => r.id === id)
const jenjangMhs = (mhs: MasterRecord) => cari('jenjang', cari('prodi', mhs.prodiId)?.jenjangId)

// =====================================================================
// Aturan
// =====================================================================

/** SKS minimal lulus sesuai jenjang prodi mahasiswa. */
export const sksSyaratLulus = (mhs: MasterRecord) => Number(jenjangMhs(mhs)?.sksLulus ?? 144)

/** Predikat tertinggi yang syarat IPK, masa studi, dan nilai D-nya terpenuhi. */
function tentukanPredikat(ipk: number, masaStudi: number, masaNormal: number, adaD: boolean) {
  const cocok = [...mockTable('predikat-kelulusan')]
    .sort((a, b) => Number(b.ipkMin) - Number(a.ipkMin))
    .find((p) => {
      const batasi = str(p.tambahSemester) !== ''
      return ipk >= Number(p.ipkMin) && (!batasi || masaStudi <= masaNormal + Number(p.tambahSemester)) && !(p.tanpaNilaiD && adaD)
    })
  return str(cocok?.nama) || '—'
}

/** Hasil studi dari nilai yang sudah terbit saat ini. */
export function hasilStudi(mhs: MasterRecord): HasilStudi {
  const r = ringkasan(mhs)
  const masaStudi = r.semesterKe - khsMahasiswa(mhs).filter(s => s.status === 'Cuti').length
  const adaD = [...nilaiTerbaikLengkap(mhs).values()].some(n => n.bobot < 2)
  return {
    ipk: r.ipk,
    sksLulus: r.sksLulus,
    masaStudi,
    predikat: tentukanPredikat(r.ipk, masaStudi, Number(jenjangMhs(mhs)?.masaStudi ?? 8), adaD),
    judulTa: taDb.ta.find(t => t.mahasiswaId === mhs.id)?.pengajuan.judul ?? '',
  }
}

export function syaratLulus(mhs: MasterRecord): Syarat[] {
  const jenjang = jenjangMhs(mhs)
  const status = cari('status-mahasiswa', mhs.statusId)
  const r = ringkasan(mhs)
  const best = nilaiTerbaikLengkap(mhs)
  const kurikulum = new Set(mockTable('kurikulum').filter(k => k.aktif && k.prodiId === mhs.prodiId).map(k => k.id))
  const kurang = mockTable('mata-kuliah').filter(mk => kurikulum.has(str(mk.kurikulumId)) && mk.sifat === 'Wajib' && !best.get(mk.id)?.lulus)
  const belumTerbit = khsBerjalan(mhs)?.belumTerbit ?? []
  const ta = taDb.ta.find(t => t.mahasiswaId === mhs.id)
  const sks = sksSyaratLulus(mhs)
  const ipk = Number(jenjang?.ipkLulus ?? 2)
  const batas = batasStudi(mhs)
  const sebut = (nama: string[]) => nama.slice(0, 3).join(', ') + (nama.length > 3 ? `, dan ${nama.length - 3} lainnya` : '')
  return [
    { nama: 'Status mahasiswa aktif', terpenuhi: !!status?.bolehKrs, keterangan: `Status saat ini: ${str(status?.nama)}` },
    { nama: `Lulus minimal ${sks} SKS`, terpenuhi: r.sksLulus >= sks, keterangan: `${r.sksLulus} SKS lulus` },
    { nama: 'Semua mata kuliah wajib lulus', terpenuhi: !kurang.length, keterangan: kurang.length ? `Belum lulus: ${sebut(kurang.map(m => str(m.nama)))}` : 'Semua sudah lulus' },
    { nama: `IPK minimal ${formatAngka(ipk, 2)}`, terpenuhi: r.ipk >= ipk, keterangan: `IPK ${formatAngka(r.ipk, 2)}` },
    { nama: 'Tugas Akhir selesai', terpenuhi: ta?.tahap === 'selesai', keterangan: ta?.tahap === 'selesai' ? 'Dokumen final sudah diverifikasi' : ta ? 'Masih berjalan' : 'Belum diajukan' },
    { nama: 'Nilai semester ini sudah terbit', terpenuhi: !belumTerbit.length, keterangan: belumTerbit.length ? `Menunggu: ${sebut(belumTerbit.map(n => n.nama))}` : 'Tidak ada nilai yang ditunggu' },
    { nama: `Masa studi maksimal ${batas} semester`, terpenuhi: r.semesterKe <= batas, keterangan: `Semester ${r.semesterKe}` },
  ]
}

// =====================================================================
// Database
// =====================================================================

interface YudisiumDb {
  peserta: PesertaYudisium[]
  /** Mode demo: pendaftaran dibuka di luar jadwal kalender akademik */
  dibukaDemo: boolean
}

function seed(): YudisiumDb {
  const aktif = periodeAktif()
  const lalu = mockTable('periode').filter(p => p.semester !== 'Pendek' && str(p.kode) < str(aktif.kode)).sort((a, b) => str(b.kode).localeCompare(str(a.kode)))[0] ?? aktif
  const dokumen = mockTable('persyaratan-yudisium')
  const berkas = (nim: string, tanggal: string) => Object.fromEntries(dokumen.filter(d => d.wajib).map(d => [
    d.id,
    { nama: `${str(d.nama).toLowerCase().replace(/[^a-z]+/g, '_')}_${nim}.pdf`, ukuran: 380_000, diunggah: `${tanggal}T09:00:00` },
  ]))
  const mhsByNim = (nim: string) => mockTable('mahasiswa').find(m => m.nim === nim)
  const peserta: PesertaYudisium[] = []
  const urutSk: string[] = []

  LULUSAN_AWAL.forEach((nim, i) => {
    const mhs = mhsByNim(nim)
    if (!mhs)
      return
    const prodi = cari('prodi', mhs.prodiId)
    const fakultas = cari('fakultas', prodi?.fakultasId)
    const jenjang = jenjangMhs(mhs)
    if (!urutSk.includes(str(fakultas?.id)))
      urutSk.push(str(fakultas?.id))
    const h = hasilStudi(mhs)
    const syaratSks = sksSyaratLulus(mhs)
    // Kurikulum contoh prodi selain TI belum lengkap, jadi hasil akhirnya dituliskan langsung
    const lengkap = h.sksLulus >= syaratSks
    const ipk = lengkap ? h.ipk : Math.max(h.ipk, 2.84 + (i * 17 % 70) / 100)
    const masaStudi = h.masaStudi - 1
    const kelulusan: Kelulusan = {
      ipk: Math.round(ipk * 100) / 100,
      sksLulus: lengkap ? h.sksLulus : syaratSks,
      masaStudi,
      predikat: tentukanPredikat(ipk, masaStudi, Number(jenjang?.masaStudi ?? 8), false),
      judulTa: judulLulusanAwal[i] ?? '',
      noSk: `${String(118 + urutSk.indexOf(str(fakultas?.id))).padStart(3, '0')}/UNUS/${str(fakultas?.singkatan)}/SK-YUD/VIII/2026`,
      tanggal: '2026-08-12',
      nomorIjazah: `041234${str(prodi?.kode)}2026${String(i + 1).padStart(5, '0')}`,
      diserahkan: i % 4 === 3 ? undefined : '2026-08-29',
    }
    peserta.push({
      id: `yd-${nim}`,
      mahasiswaId: mhs.id,
      periodeId: lalu.id,
      tahap: 'lulus',
      berkas: berkas(nim, '2026-07-27'),
      kelulusan,
      riwayat: [
        { waktu: '2026-07-27T09:10:00', oleh: str(mhs.nama), aksi: 'Mendaftar yudisium' },
        { waktu: '2026-08-03T13:30:00', oleh: 'Admin Prodi', aksi: 'Berkas dinyatakan lengkap' },
        { waktu: '2026-08-12T10:00:00', oleh: 'Administrator', aksi: 'Ditetapkan lulus', catatan: `SK ${kelulusan.noSk}` },
      ],
    })
  })

  // Calon pertama adalah akun demo, sengaja belum mendaftar
  CALON_LULUS.slice(1).forEach((nim, i) => {
    const mhs = mhsByNim(nim)
    if (!mhs)
      return
    const riwayat = [{ waktu: `2026-12-2${8 + i}T10:20:00`, oleh: str(mhs.nama), aksi: 'Mendaftar yudisium' }]
    if (i === 1)
      riwayat.push({ waktu: '2026-12-30T14:05:00', oleh: 'Admin Prodi TI', aksi: 'Berkas dinyatakan lengkap' })
    peserta.push({ id: `yd-${nim}`, mahasiswaId: mhs.id, periodeId: aktif.id, tahap: i === 1 ? 'diverifikasi' : 'diajukan', berkas: berkas(nim, '2026-12-28'), riwayat })
  })
  return { peserta, dibukaDemo: false }
}

const DEMO_KEY = 'akademik.yudisium'
export const db = loadDemo<YudisiumDb>(DEMO_KEY, seed)
export const persist = () => saveDemo(DEMO_KEY, db)

/** Data kelulusan resmi; undefined bila belum lulus. */
export const kelulusanMhs = (mahasiswaId: string) => db.peserta.find(p => p.mahasiswaId === mahasiswaId)?.kelulusan

export function jendelaYudisium(): JendelaYudisium {
  const kal = (kegiatan: string) => mockTable('kalender-akademik').find(k => k.periodeId === periodeAktif().id && k.kegiatan === kegiatan)
  const daftar = kal('Pendaftaran Yudisium')
  const hariIni = tanggalLokal()
  const buka = !!daftar && hariIni >= str(daftar.mulai) && hariIni <= str(daftar.selesai)
  return {
    mulai: str(daftar?.mulai),
    selesai: str(daftar?.selesai),
    buka: buka || db.dibukaDemo,
    demoDibuka: !buka && db.dibukaDemo,
    tanggalYudisium: str(kal('Yudisium')?.mulai),
  }
}
