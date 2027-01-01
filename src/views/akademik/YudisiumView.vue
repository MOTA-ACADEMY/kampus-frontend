<script setup lang="ts">
import type { BerkasKp } from '@/types/kp'
import { CalendarDays, CircleAlert, FileSpreadsheet, FileText, FlaskConical, Info, Loader2, PartyPopper, Send } from '@lucide/vue'
import { computed, onMounted, ref, watch } from 'vue'
import { toast } from 'vue-sonner'
import BerkasInput from '@/components/akademik/kp/BerkasInput.vue'
import KpRiwayat from '@/components/akademik/kp/KpRiwayat.vue'
import SyaratList from '@/components/akademik/layanan/SyaratList.vue'
import PageHeader from '@/components/akademik/PageHeader.vue'
import PageState from '@/components/akademik/PageState.vue'
import BiodataIjazah from '@/components/akademik/yudisium/BiodataIjazah.vue'
import HasilStudiCard from '@/components/akademik/yudisium/HasilStudiCard.vue'
import YudisiumBadge from '@/components/akademik/yudisium/YudisiumBadge.vue'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { USE_MOCK } from '@/config/site'
import { formatRentang, formatTanggal } from '@/lib/format'
import { useYudisiumStore } from '@/stores/yudisium'

const store = useYudisiumStore()
onMounted(() => store.load())
const d = computed(() => store.data)
const peserta = computed(() => d.value?.peserta ?? null)
const lulus = computed(() => peserta.value?.kelulusan)
const syaratLengkap = computed(() => !!d.value?.syarat.every(s => s.terpenuhi))
const bolehIsi = computed(() => peserta.value?.tahap === 'dikembalikan' || (!peserta.value && !!d.value?.jendela.buka && syaratLengkap.value))

const berkas = ref<Record<string, BerkasKp | undefined>>({})
const dataBenar = ref(false)
watch(peserta, (p) => {
  berkas.value = { ...p?.berkas }
  dataBenar.value = false
}, { immediate: true })

const error = ref<string | null>(null)
const busy = ref(false)
async function kirim() {
  busy.value = true
  error.value = null
  try {
    const terisi = Object.entries(berkas.value).filter((e): e is [string, BerkasKp] => !!e[1])
    await store.daftar({ berkas: Object.fromEntries(terisi), dataBenar: dataBenar.value })
    toast.success('Pendaftaran yudisium terkirim.')
  }
  catch (e) {
    error.value = e instanceof Error ? e.message : 'Gagal mengirim pendaftaran.'
  }
  finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="mx-auto max-w-6xl space-y-5 p-4 sm:p-6">
    <PageHeader title="Yudisium" description="Cek syarat lulus, daftar yudisium, dan lihat hasil kelulusan Anda." />

    <PageState :loading="store.loading && !d" :error="store.error" :ready="!!d" error-title="Gagal memuat yudisium" @retry="store.load()">
      <div v-if="d" class="space-y-5">
        <div
          v-if="USE_MOCK && !peserta && (!d.jendela.buka || d.jendela.demoDibuka)"
          class="flex flex-wrap items-center gap-3 rounded-lg border border-dashed border-amber-500/50 bg-amber-500/5 px-4 py-3 text-sm"
        >
          <FlaskConical class="size-4 shrink-0 text-amber-600" />
          <p class="min-w-0 flex-1 basis-60 text-muted-foreground">
            <span class="font-medium text-foreground">Mode demo.</span> Pendaftaran yudisium sedang tidak dibuka di kalender akademik. Aktifkan untuk mencobanya saat presentasi.
          </p>
          <label class="flex items-center gap-2 font-medium">
            <Switch :model-value="d.jendela.demoDibuka" @update:model-value="v => store.setDemoBuka(!!v)" />
            Buka pendaftaran
          </label>
        </div>

        <!-- ======== SUDAH LULUS ======== -->
        <section v-if="lulus" class="flex flex-wrap items-center gap-4 rounded-xl border border-violet-500/30 bg-violet-500/5 p-5">
          <PartyPopper class="size-8 shrink-0 text-violet-600" />
          <div class="min-w-0 flex-1 basis-60">
            <h2 class="text-lg font-semibold">
              Selamat, Anda dinyatakan lulus
            </h2>
            <p class="text-sm text-muted-foreground">
              Yudisium {{ formatTanggal(lulus.tanggal, { day: 'numeric', month: 'long', year: 'numeric' }) }} · SK {{ lulus.noSk }}
            </p>
          </div>
          <div class="flex flex-wrap gap-2">
            <Button variant="outline" as-child>
              <RouterLink :to="{ name: 'akademik-khs' }">
                <FileSpreadsheet /> Transkrip
              </RouterLink>
            </Button>
            <Button as-child>
              <RouterLink :to="{ name: 'akademik-layanan' }">
                <FileText /> Minta surat keterangan lulus
              </RouterLink>
            </Button>
          </div>
        </section>

        <!-- ======== BELUM LULUS ======== -->
        <template v-else>
          <div class="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-xl bg-card px-4 py-3 text-sm ring-1 ring-foreground/10">
            <span class="flex items-center gap-2"><CalendarDays class="size-4 text-muted-foreground" />
              Pendaftaran <span class="font-medium">{{ d.jendela.mulai ? formatRentang(d.jendela.mulai, d.jendela.selesai) : 'belum dijadwalkan' }}</span>
            </span>
            <span v-if="d.jendela.tanggalYudisium">Yudisium <span class="font-medium">{{ formatTanggal(d.jendela.tanggalYudisium) }}</span></span>
            <YudisiumBadge v-if="peserta" :tahap="peserta.tahap" class="sm:ml-auto" />
          </div>
          <Alert v-if="peserta?.tahap === 'dikembalikan'" variant="destructive" class="border-destructive/30 bg-destructive/5">
            <CircleAlert />
            <AlertTitle>Pendaftaran perlu diperbaiki</AlertTitle>
            <AlertDescription>{{ peserta.catatan }}</AlertDescription>
          </Alert>
          <Alert v-else-if="peserta">
            <Info />
            <AlertTitle>{{ peserta.tahap === 'diajukan' ? 'Berkas Anda sedang diperiksa' : 'Berkas Anda lengkap' }}</AlertTitle>
            <AlertDescription>{{ peserta.tahap === 'diajukan' ? 'Bila ada yang perlu diperbaiki, catatannya muncul di halaman ini.' : 'Kelulusan Anda menunggu penetapan fakultas dalam yudisium.' }}</AlertDescription>
          </Alert>
        </template>

        <div class="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div class="space-y-5">
            <section v-if="lulus" class="space-y-4 rounded-xl bg-card p-4 ring-1 ring-foreground/10">
              <h2 class="font-medium">
                Ijazah
              </h2>
              <BiodataIjazah :m="d.mahasiswa" />
              <dl class="grid gap-x-6 gap-y-3 border-t pt-4 text-sm sm:grid-cols-2">
                <div>
                  <dt class="text-xs text-muted-foreground">
                    Nomor ijazah
                  </dt>
                  <dd class="font-medium">
                    {{ lulus.nomorIjazah ?? 'Sedang diproses' }}
                  </dd>
                </div>
                <div>
                  <dt class="text-xs text-muted-foreground">
                    Penyerahan
                  </dt>
                  <dd class="font-medium">
                    {{ lulus.diserahkan ? `Diterima ${formatTanggal(lulus.diserahkan)}` : 'Belum diserahkan' }}
                  </dd>
                </div>
              </dl>
            </section>

            <section v-if="!lulus">
              <h2 class="mb-2 font-medium">
                Syarat lulus
              </h2>
              <SyaratList :syarat="d.syarat" />
              <p v-if="!syaratLengkap && !peserta" class="mt-2 text-sm text-muted-foreground">
                Formulir pendaftaran muncul setelah semua syarat terpenuhi.
              </p>
            </section>

            <form v-if="bolehIsi" class="space-y-5 rounded-xl bg-card p-4 ring-1 ring-foreground/10" novalidate @submit.prevent="kirim">
              <h2 class="font-medium">
                {{ peserta ? 'Perbaiki pendaftaran' : 'Daftar yudisium' }}
              </h2>
              <Alert v-if="error" variant="destructive" class="border-destructive/30 bg-destructive/5">
                <CircleAlert />
                <AlertDescription>{{ error }}</AlertDescription>
              </Alert>
              <div class="space-y-3">
                <p class="text-sm font-medium">
                  Data yang tercetak di ijazah
                </p>
                <BiodataIjazah :m="d.mahasiswa" />
                <div class="flex items-start gap-2">
                  <Checkbox id="yd-benar" v-model="dataBenar" class="mt-0.5" />
                  <Label for="yd-benar" class="leading-snug font-normal">Data di atas sudah sesuai dengan ijazah terakhir saya.</Label>
                </div>
                <p class="text-xs text-muted-foreground">
                  Bila ada yang salah, hubungi admin program studi sebelum mendaftar.
                </p>
              </div>
              <div class="space-y-2">
                <p class="text-sm font-medium">
                  Dokumen
                </p>
                <div v-for="dok in d.dokumen" :key="dok.id">
                  <BerkasInput v-model="berkas[dok.id]" :label="dok.nama" :wajib="dok.wajib" @error="m => (error = m)" />
                  <p class="mt-1 text-xs text-muted-foreground">
                    {{ dok.keterangan }}
                  </p>
                </div>
              </div>
              <div class="flex justify-end">
                <Button type="submit" :disabled="busy">
                  <Loader2 v-if="busy" class="animate-spin" /><Send v-else /> Kirim pendaftaran
                </Button>
              </div>
            </form>
          </div>

          <aside class="space-y-5">
            <HasilStudiCard :hasil="d.hasil" :resmi="!!lulus" />
            <section v-if="peserta" class="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
              <h2 class="mb-3 text-sm font-medium">
                Riwayat
              </h2>
              <KpRiwayat :riwayat="peserta.riwayat" />
            </section>
          </aside>
        </div>
      </div>
    </PageState>
  </div>
</template>
