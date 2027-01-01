import type { Ref } from 'vue'
import { ref } from 'vue'

/** Status memuat + pesan error untuk pengambilan data di store. */
export function useMuat() {
  const loading = ref(false)
  const error = ref<string | null>(null)
  async function muat(fn: () => Promise<void>) {
    loading.value = true
    error.value = null
    try {
      await fn()
    }
    catch (e) {
      error.value = e instanceof Error ? e.message : 'Gagal memuat data.'
    }
    finally {
      loading.value = false
    }
  }
  return { loading, error, muat }
}

/** Ganti satu item di daftar dengan versi terbarunya. */
export const ganti = <T extends { id: string }>(list: Ref<T[] | null>, item: T) => {
  list.value = (list.value ?? []).map(x => (x.id === item.id ? item : x))
}
