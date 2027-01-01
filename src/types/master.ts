import type { AdminLevel } from './auth'
import type { BadgeVariants } from '@/components/ui/badge'

/** Satu baris data master. Bentuk detailnya ditentukan oleh `MasterEntity.fields`. */
export interface MasterRecord {
  id: string
  [key: string]: unknown
}

export type MasterFieldType =
  | 'text'
  | 'email'
  | 'textarea'
  | 'number'
  | 'date'
  | 'time'
  | 'boolean'
  | 'select'
  /** Mengacu ke 1 data di entitas master lain */
  | 'relation'
  /** Mengacu ke banyak data di entitas master lain (mis. prasyarat MK) */
  | 'multirelation'

export interface MasterOption {
  value: string
  label: string
  /** Varian badge saat ditampilkan di tabel */
  badge?: BadgeVariants['variant']
}

export interface MasterField {
  key: string
  label: string
  type: MasterFieldType
  required?: boolean
  /** Nilai harus unik di entitas ini (mis. kode) */
  unique?: boolean
  placeholder?: string
  help?: string
  options?: MasterOption[]
  /** Kunci entitas tujuan untuk relation / multirelation */
  relation?: string
  /** Tampilkan sebagai kolom tabel */
  table?: boolean
  /** Tampilkan sebagai filter di toolbar (select / relation / boolean) */
  filter?: boolean
  /** Lebar di form: 1 = setengah, 2 = penuh */
  span?: 1 | 2
  min?: number
  max?: number
  step?: number
  /** Label untuk boolean: [saat true, saat false] */
  booleanLabels?: [string, string]
  /** Angka ditampilkan apa adanya tanpa pemisah ribuan (mis. tahun) */
  plain?: boolean
  /** Hanya bisa diisi saat membuat data; sesudahnya diubah lewat menu lain (jelaskan di `help`) */
  createOnly?: boolean
  /** Nilai bawaan saat membuat data baru */
  defaultValue?: unknown
}

export type MasterGroupKey =
  | 'institusi'
  | 'periode'
  | 'kurikulum'
  | 'sdm'
  | 'mahasiswa'
  | 'perkuliahan'
  | 'penilaian'
  | 'kerja-praktek'
  | 'tugas-akhir'
  | 'layanan'

export interface MasterGroup {
  key: MasterGroupKey
  label: string
  description: string
  icon: string
}

/**
 * Hak akses per tingkat admin. Tanpa `access`: semua admin boleh melihat,
 * hanya Admin Universitas yang boleh menambah/mengubah/menghapus.
 */
export interface MasterAccess {
  /**
   * Cara membatasi baris sesuai wilayah admin:
   * - 'prodiId'      : baris punya field prodiId (mahasiswa, MK, kurikulum, ...)
   * - 'prodi-row'    : baris itu sendiri adalah prodi
   * - 'fakultas-row' : baris itu sendiri adalah fakultas
   */
  rowScope?: 'prodiId' | 'prodi-row' | 'fakultas-row'
  /** Tingkat terendah yang boleh menambah & menghapus. Default 'universitas'. */
  create?: AdminLevel
  /** Tingkat terendah yang boleh mengubah. Default sama dengan `create`. */
  edit?: AdminLevel
}

export interface MasterEntity {
  /** Dipakai di URL: /app/akademik/master/:key */
  key: string
  group: MasterGroupKey
  label: string
  /** Nama tunggal untuk tombol & judul form, mis. "Fakultas" */
  singular: string
  description: string
  icon: string
  fields: MasterField[]
  /** Field yang dipakai sebagai label saat entitas ini dirujuk entitas lain */
  displayField: string
  /** Field tambahan yang ikut ditampilkan di label relasi, mis. kode */
  displayPrefix?: string
  searchFields: string[]
  defaultSort?: { key: string, dir: 'asc' | 'desc' }
  /** Entitas berisi satu data saja (mis. profil perguruan tinggi) */
  singleton?: boolean
  /** Label di halaman indeks untuk entitas singleton. Default "Profil". */
  singletonLabel?: string
  access?: MasterAccess
}

export interface MasterListQuery {
  search?: string
  filters?: Record<string, string | undefined>
  sort?: { key: string, dir: 'asc' | 'desc' }
  page?: number
  pageSize?: number
}

export interface MasterListResult {
  items: MasterRecord[]
  total: number
}
