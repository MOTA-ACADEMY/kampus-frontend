<script setup lang="ts">
import type { Surat } from '@/types/layanan'
import { ArrowLeft, Printer } from '@lucide/vue'
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import SuratDokumen from '@/components/akademik/layanan/SuratDokumen.vue'
import PageState from '@/components/akademik/PageState.vue'
import { Button } from '@/components/ui/button'
import { fetchSurat } from '@/services/akademik/layanan.service'
import { useAuthStore } from '@/stores/auth'

const route = useRoute()
const auth = useAuthStore()
const surat = ref<Surat | null>(null)
const loading = ref(false)
const error = ref<string | null>(null)
const kembali = computed(() => ({ name: route.name === 'akademik-surat' ? 'akademik-layanan' : 'akademik-surat-admin' }))

async function muat() {
  loading.value = true
  error.value = null
  surat.value = null
  try {
    surat.value = await fetchSurat(auth.user!, String(route.params.id))
  }
  catch (e) {
    error.value = e instanceof Error ? e.message : 'Gagal memuat surat.'
  }
  finally {
    loading.value = false
  }
}
watch(() => route.params.id, id => id && muat(), { immediate: true })
const cetak = () => window.print()
</script>

<template>
  <div class="mx-auto max-w-3xl space-y-4 p-4 sm:p-6 print:max-w-none print:p-0">
    <div class="flex items-center justify-between gap-2 print:hidden">
      <Button variant="ghost" size="sm" class="-ml-2" as-child>
        <RouterLink :to="kembali">
          <ArrowLeft /> Kembali
        </RouterLink>
      </Button>
      <Button v-if="surat" @click="cetak">
        <Printer /> Cetak / simpan PDF
      </Button>
    </div>
    <PageState :loading="loading" :error="error" :ready="!!surat" error-title="Surat tidak bisa dibuka" @retry="muat">
      <SuratDokumen v-if="surat" :surat="surat" class="rounded-lg shadow-sm ring-1 ring-foreground/10 print:rounded-none print:shadow-none print:ring-0" />
    </PageState>
  </div>
</template>
