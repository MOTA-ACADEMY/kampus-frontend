/** Helper format tanggal & angka (Bahasa Indonesia). */

export const namaHari = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']

const dua = (n: number) => String(n).padStart(2, '0')

/** Tanggal lokal "YYYY-MM-DD" (jangan pakai toISOString: itu UTC, di Indonesia bisa meleset sehari). */
export function tanggalLokal(d = new Date()) {
  return `${d.getFullYear()}-${dua(d.getMonth() + 1)}-${dua(d.getDate())}`
}

/** Waktu lokal "YYYY-MM-DDTHH:mm:ss". */
export function waktuLokal(d = new Date()) {
  return `${tanggalLokal(d)}T${dua(d.getHours())}:${dua(d.getMinutes())}:${dua(d.getSeconds())}`
}

function parse(iso: string) {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y!, (m ?? 1) - 1, d ?? 1)
}

export function formatTanggal(iso: string, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' }) {
  if (!iso)
    return ''
  return parse(iso).toLocaleDateString('id-ID', opts)
}

/** "7 – 18 Des 2026", "21 Des 2026 – 1 Jan 2027", atau satu tanggal bila sama. */
export function formatRentang(mulai: string, selesai: string) {
  if (!mulai)
    return ''
  if (!selesai || mulai === selesai)
    return formatTanggal(mulai)
  const a = parse(mulai)
  const b = parse(selesai)
  if (a.getFullYear() !== b.getFullYear())
    return `${formatTanggal(mulai)} – ${formatTanggal(selesai)}`
  if (a.getMonth() !== b.getMonth())
    return `${formatTanggal(mulai, { day: 'numeric', month: 'short' })} – ${formatTanggal(selesai)}`
  return `${a.getDate()} – ${formatTanggal(selesai)}`
}

export function formatAngka(n: number, digits = 0) {
  return n.toLocaleString('id-ID', { minimumFractionDigits: digits, maximumFractionDigits: digits })
}

export function inisial(nama: string) {
  return nama
    .replace(/^((Prof|Dr|Ir|Hj|H)\.?\s+)+/i, '')
    .split(/[\s,]+/)
    .filter(w => /^[A-Z]/.test(w))
    .slice(0, 2)
    .map(w => w[0])
    .join('')
}
