<script setup lang="ts">
import type { DaftarLulusan } from '@/types/yudisium'
import { ArrowLeft, Printer } from '@lucide/vue'
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import KopSurat from '@/components/akademik/layanan/KopSurat.vue'
import PageState from '@/components/akademik/PageState.vue'
import { Button } from '@/components/ui/button'
import { formatAngka, formatTanggal } from '@/lib/format'
import { fetchDaftarLulusan } from '@/services/akademik/yudisium.service'
import { useAuthStore } from '@/stores/auth'

const route = useRoute()
const auth = useAuthStore()
const data = ref<DaftarLulusan | null>(null)
const loading = ref(false)
const error = ref<string | null>(null)

async function muat() {
  loading.value = true
  error.value = null
  data.value = null
  try {
    data.value = await fetchDaftarLulusan(auth.user!, String(route.query.sk ?? ''))
  }
  catch (e) {
    error.value = e instanceof Error ? e.message : 'Gagal memuat daftar lulusan.'
  }
  finally {
    loading.value = false
  }
}
watch(() => route.query.sk, sk => sk && muat(), { immediate: true })
const cetak = () => window.print()
const panjang = (iso: string) => formatTanggal(iso, { day: 'numeric', month: 'long', year: 'numeric' })
</script>

<template>
  <div class="mx-auto max-w-4xl space-y-4 p-4 sm:p-6 print:max-w-none print:p-0">
    <div class="flex items-center justify-between gap-2 print:hidden">
      <Button variant="ghost" size="sm" class="-ml-2" as-child>
        <RouterLink :to="{ name: 'akademik-yudisium-admin' }">
          <ArrowLeft /> Kembali
        </RouterLink>
      </Button>
      <Button v-if="data" @click="cetak">
        <Printer /> Cetak / simpan PDF
      </Button>
    </div>
    <PageState :loading="loading" :error="error" :ready="!!data" error-title="Daftar lulusan tidak bisa dibuka" @retry="muat">
      <!-- Selalu hitam di atas putih, juga di mode gelap -->
      <article v-if="data" class="rounded-lg bg-white p-6 text-sm leading-relaxed text-black shadow-sm ring-1 ring-foreground/10 sm:p-10 print:rounded-none print:p-0 print:shadow-none print:ring-0">
        <KopSurat :kop="data.kop" />
        <div class="mt-6 text-center">
          <h2 class="text-base font-bold uppercase">
            Daftar Lulusan Yudisium
          </h2>
          <p>Lampiran Surat Keputusan {{ data.penandatangan.jabatan }}</p>
          <p>Nomor: {{ data.noSk }}</p>
          <p>Periode {{ data.periode }}</p>
        </div>
        <div class="mt-6 overflow-x-auto print:overflow-visible">
          <table class="w-full border-collapse text-left text-xs">
            <thead>
              <tr class="*:border *:border-black *:px-2 *:py-1.5">
                <th>No.</th>
                <th>NIM</th>
                <th>Nama</th>
                <th>Program studi</th>
                <th>SKS</th>
                <th>IPK</th>
                <th>Masa studi</th>
                <th>Predikat</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(l, i) in data.lulusan" :key="l.nim" class="break-inside-avoid *:border *:border-black *:px-2 *:py-1.5">
                <td>{{ i + 1 }}</td>
                <td>{{ l.nim }}</td>
                <td>{{ l.nama }}</td>
                <td>{{ l.prodi }}</td>
                <td>{{ l.sksLulus }}</td>
                <td>{{ formatAngka(l.ipk, 2) }}</td>
                <td class="whitespace-nowrap">
                  {{ l.masaStudi }} semester
                </td>
                <td>{{ l.predikat }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <footer class="mt-10 ml-auto w-64 break-inside-avoid">
          <p>{{ data.kop.kota }}, {{ panjang(data.tanggal) }}</p>
          <p>{{ data.penandatangan.jabatan }},</p>
          <p class="mt-20 font-semibold underline underline-offset-2">
            {{ data.penandatangan.nama }}
          </p>
          <p>{{ data.penandatangan.nomorInduk }}</p>
        </footer>
      </article>
    </PageState>
  </div>
</template>
