/*
 * Penyimpanan data demo di localStorage, supaya perubahan saat presentasi
 * (tambah/ubah/hapus) tidak hilang ketika halaman di-refresh.
 * "Reset data demo" mengembalikan semuanya ke data awal di src/mocks.
 *
 * Naikkan DEMO_VERSION setiap kali data awal (seed) diubah, supaya browser
 * yang masih menyimpan data versi lama otomatis memakai data terbaru.
 */
const PREFIX = 'kampus.demo.'
const DEMO_VERSION = '2'

interface Saved<T> {
  version: string
  data: T
}

export function loadDemo<T>(key: string, seed: () => T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key)
    if (raw) {
      const saved = JSON.parse(raw) as Saved<T>
      if (saved.version === DEMO_VERSION)
        return saved.data
    }
  }
  catch {
    // data rusak -> pakai seed
  }
  return seed()
}

export function saveDemo<T>(key: string, data: T) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify({ version: DEMO_VERSION, data } satisfies Saved<T>))
  }
  catch {
    // kuota penuh / mode privat: abaikan, data tetap ada di memori
  }
}

/** Ada perubahan data demo yang tersimpan? */
export function hasDemoChanges() {
  return Object.keys(localStorage).some(k => k.startsWith(PREFIX))
}

export function resetDemo() {
  Object.keys(localStorage)
    .filter(k => k.startsWith(PREFIX))
    .forEach(k => localStorage.removeItem(k))
}
