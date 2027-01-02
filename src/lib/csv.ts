/**
 * Unduh tabel sebagai CSV yang langsung rapi di Excel berbahasa Indonesia
 * (pemisah titik koma + BOM UTF-8).
 */
export function unduhCsv(namaFile: string, kolom: string[], baris: (string | number | undefined)[][]) {
  const sel = (v: string | number | undefined) => {
    let s = String(v ?? '')
    // Teks yang diawali tanda ini bisa dijalankan Excel sebagai rumus
    if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s))
      s = `'${s}`
    return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  const isi = [kolom, ...baris].map(b => b.map(sel).join(';')).join('\r\n')
  const url = URL.createObjectURL(new Blob([`\uFEFF${isi}`], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = namaFile
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
