import type { MaybeRefOrGetter } from 'vue'
import type { PortalApp } from '@/types/app'
import { computed, toValue } from 'vue'

function normalize(text: string) {
  return text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
}

/**
 * Filter daftar aplikasi berdasarkan kata kunci & kategori.
 * Semua kata pada kata kunci harus ditemukan (AND) di nama, nama lengkap,
 * deskripsi, kategori, atau kata kunci aplikasi.
 */
export function useAppSearch(
  apps: MaybeRefOrGetter<PortalApp[]>,
  query: MaybeRefOrGetter<string>,
  category: MaybeRefOrGetter<string | null>,
) {
  const categories = computed(() => {
    const counts = new Map<string, number>()
    for (const app of toValue(apps))
      counts.set(app.category, (counts.get(app.category) ?? 0) + 1)
    return [...counts.entries()].map(([name, count]) => ({ name, count }))
  })

  const results = computed(() => {
    const terms = normalize(toValue(query)).split(/\s+/).filter(Boolean)
    const cat = toValue(category)
    return toValue(apps).filter((app) => {
      if (cat && app.category !== cat)
        return false
      if (!terms.length)
        return true
      const haystack = normalize([app.name, app.fullName, app.description, app.category, ...app.keywords].join(' '))
      return terms.every(t => haystack.includes(t))
    })
  })

  return { results, categories }
}
