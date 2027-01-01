import type { MasterRecord } from '@/types/master'

/*
 * Data awal (tiruan) seluruh master data Akademik.
 * Kunci objek = `key` entitas di `src/config/akademik/master-entities.ts`.
 * Nanti diganti respons GET /akademik/master/:entity dari backend.
 */

// ---------- PRNG deterministik supaya data generator selalu sama ----------
function seeded(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296
  }
}
const rand = seeded(20261204)
const pick = <T>(arr: T[]): T => arr[Math.floor(rand() * arr.length)]!
const pad = (n: number, len: number) => String(n).padStart(len, '0')

// ===================== INSTITUSI =====================
const perguruanTinggi: MasterRecord[] = [{
  id: 'pt',
  kode: '041234',
  singkatan: 'UNUS',
  nama: 'Universitas Nusantara',
  akreditasi: 'Baik Sekali',
  noSkAkreditasi: '1234/SK/BAN-PT/Ak/PT/X/2024',
  alamat: 'Jl. Pendidikan No. 1, Kel. Sukamaju',
  kota: 'Bandung',
  kodePos: '40132',
  telepon: '(022) 123-4567',
  email: 'info@kampus.ac.id',
  website: 'https://kampus.ac.id',
}]

const jenjang: MasterRecord[] = [
  { id: 'jj-d3', kode: '22', nama: 'D3', masaStudi: 6, masaStudiMaks: 10, sksLulus: 108, ipkLulus: 2, urutan: 1 },
  { id: 'jj-d4', kode: '23', nama: 'D4', masaStudi: 8, masaStudiMaks: 14, sksLulus: 144, ipkLulus: 2, urutan: 2 },
  { id: 'jj-s1', kode: '30', nama: 'S1', masaStudi: 8, masaStudiMaks: 14, sksLulus: 144, ipkLulus: 2, urutan: 3 },
  { id: 'jj-prof', kode: '31', nama: 'Profesi', masaStudi: 2, masaStudiMaks: 6, sksLulus: 36, ipkLulus: 3, urutan: 4 },
  { id: 'jj-s2', kode: '35', nama: 'S2', masaStudi: 4, masaStudiMaks: 8, sksLulus: 36, ipkLulus: 3, urutan: 5 },
  { id: 'jj-s3', kode: '40', nama: 'S3', masaStudi: 6, masaStudiMaks: 14, sksLulus: 42, ipkLulus: 3, urutan: 6 },
]

const fakultas: MasterRecord[] = [
  { id: 'fak-fti', kode: 'F01', singkatan: 'FTI', nama: 'Fakultas Teknologi Informasi', dekanId: 'dsn-01', email: 'fti@kampus.ac.id', telepon: '(022) 123-4501', aktif: true },
  { id: 'fak-feb', kode: 'F02', singkatan: 'FEB', nama: 'Fakultas Ekonomi dan Bisnis', dekanId: 'dsn-12', email: 'feb@kampus.ac.id', telepon: '(022) 123-4502', aktif: true },
  { id: 'fak-fkip', kode: 'F03', singkatan: 'FKIP', nama: 'Fakultas Keguruan dan Ilmu Pendidikan', dekanId: 'dsn-17', email: 'fkip@kampus.ac.id', telepon: '(022) 123-4503', aktif: true },
  { id: 'fak-ft', kode: 'F04', singkatan: 'FT', nama: 'Fakultas Teknik', dekanId: 'dsn-22', email: 'ft@kampus.ac.id', telepon: '(022) 123-4504', aktif: true },
]

/** `nimKode` = 2 digit kode prodi di NIM (bukan field master, hanya untuk generator). */
const prodiDefs = [
  { id: 'prodi-ti', kode: '55201', nimKode: '01', jenjangId: 'jj-s1', nama: 'Teknik Informatika', fakultasId: 'fak-fti', kaprodiId: 'dsn-02', gelar: 'S.Kom.', akreditasi: 'Unggul', perAngkatan: 10 },
  { id: 'prodi-si', kode: '57201', nimKode: '02', jenjangId: 'jj-s1', nama: 'Sistem Informasi', fakultasId: 'fak-fti', kaprodiId: 'dsn-07', gelar: 'S.Kom.', akreditasi: 'Baik Sekali', perAngkatan: 5 },
  { id: 'prodi-mi', kode: '57401', nimKode: '03', jenjangId: 'jj-d3', nama: 'Manajemen Informatika', fakultasId: 'fak-fti', kaprodiId: 'dsn-10', gelar: 'A.Md.Kom.', akreditasi: 'Baik', perAngkatan: 3 },
  { id: 'prodi-mnj', kode: '61201', nimKode: '04', jenjangId: 'jj-s1', nama: 'Manajemen', fakultasId: 'fak-feb', kaprodiId: 'dsn-13', gelar: 'S.M.', akreditasi: 'Baik Sekali', perAngkatan: 5 },
  { id: 'prodi-ak', kode: '62201', nimKode: '05', jenjangId: 'jj-s1', nama: 'Akuntansi', fakultasId: 'fak-feb', kaprodiId: 'dsn-15', gelar: 'S.Ak.', akreditasi: 'Baik Sekali', perAngkatan: 4 },
  { id: 'prodi-pmat', kode: '84202', nimKode: '06', jenjangId: 'jj-s1', nama: 'Pendidikan Matematika', fakultasId: 'fak-fkip', kaprodiId: 'dsn-18', gelar: 'S.Pd.', akreditasi: 'Baik', perAngkatan: 3 },
  { id: 'prodi-pbi', kode: '88203', nimKode: '07', jenjangId: 'jj-s1', nama: 'Pendidikan Bahasa Inggris', fakultasId: 'fak-fkip', kaprodiId: 'dsn-20', gelar: 'S.Pd.', akreditasi: 'Baik Sekali', perAngkatan: 3 },
  { id: 'prodi-ts', kode: '22201', nimKode: '08', jenjangId: 'jj-s1', nama: 'Teknik Sipil', fakultasId: 'fak-ft', kaprodiId: 'dsn-23', gelar: 'S.T.', akreditasi: 'Baik', perAngkatan: 4 },
]

const prodi: MasterRecord[] = prodiDefs.map(({ nimKode: _n, perAngkatan: _p, ...p }) => ({
  ...p,
  noSkAkreditasi: `${Math.floor(rand() * 9000 + 1000)}/SK/LAM/Akred/S/2024`,
  akreditasiBerlaku: '2029-08-31',
  aktif: true,
}))

const pejabat: MasterRecord[] = [
  { id: 'pjb-01', jabatan: 'Rektor', unit: 'Universitas Nusantara', dosenId: 'dsn-24', noSk: '001/YYS/SK/2023', mulai: '2023-03-01', selesai: '2027-02-28' },
  { id: 'pjb-02', jabatan: 'Wakil Rektor Bidang Akademik', unit: 'Universitas Nusantara', dosenId: 'dsn-03', noSk: '012/UNUS/SK/2023', mulai: '2023-03-01', selesai: '2027-02-28' },
  { id: 'pjb-03', jabatan: 'Dekan', unit: 'Fakultas Teknologi Informasi', dosenId: 'dsn-01', noSk: '045/UNUS/SK/2024', mulai: '2024-01-02', selesai: '2028-01-01' },
  { id: 'pjb-04', jabatan: 'Dekan', unit: 'Fakultas Ekonomi dan Bisnis', dosenId: 'dsn-12', noSk: '046/UNUS/SK/2024', mulai: '2024-01-02', selesai: '2028-01-01' },
  { id: 'pjb-05', jabatan: 'Ketua Program Studi', unit: 'Teknik Informatika', dosenId: 'dsn-02', noSk: '078/UNUS/SK/2024', mulai: '2024-02-01', selesai: '2028-01-31' },
  { id: 'pjb-06', jabatan: 'Ketua Program Studi', unit: 'Sistem Informasi', dosenId: 'dsn-07', noSk: '079/UNUS/SK/2024', mulai: '2024-02-01', selesai: '2028-01-31' },
  { id: 'pjb-07', jabatan: 'Kepala Biro Akademik', unit: 'Biro Administrasi Akademik', dosenId: 'dsn-05', noSk: '090/UNUS/SK/2024', mulai: '2024-03-01', selesai: '2028-02-28' },
]

// ===================== PERIODE =====================
const periode: MasterRecord[] = [
  { id: 'per-20231', kode: '20231', tahunAkademik: '2023/2024', nama: 'Ganjil 2023/2024', semester: 'Ganjil', mulai: '2023-09-01', selesai: '2024-01-31', aktif: false },
  { id: 'per-20232', kode: '20232', tahunAkademik: '2023/2024', nama: 'Genap 2023/2024', semester: 'Genap', mulai: '2024-02-01', selesai: '2024-07-31', aktif: false },
  { id: 'per-20241', kode: '20241', tahunAkademik: '2024/2025', nama: 'Ganjil 2024/2025', semester: 'Ganjil', mulai: '2024-09-01', selesai: '2025-01-31', aktif: false },
  { id: 'per-20242', kode: '20242', tahunAkademik: '2024/2025', nama: 'Genap 2024/2025', semester: 'Genap', mulai: '2025-02-01', selesai: '2025-07-31', aktif: false },
  { id: 'per-20251', kode: '20251', tahunAkademik: '2025/2026', nama: 'Ganjil 2025/2026', semester: 'Ganjil', mulai: '2025-09-01', selesai: '2026-01-31', aktif: false },
  { id: 'per-20252', kode: '20252', tahunAkademik: '2025/2026', nama: 'Genap 2025/2026', semester: 'Genap', mulai: '2026-02-01', selesai: '2026-07-31', aktif: false },
  { id: 'per-20253', kode: '20253', tahunAkademik: '2025/2026', nama: 'Pendek 2025/2026', semester: 'Pendek', mulai: '2026-07-06', selesai: '2026-08-14', aktif: false },
  { id: 'per-20261', kode: '20261', tahunAkademik: '2026/2027', nama: 'Ganjil 2026/2027', semester: 'Ganjil', mulai: '2026-09-01', selesai: '2027-01-31', aktif: true },
]

const kalenderAkademik: MasterRecord[] = [
  { id: 'kal-01', periodeId: 'per-20261', kegiatan: 'Pembayaran UKT', mulai: '2026-08-03', selesai: '2026-08-21', keterangan: 'Pembayaran UKT semester ganjil melalui virtual account.' },
  { id: 'kal-02', periodeId: 'per-20261', kegiatan: 'Pengisian KRS', mulai: '2026-08-17', selesai: '2026-08-28', keterangan: 'KRS diisi mahasiswa dan disetujui dosen wali.' },
  { id: 'kal-03', periodeId: 'per-20261', kegiatan: 'Perubahan KRS', mulai: '2026-09-07', selesai: '2026-09-11', keterangan: 'Masa tambah/batal mata kuliah.' },
  { id: 'kal-04', periodeId: 'per-20261', kegiatan: 'Perkuliahan', mulai: '2026-09-07', selesai: '2026-12-18', keterangan: '14 pertemuan tatap muka + UTS & UAS.' },
  { id: 'kal-05', periodeId: 'per-20261', kegiatan: 'Ujian Tengah Semester', mulai: '2026-10-26', selesai: '2026-11-06', keterangan: '' },
  { id: 'kal-06', periodeId: 'per-20261', kegiatan: 'Pengajuan Cuti', mulai: '2026-08-03', selesai: '2026-09-18', keterangan: 'Batas akhir pengajuan cuti akademik.' },
  { id: 'kal-07', periodeId: 'per-20261', kegiatan: 'Seminar Kerja Praktek', mulai: '2026-12-07', selesai: '2026-12-18', keterangan: 'Gelombang 1 seminar KP.' },
  { id: 'kal-08', periodeId: 'per-20261', kegiatan: 'Libur Akademik', mulai: '2026-12-21', selesai: '2027-01-01', keterangan: 'Libur Natal dan Tahun Baru.' },
  { id: 'kal-09', periodeId: 'per-20261', kegiatan: 'Ujian Akhir Semester', mulai: '2027-01-04', selesai: '2027-01-15', keterangan: '' },
  { id: 'kal-10', periodeId: 'per-20261', kegiatan: 'Input Nilai', mulai: '2027-01-11', selesai: '2027-01-25', keterangan: 'Batas akhir dosen mengunggah nilai.' },
  { id: 'kal-11', periodeId: 'per-20261', kegiatan: 'Yudisium', mulai: '2027-01-27', selesai: '2027-01-27', keterangan: '' },
  { id: 'kal-13', periodeId: 'per-20261', kegiatan: 'Pendaftaran Yudisium', mulai: '2026-12-14', selesai: '2027-01-22', keterangan: 'Pendaftaran dan unggah dokumen yudisium.' },
  { id: 'kal-12', periodeId: 'per-20252', kegiatan: 'Wisuda', mulai: '2026-08-29', selesai: '2026-08-29', keterangan: 'Wisuda periode II tahun 2026.' },
]

// ===================== KURIKULUM =====================
const kurikulum: MasterRecord[] = [
  { id: 'kur-ti-2024', kode: 'TI-2024', tahunBerlaku: 2024, nama: 'Kurikulum OBE 2024 Teknik Informatika', prodiId: 'prodi-ti', sksWajib: 135, sksPilihan: 9, aktif: true },
  { id: 'kur-ti-2020', kode: 'TI-2020', tahunBerlaku: 2020, nama: 'Kurikulum MBKM 2020 Teknik Informatika', prodiId: 'prodi-ti', sksWajib: 134, sksPilihan: 10, aktif: false },
  { id: 'kur-si-2024', kode: 'SI-2024', tahunBerlaku: 2024, nama: 'Kurikulum OBE 2024 Sistem Informasi', prodiId: 'prodi-si', sksWajib: 130, sksPilihan: 14, aktif: true },
  { id: 'kur-mnj-2024', kode: 'MNJ-2024', tahunBerlaku: 2024, nama: 'Kurikulum OBE 2024 Manajemen', prodiId: 'prodi-mnj', sksWajib: 128, sksPilihan: 16, aktif: true },
  { id: 'kur-ak-2024', kode: 'AK-2024', tahunBerlaku: 2024, nama: 'Kurikulum OBE 2024 Akuntansi', prodiId: 'prodi-ak', sksWajib: 130, sksPilihan: 14, aktif: true },
  { id: 'kur-ts-2024', kode: 'TS-2024', tahunBerlaku: 2024, nama: 'Kurikulum OBE 2024 Teknik Sipil', prodiId: 'prodi-ts', sksWajib: 136, sksPilihan: 8, aktif: true },
]

/** [kode, nama, semester, sksTeori, sksPraktik, sifat, prasyarat kode[]] */
type MkDef = [string, string, number, number, number, 'Wajib' | 'Pilihan', string[]?]
const mkTi: MkDef[] = [
  ['TIF101', 'Pendidikan Agama', 1, 2, 0, 'Wajib'],
  ['TIF102', 'Pancasila', 1, 2, 0, 'Wajib'],
  ['TIF103', 'Kalkulus', 1, 3, 0, 'Wajib'],
  ['TIF104', 'Algoritma dan Pemrograman', 1, 2, 1, 'Wajib'],
  ['TIF105', 'Pengantar Teknologi Informasi', 1, 2, 0, 'Wajib'],
  ['TIF106', 'Bahasa Inggris I', 1, 2, 0, 'Wajib'],
  ['TIF107', 'Logika Informatika', 1, 3, 0, 'Wajib'],
  ['TIF201', 'Kewarganegaraan', 2, 2, 0, 'Wajib'],
  ['TIF202', 'Matematika Diskrit', 2, 3, 0, 'Wajib', ['TIF107']],
  ['TIF203', 'Struktur Data', 2, 2, 1, 'Wajib', ['TIF104']],
  ['TIF204', 'Aljabar Linier', 2, 3, 0, 'Wajib', ['TIF103']],
  ['TIF205', 'Sistem Digital', 2, 2, 1, 'Wajib'],
  ['TIF206', 'Bahasa Indonesia', 2, 2, 0, 'Wajib'],
  ['TIF207', 'Bahasa Inggris II', 2, 2, 0, 'Wajib', ['TIF106']],
  ['TIF301', 'Basis Data', 3, 2, 1, 'Wajib', ['TIF203']],
  ['TIF302', 'Pemrograman Berorientasi Objek', 3, 2, 1, 'Wajib', ['TIF203']],
  ['TIF303', 'Organisasi dan Arsitektur Komputer', 3, 3, 0, 'Wajib', ['TIF205']],
  ['TIF304', 'Statistika dan Probabilitas', 3, 3, 0, 'Wajib'],
  ['TIF305', 'Interaksi Manusia dan Komputer', 3, 3, 0, 'Wajib'],
  ['TIF306', 'Desain dan Analisis Algoritma', 3, 3, 0, 'Wajib', ['TIF203', 'TIF202']],
  ['TIF401', 'Sistem Operasi', 4, 2, 1, 'Wajib', ['TIF303']],
  ['TIF402', 'Pemrograman Web', 4, 2, 1, 'Wajib', ['TIF301']],
  ['TIF403', 'Jaringan Komputer', 4, 2, 1, 'Wajib'],
  ['TIF404', 'Rekayasa Perangkat Lunak', 4, 3, 0, 'Wajib', ['TIF302']],
  ['TIF405', 'Kecerdasan Buatan', 4, 3, 0, 'Wajib', ['TIF304']],
  ['TIF406', 'Teori Bahasa dan Otomata', 4, 3, 0, 'Wajib', ['TIF202']],
  ['TIF501', 'Pemrograman Mobile', 5, 2, 1, 'Wajib', ['TIF302']],
  ['TIF502', 'Keamanan Informasi', 5, 3, 0, 'Wajib', ['TIF403']],
  ['TIF503', 'Pembelajaran Mesin', 5, 2, 1, 'Wajib', ['TIF405']],
  ['TIF504', 'Manajemen Proyek Perangkat Lunak', 5, 3, 0, 'Wajib', ['TIF404']],
  ['TIF505', 'Komputasi Awan', 5, 2, 1, 'Pilihan', ['TIF403']],
  ['TIF506', 'Pengolahan Citra Digital', 5, 2, 1, 'Pilihan', ['TIF204']],
  ['TIF601', 'Kerja Praktek', 6, 0, 2, 'Wajib'],
  ['TIF602', 'Metodologi Penelitian', 6, 2, 0, 'Wajib'],
  ['TIF603', 'Kewirausahaan', 6, 2, 0, 'Wajib'],
  ['TIF604', 'Pemrosesan Bahasa Alami', 6, 2, 1, 'Pilihan', ['TIF503']],
  ['TIF605', 'DevOps dan Rekayasa Rilis', 6, 2, 1, 'Pilihan', ['TIF404']],
  ['TIF606', 'Forensik Digital', 6, 2, 1, 'Pilihan', ['TIF502']],
  ['TIF701', 'Kuliah Kerja Nyata', 7, 0, 3, 'Wajib'],
  ['TIF702', 'Etika Profesi', 7, 2, 0, 'Wajib'],
  ['TIF703', 'Proposal Tugas Akhir', 7, 2, 0, 'Wajib', ['TIF602']],
  ['TIF801', 'Tugas Akhir', 8, 0, 6, 'Wajib', ['TIF703']],
  // Kelasnya dijadwalkan terakhir (lihat seedKelas) supaya jadwal skenario demo tidak bergeser
  ['TIF507', 'Basis Data Lanjut', 5, 2, 1, 'Wajib', ['TIF301']],
  ['TIF508', 'Grafika Komputer', 5, 2, 1, 'Wajib', ['TIF204']],
  ['TIF607', 'Sistem Terdistribusi', 6, 3, 0, 'Wajib', ['TIF403']],
  ['TIF608', 'Pengujian Perangkat Lunak', 6, 2, 1, 'Wajib', ['TIF404']],
  ['TIF609', 'Penambangan Data', 6, 2, 1, 'Wajib', ['TIF304']],
  ['TIF610', 'Arsitektur Perangkat Lunak', 6, 3, 0, 'Wajib', ['TIF404']],
  ['TIF704', 'Proyek Perangkat Lunak', 7, 1, 2, 'Wajib', ['TIF504']],
  ['TIF705', 'Internet of Things', 7, 2, 1, 'Wajib', ['TIF403']],
  ['TIF706', 'Tata Kelola Teknologi Informasi', 7, 3, 0, 'Wajib'],
  ['TIF707', 'Hukum dan Kebijakan Siber', 7, 3, 0, 'Wajib'],
  ['TIF708', 'Analisis Big Data', 7, 2, 1, 'Pilihan', ['TIF503']],
  ['TIF709', 'Realitas Virtual dan Tertambah', 7, 2, 1, 'Pilihan', ['TIF508']],
  ['TIF802', 'Kapita Selekta Informatika', 8, 3, 0, 'Wajib'],
]
const mkSi: MkDef[] = [
  ['SIF101', 'Pengantar Sistem Informasi', 1, 3, 0, 'Wajib'],
  ['SIF102', 'Dasar Pemrograman', 1, 2, 1, 'Wajib'],
  ['SIF103', 'Matematika Bisnis', 1, 3, 0, 'Wajib'],
  ['SIF201', 'Analisis Proses Bisnis', 2, 3, 0, 'Wajib', ['SIF101']],
  ['SIF202', 'Basis Data', 2, 2, 1, 'Wajib', ['SIF102']],
  ['SIF301', 'Analisis dan Perancangan Sistem', 3, 3, 0, 'Wajib', ['SIF201']],
  ['SIF302', 'Sistem Enterprise (ERP)', 3, 2, 1, 'Wajib'],
  ['SIF401', 'Tata Kelola TI', 4, 3, 0, 'Wajib'],
  ['SIF402', 'Business Intelligence', 4, 2, 1, 'Pilihan', ['SIF202']],
  ['SIF601', 'Kerja Praktek', 6, 0, 2, 'Wajib'],
]
const mkMnj: MkDef[] = [
  ['MNJ101', 'Pengantar Manajemen', 1, 3, 0, 'Wajib'],
  ['MNJ102', 'Pengantar Ekonomi Mikro', 1, 3, 0, 'Wajib'],
  ['MNJ201', 'Manajemen Pemasaran', 2, 3, 0, 'Wajib', ['MNJ101']],
  ['MNJ202', 'Manajemen Keuangan', 2, 3, 0, 'Wajib', ['MNJ101']],
  ['MNJ301', 'Manajemen Sumber Daya Manusia', 3, 3, 0, 'Wajib'],
  ['MNJ601', 'Kerja Praktek', 6, 0, 2, 'Wajib'],
]
const mkAk: MkDef[] = [
  ['AKT101', 'Pengantar Akuntansi I', 1, 3, 0, 'Wajib'],
  ['AKT201', 'Pengantar Akuntansi II', 2, 3, 0, 'Wajib', ['AKT101']],
  ['AKT301', 'Akuntansi Biaya', 3, 3, 0, 'Wajib', ['AKT201']],
  ['AKT401', 'Auditing', 4, 3, 0, 'Wajib', ['AKT301']],
  ['AKT601', 'Kerja Praktek', 6, 0, 2, 'Wajib'],
]
const mkTs: MkDef[] = [
  ['TSP101', 'Mekanika Teknik I', 1, 3, 0, 'Wajib'],
  ['TSP102', 'Menggambar Teknik', 1, 1, 1, 'Wajib'],
  ['TSP201', 'Mekanika Teknik II', 2, 3, 0, 'Wajib', ['TSP101']],
  ['TSP301', 'Struktur Beton', 3, 3, 0, 'Wajib', ['TSP201']],
  ['TSP601', 'Kerja Praktek', 6, 0, 2, 'Wajib'],
]
/** Mata kuliah kurikulum lama TI (untuk contoh ekuivalensi) */
const mkTiLama: MkDef[] = [
  ['TI1104', 'Dasar Pemrograman', 1, 2, 1, 'Wajib'],
  ['TI2203', 'Struktur Data dan Algoritma', 2, 2, 1, 'Wajib'],
  ['TI3301', 'Sistem Basis Data', 3, 2, 1, 'Wajib'],
]

function buildMk(defs: MkDef[], prodiId: string, kurikulumId: string): MasterRecord[] {
  const idOf = (k: string) => `mk-${k.toLowerCase()}`
  return defs.map(([kode, nama, semester, sksTeori, sksPraktik, sifat, pras]) => ({
    id: idOf(kode),
    kode,
    nama,
    namaInggris: '',
    semester,
    prodiId,
    kurikulumId,
    sksTeori,
    sksPraktik,
    sks: sksTeori + sksPraktik,
    sifat,
    jenis: nama === 'Kerja Praktek' || nama === 'Kuliah Kerja Nyata'
      ? 'Lapangan'
      : nama === 'Tugas Akhir' ? 'Tugas Akhir' : sksPraktik ? 'Teori + Praktikum' : 'Teori',
    prasyaratIds: (pras ?? []).map(idOf),
  }))
}

const mataKuliah: MasterRecord[] = [
  ...buildMk(mkTi, 'prodi-ti', 'kur-ti-2024'),
  ...buildMk(mkTiLama, 'prodi-ti', 'kur-ti-2020'),
  ...buildMk(mkSi, 'prodi-si', 'kur-si-2024'),
  ...buildMk(mkMnj, 'prodi-mnj', 'kur-mnj-2024'),
  ...buildMk(mkAk, 'prodi-ak', 'kur-ak-2024'),
  ...buildMk(mkTs, 'prodi-ts', 'kur-ts-2024'),
]

const ekuivalensi: MasterRecord[] = [
  { id: 'ekv-01', prodiId: 'prodi-ti', mkLamaId: 'mk-ti1104', mkBaruId: 'mk-tif104', keterangan: 'Setara penuh (3 SKS).' },
  { id: 'ekv-02', prodiId: 'prodi-ti', mkLamaId: 'mk-ti2203', mkBaruId: 'mk-tif203', keterangan: 'Setara penuh (3 SKS).' },
  { id: 'ekv-03', prodiId: 'prodi-ti', mkLamaId: 'mk-ti3301', mkBaruId: 'mk-tif301', keterangan: 'Setara penuh (3 SKS).' },
]

const peminatan: MasterRecord[] = [
  { id: 'pmn-01', nama: 'Rekayasa Perangkat Lunak', prodiId: 'prodi-ti', deskripsi: 'Pengembangan perangkat lunak skala besar, arsitektur, dan DevOps.', aktif: true },
  { id: 'pmn-02', nama: 'Kecerdasan Buatan & Sains Data', prodiId: 'prodi-ti', deskripsi: 'Pembelajaran mesin, pemrosesan bahasa alami, dan visi komputer.', aktif: true },
  { id: 'pmn-03', nama: 'Jaringan & Keamanan Siber', prodiId: 'prodi-ti', deskripsi: 'Infrastruktur jaringan, komputasi awan, dan keamanan informasi.', aktif: true },
  { id: 'pmn-04', nama: 'Sistem Enterprise', prodiId: 'prodi-si', deskripsi: 'ERP, tata kelola TI, dan integrasi proses bisnis.', aktif: true },
  { id: 'pmn-05', nama: 'Manajemen Pemasaran Digital', prodiId: 'prodi-mnj', deskripsi: 'Pemasaran berbasis data dan kanal digital.', aktif: true },
]

const profilLulusan: MasterRecord[] = [
  { id: 'pl-01', kode: 'PL-01', prodiId: 'prodi-ti', nama: 'Software Engineer', deskripsi: 'Mampu merancang, membangun, dan memelihara perangkat lunak yang andal.' },
  { id: 'pl-02', kode: 'PL-02', prodiId: 'prodi-ti', nama: 'Data Scientist', deskripsi: 'Mampu mengolah dan menganalisis data untuk mendukung keputusan.' },
  { id: 'pl-03', kode: 'PL-03', prodiId: 'prodi-ti', nama: 'Network & Security Engineer', deskripsi: 'Mampu membangun dan mengamankan infrastruktur jaringan.' },
  { id: 'pl-04', kode: 'PL-04', prodiId: 'prodi-ti', nama: 'Technopreneur', deskripsi: 'Mampu mengembangkan usaha berbasis teknologi informasi.' },
]

const cpl: MasterRecord[] = [
  { id: 'cpl-01', kode: 'CPL-01', prodiId: 'prodi-ti', aspek: 'Sikap', deskripsi: 'Menunjukkan sikap bertanggung jawab atas pekerjaan di bidang keahliannya secara mandiri.' },
  { id: 'cpl-02', kode: 'CPL-02', prodiId: 'prodi-ti', aspek: 'Sikap', deskripsi: 'Menginternalisasi nilai, norma, dan etika akademik serta etika profesi.' },
  { id: 'cpl-03', kode: 'CPL-03', prodiId: 'prodi-ti', aspek: 'Pengetahuan', deskripsi: 'Menguasai konsep teoretis matematika diskrit, algoritma, dan struktur data.' },
  { id: 'cpl-04', kode: 'CPL-04', prodiId: 'prodi-ti', aspek: 'Pengetahuan', deskripsi: 'Menguasai konsep rekayasa perangkat lunak, basis data, dan jaringan komputer.' },
  { id: 'cpl-05', kode: 'CPL-05', prodiId: 'prodi-ti', aspek: 'Keterampilan Umum', deskripsi: 'Mampu menerapkan pemikiran logis, kritis, dan sistematis dalam pengembangan IPTEK.' },
  { id: 'cpl-06', kode: 'CPL-06', prodiId: 'prodi-ti', aspek: 'Keterampilan Umum', deskripsi: 'Mampu bekerja sama dalam tim dan mengomunikasikan hasil kerja secara efektif.' },
  { id: 'cpl-07', kode: 'CPL-07', prodiId: 'prodi-ti', aspek: 'Keterampilan Khusus', deskripsi: 'Mampu merancang dan membangun aplikasi perangkat lunak sesuai kebutuhan pengguna.' },
  { id: 'cpl-08', kode: 'CPL-08', prodiId: 'prodi-ti', aspek: 'Keterampilan Khusus', deskripsi: 'Mampu menerapkan metode kecerdasan buatan untuk menyelesaikan masalah nyata.' },
  { id: 'cpl-09', kode: 'CPL-09', prodiId: 'prodi-ti', aspek: 'Keterampilan Khusus', deskripsi: 'Mampu merancang infrastruktur jaringan dan menerapkan prinsip keamanan informasi.' },
]

const bahanKajian: MasterRecord[] = [
  { id: 'bk-01', kode: 'BK-01', prodiId: 'prodi-ti', nama: 'Dasar Matematika Komputasi', deskripsi: 'Kalkulus, matematika diskrit, aljabar linier, statistika.' },
  { id: 'bk-02', kode: 'BK-02', prodiId: 'prodi-ti', nama: 'Algoritma dan Pemrograman', deskripsi: 'Paradigma pemrograman, struktur data, analisis algoritma.' },
  { id: 'bk-03', kode: 'BK-03', prodiId: 'prodi-ti', nama: 'Rekayasa Perangkat Lunak', deskripsi: 'Analisis kebutuhan, perancangan, pengujian, manajemen proyek.' },
  { id: 'bk-04', kode: 'BK-04', prodiId: 'prodi-ti', nama: 'Sistem dan Jaringan', deskripsi: 'Arsitektur komputer, sistem operasi, jaringan, keamanan.' },
  { id: 'bk-05', kode: 'BK-05', prodiId: 'prodi-ti', nama: 'Kecerdasan Buatan', deskripsi: 'Penalaran, pembelajaran mesin, pengolahan bahasa dan citra.' },
  { id: 'bk-06', kode: 'BK-06', prodiId: 'prodi-ti', nama: 'Manajemen Data', deskripsi: 'Basis data, gudang data, dan analitik.' },
]

// ===================== SDM =====================
const jabatanFungsional: MasterRecord[] = [
  { id: 'jf-tp', nama: 'Tenaga Pengajar', angkaKredit: 0, urutan: 1 },
  { id: 'jf-aa', nama: 'Asisten Ahli', angkaKredit: 150, urutan: 2 },
  { id: 'jf-l', nama: 'Lektor', angkaKredit: 200, urutan: 3 },
  { id: 'jf-lk', nama: 'Lektor Kepala', angkaKredit: 400, urutan: 4 },
  { id: 'jf-gb', nama: 'Guru Besar', angkaKredit: 850, urutan: 5 },
]

const pangkat: MasterRecord[] = [
  ['III/a', 'Penata Muda'],
  ['III/b', 'Penata Muda Tingkat I'],
  ['III/c', 'Penata'],
  ['III/d', 'Penata Tingkat I'],
  ['IV/a', 'Pembina'],
  ['IV/b', 'Pembina Tingkat I'],
  ['IV/c', 'Pembina Utama Muda'],
  ['IV/d', 'Pembina Utama Madya'],
  ['IV/e', 'Pembina Utama'],
].map(([golongan, p], i) => ({ id: `pg-${i + 1}`, golongan, pangkat: p }))

/** [nama, jk, prodiId, jabatanFungsionalId, pangkat index, pendidikan, status] */
const dosenDefs: [string, 'L' | 'P', string, string, number, 'S2' | 'S3', string?][] = [
  ['Prof. Dr. Ahmad Hidayat, M.T.', 'L', 'prodi-ti', 'jf-gb', 8, 'S3'],
  ['Dr. Bambang Sutrisno, M.Kom.', 'L', 'prodi-ti', 'jf-lk', 5, 'S3'],
  ['Dr. Rina Kusumawati, M.Sc.', 'P', 'prodi-ti', 'jf-lk', 6, 'S3'],
  ['Dr. Siti Rahmawati, M.Kom.', 'P', 'prodi-ti', 'jf-l', 3, 'S3'],
  ['Agus Setiawan, S.Kom., M.T.', 'L', 'prodi-ti', 'jf-l', 2, 'S2'],
  ['Dewi Anggraini, S.Kom., M.Cs.', 'P', 'prodi-ti', 'jf-aa', 1, 'S2'],
  ['Hendra Wijaya, S.T., M.Kom.', 'L', 'prodi-si', 'jf-l', 3, 'S2'],
  ['Fitri Handayani, S.Kom., M.Kom.', 'P', 'prodi-si', 'jf-aa', 1, 'S2'],
  ['Yusuf Maulana, S.Kom., M.T.', 'L', 'prodi-ti', 'jf-aa', 0, 'S2', 'Tugas Belajar'],
  ['Andi Prasetyo, A.Md., S.Kom., M.Kom.', 'L', 'prodi-mi', 'jf-l', 2, 'S2'],
  ['Nur Aisyah, S.Kom., M.Kom.', 'P', 'prodi-mi', 'jf-tp', 0, 'S2'],
  ['Dr. Hj. Lilis Suryani, S.E., M.M.', 'P', 'prodi-mnj', 'jf-lk', 6, 'S3'],
  ['Rudi Hartono, S.E., M.M.', 'L', 'prodi-mnj', 'jf-l', 3, 'S2'],
  ['Maya Sari, S.E., M.B.A.', 'P', 'prodi-mnj', 'jf-aa', 1, 'S2'],
  ['Dr. Taufik Rahman, S.E., M.Ak., Ak.', 'L', 'prodi-ak', 'jf-lk', 5, 'S3'],
  ['Indah Permatasari, S.E., M.Ak.', 'P', 'prodi-ak', 'jf-aa', 1, 'S2'],
  ['Prof. Dr. Sri Wahyuni, M.Pd.', 'P', 'prodi-pmat', 'jf-gb', 7, 'S3'],
  ['Dedi Kurniawan, S.Pd., M.Pd.', 'L', 'prodi-pmat', 'jf-l', 2, 'S2'],
  ['Ratna Dewi, S.Pd., M.Pd.', 'P', 'prodi-pmat', 'jf-aa', 0, 'S2'],
  ['Michael Tanoto, S.S., M.A.', 'L', 'prodi-pbi', 'jf-l', 3, 'S2'],
  ['Larasati Putri, S.Pd., M.TESOL', 'P', 'prodi-pbi', 'jf-aa', 1, 'S2', 'Cuti'],
  ['Dr. Ir. Joko Santoso, M.T.', 'L', 'prodi-ts', 'jf-lk', 6, 'S3'],
  ['Eko Purnomo, S.T., M.T.', 'L', 'prodi-ts', 'jf-l', 3, 'S2'],
  ['Prof. Dr. Ir. Suharto Wibowo, M.Sc.', 'L', 'prodi-ts', 'jf-gb', 8, 'S3'],
]

/** NIP 18 digit: tanggal lahir, TMT, jenis kelamin, nomor urut. Diturunkan dari satu angka acak 0–1. */
function buatNip(r: number, jk: string, no: number) {
  const n = Math.floor(r * 1e6)
  const lahir = 1965 + n % 25
  return `${lahir}${pad(n % 12 + 1, 2)}${pad(n % 28 + 1, 2)}${lahir + 27}${n % 2 ? '04' : '12'}${jk === 'L' ? 1 : 2}${pad(no, 3)}`
}

const dosen: MasterRecord[] = dosenDefs.map(([nm, jk, prodiId, jf, pg, pend, status], i) => {
  const no = i + 1
  const isSiti = nm.startsWith('Dr. Siti Rahmawati')
  const slug = nm.replace(/^(Prof\.|Dr\.|Ir\.|Hj\.|\s)+/g, '').split(',')[0]!.toLowerCase().split(' ').slice(0, 2).join('.')
  return {
    id: `dsn-${pad(no, 2)}`,
    nidn: isSiti ? '0412058701' : `04${pad(Math.floor(rand() * 99999999), 8)}`,
    nip: isSiti ? '198705122015041001' : buatNip(rand(), String(jk), no),
    nama: nm,
    jenisKelamin: jk,
    prodiId,
    jabatanFungsionalId: jf,
    pangkatId: `pg-${pg + 1}`,
    pendidikan: pend,
    statusPegawai: no % 7 === 0 ? 'Dosen Tidak Tetap' : 'Dosen Tetap',
    email: `${slug}@kampus.ac.id`,
    telepon: `08${pad(Math.floor(rand() * 9999999999), 10)}`,
    status: status ?? 'Aktif',
  }
})

// ===================== MAHASISWA =====================
const statusMahasiswa: MasterRecord[] = [
  { id: 'st-a', kode: 'A', nama: 'Aktif', bolehKrs: true, akhir: false, keterangan: 'Terdaftar dan mengikuti perkuliahan pada periode berjalan.' },
  { id: 'st-c', kode: 'C', nama: 'Cuti', bolehKrs: false, akhir: false, keterangan: 'Cuti akademik resmi, tidak dihitung masa studi.' },
  { id: 'st-n', kode: 'N', nama: 'Non-aktif', bolehKrs: false, akhir: false, keterangan: 'Tidak melakukan registrasi/KRS tanpa keterangan.' },
  { id: 'st-m', kode: 'M', nama: 'Kampus Merdeka', bolehKrs: true, akhir: false, keterangan: 'Mengikuti program MBKM di luar prodi.' },
  { id: 'st-l', kode: 'L', nama: 'Lulus', bolehKrs: false, akhir: true, keterangan: 'Telah menyelesaikan studi.' },
  { id: 'st-d', kode: 'D', nama: 'Drop-out', bolehKrs: false, akhir: true, keterangan: 'Dikeluarkan karena melampaui batas studi/pelanggaran.' },
  { id: 'st-k', kode: 'K', nama: 'Mengundurkan diri', bolehKrs: false, akhir: true, keterangan: 'Keluar atas permintaan sendiri.' },
]

const jalurMasuk: MasterRecord[] = [
  { id: 'jm-snbp', kode: 'SNBP', nama: 'Seleksi Nasional Berdasarkan Prestasi', keterangan: '', aktif: true },
  { id: 'jm-snbt', kode: 'SNBT', nama: 'Seleksi Nasional Berdasarkan Tes', keterangan: '', aktif: true },
  { id: 'jm-mandiri', kode: 'MANDIRI', nama: 'Seleksi Mandiri', keterangan: 'Tes masuk yang diselenggarakan kampus.', aktif: true },
  { id: 'jm-prestasi', kode: 'PRESTASI', nama: 'Jalur Prestasi & Beasiswa', keterangan: 'Prestasi akademik/non-akademik.', aktif: true },
  { id: 'jm-transfer', kode: 'TRANSFER', nama: 'Pindahan / Transfer', keterangan: 'Mahasiswa pindahan dari PT lain.', aktif: true },
  { id: 'jm-rpl', kode: 'RPL', nama: 'Rekognisi Pembelajaran Lampau', keterangan: 'Pengakuan pengalaman kerja.', aktif: true },
]

const kelasProgram: MasterRecord[] = [
  { id: 'kp-pagi', kode: 'REG-P', nama: 'Reguler Pagi', keterangan: 'Perkuliahan Senin–Jumat, 07.30–15.00.', aktif: true },
  { id: 'kp-sore', kode: 'REG-S', nama: 'Reguler Sore', keterangan: 'Perkuliahan Senin–Jumat, 15.30–21.00.', aktif: true },
  { id: 'kp-kary', kode: 'KARY', nama: 'Kelas Karyawan', keterangan: 'Perkuliahan Sabtu–Minggu.', aktif: true },
]

const agama: MasterRecord[] = [
  ['1', 'Islam'],
  ['2', 'Kristen Protestan'],
  ['3', 'Katolik'],
  ['4', 'Hindu'],
  ['5', 'Buddha'],
  ['6', 'Konghucu'],
].map(([kode, n]) => ({ id: `agm-${kode}`, kode, nama: n }))

const namaDepanL = ['Muhammad', 'Rizky', 'Ahmad', 'Fajar', 'Dimas', 'Bayu', 'Arif', 'Galih', 'Hafiz', 'Ilham', 'Kevin', 'Naufal', 'Raka', 'Yoga', 'Daffa', 'Farel', 'Aditya', 'Bagas', 'Reza', 'Teguh']
const namaDepanP = ['Putri', 'Nadia', 'Aulia', 'Salsabila', 'Annisa', 'Dinda', 'Intan', 'Laras', 'Nabila', 'Rahma', 'Syifa', 'Tiara', 'Zahra', 'Amelia', 'Citra', 'Kirana', 'Melati', 'Wulan', 'Ayu', 'Fitria']
const namaBelakang = ['Pratama', 'Saputra', 'Hidayat', 'Nugraha', 'Ramadhan', 'Kurniawan', 'Wijaya', 'Lestari', 'Permata', 'Maharani', 'Siregar', 'Nasution', 'Simanjuntak', 'Gunawan', 'Santoso', 'Firmansyah', 'Utami', 'Anggraini', 'Setiawan', 'Purnama']
const kotaLahir = ['Bandung', 'Jakarta', 'Bogor', 'Bekasi', 'Cimahi', 'Garut', 'Tasikmalaya', 'Cirebon', 'Sumedang', 'Sukabumi', 'Semarang', 'Medan']

const angkatanList = [2022, 2023, 2024, 2025, 2026]
/** Faktor pertumbuhan penerimaan per angkatan */
const faktorAngkatan: Record<number, number> = { 2022: 0.7, 2023: 0.85, 2024: 1, 2025: 1.1, 2026: 1.3 }
const mahasiswa: MasterRecord[] = []
for (const p of prodiDefs) {
  const dosenProdi = dosen.filter(d => d.prodiId === p.id && d.status === 'Aktif')
  for (const angkatan of angkatanList) {
    const jumlah = Math.max(2, Math.round(p.perAngkatan * faktorAngkatan[angkatan]!))
    for (let i = 1; i <= jumlah; i++) {
      const jk = rand() < 0.5 ? 'L' : 'P'
      const nimSeq = p.id === 'prodi-ti' && angkatan === 2023 && i === 1 ? 45 : i
      const nim = `${angkatan}${p.nimKode}${pad(nimSeq, 4)}`
      const isRizky = nim === '2023010045'
      const acak = isRizky ? '' : `${pick(jk === 'L' ? namaDepanL : namaDepanP)} ${pick(namaBelakang)}`
      // Nama akun demo jangan dipakai mahasiswa lain
      const nm = isRizky ? 'Rizky Pratama' : acak === 'Rizky Pratama' ? 'Rizky Ramadhan' : acak
      // Sebaran status yang realistis: angkatan lama sebagian lulus/cuti/non-aktif
      const r = rand()
      let statusId = 'st-a'
      if (!isRizky) {
        if (angkatan === 2022 && r < 0.25)
          statusId = 'st-l'
        else if (r < 0.05)
          statusId = 'st-c'
        else if (r < 0.09)
          statusId = 'st-n'
        else if (r < 0.13 && angkatan <= 2024)
          statusId = 'st-m'
        else if (r < 0.14)
          statusId = 'st-k'
        else if (r < 0.16 && angkatan === 2022)
          statusId = 'st-d'
      }
      const tahunLahir = angkatan - 18 - Math.floor(rand() * 2)
      mahasiswa.push({
        id: `mhs-${nim}`,
        nim,
        angkatan,
        nama: nm,
        jenisKelamin: isRizky ? 'L' : jk,
        agamaId: rand() < 0.85 ? 'agm-1' : pick(['agm-2', 'agm-3', 'agm-4', 'agm-5']),
        tempatLahir: pick(kotaLahir),
        tanggalLahir: `${tahunLahir}-${pad(Math.floor(rand() * 12) + 1, 2)}-${pad(Math.floor(rand() * 28) + 1, 2)}`,
        prodiId: p.id,
        kelasProgramId: rand() < 0.75 ? 'kp-pagi' : pick(['kp-sore', 'kp-kary']),
        jalurMasukId: pick(['jm-snbp', 'jm-snbt', 'jm-mandiri', 'jm-mandiri', 'jm-prestasi']),
        jenisPendaftaran: 'Peserta didik baru',
        dosenWaliId: isRizky ? 'dsn-04' : (dosenProdi.length ? pick(dosenProdi).id : undefined),
        statusId,
        email: `${nm.toLowerCase().replace(/[^a-z]+/g, '.')}${pad(nimSeq, 2)}@student.kampus.ac.id`,
        telepon: `08${pad(Math.floor(rand() * 9999999999), 10)}`,
        alamat: `Jl. ${pick(['Merdeka', 'Sudirman', 'Diponegoro', 'Asia Afrika', 'Dago', 'Pasteur', 'Cihampelas'])} No. ${Math.floor(rand() * 200) + 1}, ${pick(kotaLahir)}`,
      })
    }
  }
}

// ===================== PERKULIAHAN =====================
const gedung: MasterRecord[] = [
  { id: 'gd-a', kode: 'GD-A', nama: 'Gedung A (Rektorat)', jumlahLantai: 5, lokasi: 'Kampus Utama' },
  { id: 'gd-b', kode: 'GD-B', nama: 'Gedung B (Teknologi Informasi)', jumlahLantai: 4, lokasi: 'Kampus Utama' },
  { id: 'gd-c', kode: 'GD-C', nama: 'Gedung C (Ekonomi & Pendidikan)', jumlahLantai: 4, lokasi: 'Kampus Utama' },
  { id: 'gd-d', kode: 'GD-D', nama: 'Gedung D (Teknik)', jumlahLantai: 3, lokasi: 'Kampus 2, Jl. Industri' },
]

const ruang: MasterRecord[] = [
  ['B-201', 'Ruang Kuliah B-201', 'gd-b', 2, 'Kelas', 40],
  ['B-202', 'Ruang Kuliah B-202', 'gd-b', 2, 'Kelas', 40],
  ['B-203', 'Ruang Kuliah B-203', 'gd-b', 2, 'Kelas', 50],
  ['B-301', 'Lab Pemrograman 1', 'gd-b', 3, 'Laboratorium', 35],
  ['B-302', 'Lab Pemrograman 2', 'gd-b', 3, 'Laboratorium', 35],
  ['B-303', 'Lab Jaringan Komputer', 'gd-b', 3, 'Laboratorium', 30],
  ['B-401', 'Ruang Seminar FTI', 'gd-b', 4, 'Ruang Seminar', 60],
  ['C-101', 'Ruang Kuliah C-101', 'gd-c', 1, 'Kelas', 45],
  ['C-102', 'Ruang Kuliah C-102', 'gd-c', 1, 'Kelas', 45],
  ['C-201', 'Lab Akuntansi', 'gd-c', 2, 'Laboratorium', 30],
  ['D-101', 'Ruang Kuliah D-101', 'gd-d', 1, 'Kelas', 40],
  ['D-102', 'Lab Struktur & Bahan', 'gd-d', 1, 'Laboratorium', 25],
  ['A-501', 'Aula Utama', 'gd-a', 5, 'Aula', 400],
].map(([kd, n, gedungId, lantai, jenis, kapasitas]) => ({
  id: `rg-${String(kd).toLowerCase()}`,
  kode: kd,
  nama: n,
  gedungId,
  lantai,
  jenis,
  kapasitas,
  kondisi: kd === 'B-303' ? 'Perbaikan' : 'Siap pakai',
}))

const sesiKuliah: MasterRecord[] = [
  ['Sesi 1', 'kp-pagi', '07:30', '09:10'],
  ['Sesi 2', 'kp-pagi', '09:20', '11:00'],
  ['Sesi 3', 'kp-pagi', '11:10', '12:50'],
  ['Sesi 4', 'kp-pagi', '13:30', '15:10'],
  ['Sesi 5', 'kp-sore', '15:30', '17:10'],
  ['Sesi 6', 'kp-sore', '18:30', '20:10'],
  ['Sesi Akhir Pekan 1', 'kp-kary', '08:00', '10:30'],
  ['Sesi Akhir Pekan 2', 'kp-kary', '10:45', '13:15'],
].map(([n, kelasProgramId, mulai, selesai], i) => ({ id: `ss-${i + 1}`, nama: n, kelasProgramId, mulai, selesai }))

// ===================== PENILAIAN =====================
const skalaNilai: MasterRecord[] = [
  ['A', 4, 85, 100, true],
  ['A-', 3.75, 80, 84.99, true],
  ['B+', 3.5, 75, 79.99, true],
  ['B', 3, 70, 74.99, true],
  ['B-', 2.75, 65, 69.99, true],
  ['C+', 2.5, 60, 64.99, true],
  ['C', 2, 55, 59.99, true],
  ['D', 1, 40, 54.99, false],
  ['E', 0, 0, 39.99, false],
].map(([huruf, bobot, nilaiMin, nilaiMax, lulus]) => ({ id: `sn-${String(huruf).replace('+', 'p').replace('-', 'm').toLowerCase()}`, huruf, bobot, nilaiMin, nilaiMax, lulus }))

const komponenNilai: MasterRecord[] = [
  { id: 'kn-hdr', kode: 'HDR', nama: 'Kehadiran', bobot: 10, keterangan: 'Minimal 75% kehadiran untuk boleh mengikuti UAS.' },
  { id: 'kn-tgs', kode: 'TGS', nama: 'Tugas', bobot: 20, keterangan: '' },
  { id: 'kn-kuis', kode: 'KUIS', nama: 'Kuis', bobot: 10, keterangan: '' },
  { id: 'kn-uts', kode: 'UTS', nama: 'Ujian Tengah Semester', bobot: 25, keterangan: '' },
  { id: 'kn-uas', kode: 'UAS', nama: 'Ujian Akhir Semester', bobot: 35, keterangan: '' },
]

const bebanSks: MasterRecord[] = [
  { id: 'bs-1', ipsMin: 0, ipsMax: 1.49, maksSks: 15, keterangan: '' },
  { id: 'bs-2', ipsMin: 1.5, ipsMax: 1.99, maksSks: 18, keterangan: '' },
  { id: 'bs-3', ipsMin: 2, ipsMax: 2.49, maksSks: 20, keterangan: '' },
  { id: 'bs-4', ipsMin: 2.5, ipsMax: 2.99, maksSks: 22, keterangan: '' },
  { id: 'bs-5', ipsMin: 3, ipsMax: 4, maksSks: 24, keterangan: 'Semester 1 & 2 maksimal 20 SKS.' },
]

const predikatKelulusan: MasterRecord[] = [
  { id: 'pk-1', nama: 'Dengan Pujian (Cum Laude)', ipkMin: 3.51, ipkMax: 4, tambahSemester: 1, tanpaNilaiD: true, keterangan: '' },
  { id: 'pk-2', nama: 'Sangat Memuaskan', ipkMin: 3.01, ipkMax: 3.5, keterangan: '' },
  { id: 'pk-3', nama: 'Memuaskan', ipkMin: 2.76, ipkMax: 3, keterangan: '' },
  { id: 'pk-4', nama: 'Cukup', ipkMin: 2, ipkMax: 2.75, keterangan: '' },
]

// ===================== KERJA PRAKTEK =====================
const instansiKp: MasterRecord[] = [
  { id: 'ins-01', nama: 'PT Telekomunikasi Nusantara Tbk', bidang: 'Telekomunikasi', kota: 'Bandung', alamat: 'Jl. Japati No. 1', kontak: 'Bpk. Hari (HRD)', telepon: '(022) 452-1000', email: 'magang@telnus.co.id', kerjaSama: 'MoU aktif' },
  { id: 'ins-02', nama: 'Bank Daerah Jawa Barat', bidang: 'Perbankan & Keuangan', kota: 'Bandung', alamat: 'Jl. Naripan No. 12', kontak: 'Ibu Wati', telepon: '(022) 423-4567', email: 'internship@bankdaerah.co.id', kerjaSama: 'MoU aktif' },
  { id: 'ins-03', nama: 'Dinas Komunikasi dan Informatika Kota', bidang: 'Pemerintahan', kota: 'Bandung', alamat: 'Jl. Wastukencana No. 2', kontak: 'Bpk. Dodi', telepon: '(022) 420-1111', email: 'diskominfo@kota.go.id', kerjaSama: 'MoU aktif' },
  { id: 'ins-04', nama: 'PT Solusi Digital Kreatif', bidang: 'Teknologi Informasi', kota: 'Jakarta', alamat: 'Jl. Gatot Subroto Kav. 21', kontak: 'Sdri. Tasya', telepon: '(021) 525-8888', email: 'careers@solusidigital.id', kerjaSama: 'Belum ada MoU' },
  { id: 'ins-05', nama: 'Startup Edukasi Pintar', bidang: 'Pendidikan', kota: 'Bandung', alamat: 'Jl. Dago No. 88', kontak: 'Sdr. Bima', telepon: '0812-0000-1234', email: 'hello@edupintar.id', kerjaSama: 'Belum ada MoU' },
  { id: 'ins-06', nama: 'PT Konstruksi Bangun Jaya', bidang: 'Konstruksi', kota: 'Bekasi', alamat: 'Jl. Industri Raya No. 5', kontak: 'Ir. Wahyu', telepon: '(021) 889-7777', email: 'hr@bangunjaya.co.id', kerjaSama: 'MoU aktif' },
  { id: 'ins-07', nama: 'PT Manufaktur Presisi Indonesia', bidang: 'Manufaktur', kota: 'Cikarang', alamat: 'Kawasan Industri Jababeka Blok C', kontak: 'Ibu Lina', telepon: '(021) 893-2222', email: 'recruit@mpi.co.id', kerjaSama: 'Belum ada MoU' },
]

const persyaratanKp: MasterRecord[] = [
  { id: 'pkp-1', nama: 'Telah menempuh minimal 90 SKS', prodiId: 'prodi-ti', jenis: 'Akademik', nilai: '≥ 90 SKS', wajib: true },
  { id: 'pkp-2', nama: 'IPK minimal 2.50', prodiId: 'prodi-ti', jenis: 'Akademik', nilai: 'IPK ≥ 2.50', wajib: true },
  { id: 'pkp-3', nama: 'Lulus mata kuliah Rekayasa Perangkat Lunak', prodiId: 'prodi-ti', jenis: 'Akademik', nilai: 'Min. C', wajib: true },
  { id: 'pkp-4', nama: 'KRS semester berjalan memuat mata kuliah Kerja Praktek', prodiId: 'prodi-ti', jenis: 'Akademik', nilai: '', wajib: true },
  { id: 'pkp-5', nama: 'Bukti lunas UKT semester berjalan', prodiId: 'prodi-ti', jenis: 'Dokumen', nilai: 'PDF', wajib: true },
  { id: 'pkp-6', nama: 'Proposal KP yang disetujui calon pembimbing', prodiId: 'prodi-ti', jenis: 'Dokumen', nilai: 'PDF', wajib: true },
  { id: 'pkp-7', nama: 'Surat balasan/penerimaan dari instansi', prodiId: 'prodi-ti', jenis: 'Dokumen', nilai: 'PDF', wajib: false },
  { id: 'pkp-8', nama: 'Telah menempuh minimal 90 SKS', prodiId: 'prodi-si', jenis: 'Akademik', nilai: '≥ 90 SKS', wajib: true },
]

const templateDokumen: MasterRecord[] = [
  { id: 'tpl-1', nama: 'Formulir Pengajuan Kerja Praktek', tahap: 'Pengajuan', format: 'DOCX', berkas: 'KP-01_formulir_pengajuan.docx', keterangan: '' },
  { id: 'tpl-2', nama: 'Template Proposal Kerja Praktek', tahap: 'Pengajuan', format: 'DOCX', berkas: 'KP-02_template_proposal.docx', keterangan: '' },
  { id: 'tpl-3', nama: 'Surat Pengantar ke Instansi', tahap: 'Pengajuan', format: 'DOCX', berkas: 'KP-03_surat_pengantar.docx', keterangan: 'Diisi otomatis oleh sistem saat pengajuan disetujui.' },
  { id: 'tpl-4', nama: 'Kartu/Logbook Bimbingan', tahap: 'Bimbingan', format: 'PDF', berkas: 'KP-04_logbook_bimbingan.pdf', keterangan: 'Minimal 8 kali bimbingan.' },
  { id: 'tpl-5', nama: 'Formulir Penilaian Pembimbing Lapangan', tahap: 'Bimbingan', format: 'PDF', berkas: 'KP-05_penilaian_lapangan.pdf', keterangan: '' },
  { id: 'tpl-6', nama: 'Formulir Pendaftaran Seminar KP', tahap: 'Seminar', format: 'DOCX', berkas: 'KP-06_daftar_seminar.docx', keterangan: '' },
  { id: 'tpl-7', nama: 'Berita Acara Seminar KP', tahap: 'Seminar', format: 'DOCX', berkas: 'KP-07_berita_acara.docx', keterangan: '' },
  { id: 'tpl-8', nama: 'Template Laporan Akhir KP', tahap: 'Dokumen Final', format: 'DOCX', berkas: 'KP-08_template_laporan.docx', keterangan: '' },
  { id: 'tpl-9', nama: 'Lembar Pengesahan Laporan KP', tahap: 'Dokumen Final', format: 'DOCX', berkas: 'KP-09_lembar_pengesahan.docx', keterangan: '' },
]

// ===================== TUGAS AKHIR =====================
const pengaturanTa: MasterRecord[] = [
  { id: 'pengaturan-ta', minPembimbing: 2, minPenguji: 2, minBimbinganProposal: 3, minBimbinganHasil: 3, minBimbinganAkhir: 3, nilaiLulus: 55 },
]

// ===================== LAYANAN AKADEMIK =====================
const jenisSurat: MasterRecord[] = [
  { id: 'js-ska', kode: 'SKA', nama: 'Surat Keterangan Aktif Kuliah', untuk: 'Mahasiswa aktif', penandatangan: 'Kepala Biro Akademik', perluTujuan: false, labelKeperluan: 'Keperluan', contohKeperluan: 'mis. tunjangan anak pada instansi orang tua', pembuka: 'Yang bertanda tangan di bawah ini menerangkan dengan sebenarnya bahwa:', isi: 'adalah mahasiswa aktif {kampus} pada semester {semester}, {periode}.\n\nSurat keterangan ini dibuat untuk keperluan: {keperluan}.', keterangan: 'Bukti terdaftar sebagai mahasiswa aktif semester ini.', aktif: true },
  { id: 'js-spp', kode: 'SPP', nama: 'Surat Pengantar Penelitian', untuk: 'Mahasiswa aktif', penandatangan: 'Dekan', perluTujuan: true, labelKeperluan: 'Topik penelitian', contohKeperluan: 'mis. Evaluasi kebergunaan aplikasi layanan publik', pembuka: 'Dengan hormat,\nBersama surat ini kami sampaikan bahwa mahasiswa berikut:', isi: 'bermaksud melakukan penelitian di instansi yang Bapak/Ibu pimpin dengan topik: {keperluan}.\n\nKami mohon Bapak/Ibu berkenan memberikan izin dan data yang diperlukan. Atas perhatian dan kerja samanya kami ucapkan terima kasih.', keterangan: 'Izin penelitian atau pengambilan data ke instansi.', aktif: true },
  { id: 'js-srb', kode: 'SRB', nama: 'Surat Rekomendasi Beasiswa', untuk: 'Mahasiswa aktif', penandatangan: 'Dekan', perluTujuan: false, labelKeperluan: 'Nama beasiswa', contohKeperluan: 'mis. Beasiswa Prestasi Daerah 2027', pembuka: 'Yang bertanda tangan di bawah ini menerangkan bahwa:', isi: 'adalah mahasiswa aktif semester {semester} dengan IPK {ipk} dan {sks} SKS lulus.\n\nKami merekomendasikan yang bersangkutan untuk: {keperluan}.', keterangan: 'Mencantumkan IPK dan jumlah SKS terakhir.', aktif: true },
  { id: 'js-skl', kode: 'SKL', nama: 'Surat Keterangan Lulus', untuk: 'Lulusan', penandatangan: 'Dekan', perluTujuan: false, labelKeperluan: 'Keperluan', contohKeperluan: 'mis. melamar pekerjaan', pembuka: 'Yang bertanda tangan di bawah ini menerangkan dengan sebenarnya bahwa:', isi: 'telah dinyatakan lulus dari program studi {prodi} pada tanggal {tanggalLulus} dengan IPK {ipk} dan predikat {predikat}.\n\nSurat keterangan ini berlaku sampai ijazah diterbitkan dan dibuat untuk keperluan: {keperluan}.', keterangan: 'Pengganti sementara sebelum ijazah terbit.', aktif: true },
]

const pengaturanLayanan: MasterRecord[] = [
  { id: 'pengaturan-layanan', minSemesterCuti: 2, maksCuti: 4 },
]

const persyaratanYudisium: MasterRecord[] = [
  { id: 'py-1', nama: 'Surat bebas pustaka', wajib: true, keterangan: 'Diterbitkan perpustakaan setelah semua pinjaman dikembalikan.', aktif: true },
  { id: 'py-2', nama: 'Bukti bebas tunggakan keuangan', wajib: true, keterangan: 'Diterbitkan bagian keuangan.', aktif: true },
  { id: 'py-3', nama: 'Sertifikat kemampuan bahasa Inggris', wajib: true, keterangan: 'Maksimal diterbitkan 2 tahun terakhir.', aktif: true },
  { id: 'py-4', nama: 'Ijazah terakhir', wajib: true, keterangan: 'Dipakai untuk mencocokkan nama dan tanggal lahir di ijazah.', aktif: true },
  { id: 'py-5', nama: 'Sertifikat prestasi atau organisasi', wajib: false, keterangan: 'Bahan Surat Keterangan Pendamping Ijazah (SKPI).', aktif: true },
]

export const masterSeed: Record<string, MasterRecord[]> = {
  'perguruan-tinggi': perguruanTinggi,
  'jenjang': jenjang,
  'fakultas': fakultas,
  'prodi': prodi,
  'pejabat': pejabat,
  'periode': periode,
  'kalender-akademik': kalenderAkademik,
  'kurikulum': kurikulum,
  'mata-kuliah': mataKuliah,
  'ekuivalensi': ekuivalensi,
  'peminatan': peminatan,
  'profil-lulusan': profilLulusan,
  'cpl': cpl,
  'bahan-kajian': bahanKajian,
  'dosen': dosen,
  'jabatan-fungsional': jabatanFungsional,
  'pangkat': pangkat,
  'mahasiswa': mahasiswa,
  'status-mahasiswa': statusMahasiswa,
  'jalur-masuk': jalurMasuk,
  'kelas-program': kelasProgram,
  'agama': agama,
  'gedung': gedung,
  'ruang': ruang,
  'sesi-kuliah': sesiKuliah,
  'skala-nilai': skalaNilai,
  'komponen-nilai': komponenNilai,
  'beban-sks': bebanSks,
  'predikat-kelulusan': predikatKelulusan,
  'instansi-kp': instansiKp,
  'persyaratan-kp': persyaratanKp,
  'template-dokumen': templateDokumen,
  'pengaturan-ta': pengaturanTa,
  'persyaratan-yudisium': persyaratanYudisium,
  'jenis-surat': jenisSurat,
  'pengaturan-layanan': pengaturanLayanan,
}
