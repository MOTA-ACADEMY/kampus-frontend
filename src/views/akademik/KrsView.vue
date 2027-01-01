<script setup lang="ts">
import type { PenawaranMk } from '@/types/perkuliahan'
import {
  CalendarDays,
  CircleAlert,
  CircleCheck,
  FlaskConical,
  Loader2,
  Lock,
  Printer,
  RefreshCw,
  Search,
  Send,
  TriangleAlert,
  Undo2,
  X,
} from '@lucide/vue'
import { computed, onMounted, ref } from 'vue'
import { toast } from 'vue-sonner'
import MeterBar from '@/components/akademik/charts/MeterBar.vue'
import KrsRiwayat from '@/components/akademik/krs/KrsRiwayat.vue'
import KrsStatusBadge from '@/components/akademik/krs/KrsStatusBadge.vue'
import PageHeader from '@/components/akademik/PageHeader.vue'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { USE_MOCK } from '@/config/site'
import { formatRentang, formatAngka } from '@/lib/format'
import { formatSlot } from '@/lib/jadwal'
import { totalSks } from '@/lib/krs-rules'
import { useKrsStore } from '@/stores/krs'

const store = useKrsStore()
onMounted(() => store.load())

const r = computed(() => store.detail?.ringkasan)
const jendela = computed(() => store.detail?.jendela)
const sks = computed(() => totalSks(store.kelasDipilih))
const errors = computed(() => store.issues.filter(i => i.level === 'error'))
const warnings = computed(() => store.issues.filter(i => i.level === 'warning'))
const kelasBermasalah = computed(() => new Set(errors.value.map(i => i.kelasId).filter(Boolean)))

// ----- daftar penawaran -----
const cari = ref('')
const tampil = ref<'paket' | 'semua'>('paket')
const terfilter = computed(() => {
  const q = cari.value.toLowerCase().trim()
  const sem = r.value?.semesterKe ?? 0
  return store.penawaran.filter((p) => {
    if (q && !`${p.kode} ${p.nama}`.toLowerCase().includes(q))
      return false
    if (tampil.value === 'paket' && !q) {
      // Disarankan: MK semester paket, pilihan, KP/KKN/TA, dan nilai D/E yang perlu diulang. Yang terkunci disembunyikan.
      if (store.pilihan.some(id => p.kelas.some(k => k.id === id)))
        return true
      if (p.terkunci)
        return false
      const ulang = !!p.nilaiSebelumnya && ['D', 'E'].includes(p.nilaiSebelumnya)
      return p.semester === sem || p.sifat === 'Pilihan' || p.jenis === 'Lapangan' || p.jenis === 'Tugas Akhir' || ulang
    }
    return true
  })
})
const grup = computed(() => {
  const map = new Map<number, PenawaranMk[]>()
  for (const p of terfilter.value)
    map.set(p.semester, [...(map.get(p.semester) ?? []), p])
  return [...map.entries()].sort((a, b) => a[0] - b[0])
})
const dipilihUntuk = (p: PenawaranMk) => p.kelas.find(k => store.pilihan.includes(k.id))?.id ?? null

function toggle(p: PenawaranMk, kelasId: string) {
  store.pilihKelas(p.mataKuliahId, dipilihUntuk(p) === kelasId ? null : kelasId)
}

// ----- aksi -----
async function simpanDraf() {
  try {
    await store.simpan(false)
    toast.success('Draf KRS tersimpan.')
  }
  catch (e) {
    toast.error(e instanceof Error ? e.message : 'Gagal menyimpan.')
  }
}
const confirmOpen = ref(false)
async function ajukan() {
  try {
    await store.simpan(true)
    confirmOpen.value = false
    toast.success('KRS diajukan ke dosen wali.')
  }
  catch (e) {
    confirmOpen.value = false
    toast.error(e instanceof Error ? e.message : 'Gagal mengajukan KRS.')
  }
}
async function batalkan() {
  try {
    await store.batalkan()
    toast.success('Pengajuan dibatalkan. KRS bisa diubah kembali.')
  }
  catch (e) {
    toast.error(e instanceof Error ? e.message : 'Gagal membatalkan.')
  }
}
const cetak = () => window.print()
</script>

<template>
  <div class="mx-auto max-w-7xl space-y-5 p-4 sm:p-6">
    <div v-if="store.loading && !store.detail" class="space-y-4">
      <Skeleton class="h-8 w-72" />
      <div class="grid gap-3 sm:grid-cols-4">
        <Skeleton v-for="i in 4" :key="i" class="h-24 rounded-xl" />
      </div>
      <Skeleton class="h-96 rounded-xl" />
    </div>

    <Alert v-else-if="store.error" variant="destructive" class="max-w-lg">
      <AlertTitle>Gagal memuat KRS</AlertTitle>
      <AlertDescription>
        {{ store.error }}
        <Button variant="outline" size="sm" class="mt-2" @click="store.load()">
          <RefreshCw /> Coba lagi
        </Button>
      </AlertDescription>
    </Alert>

    <template v-else-if="store.detail && r">
      <!-- Kop untuk cetak -->
      <div class="hidden print:block">
        <p class="text-lg font-semibold">
          Kartu Rencana Studi · {{ store.detail.periode.nama }}
        </p>
        <p class="text-sm">
          {{ r.nim }} · {{ r.nama }} · {{ r.prodi }} · Semester {{ r.semesterKe }} · Dosen wali: {{ r.dosenWali }}
        </p>
      </div>

      <PageHeader title="Kartu Rencana Studi" :description="`${store.detail.periode.nama} · Semester ${r.semesterKe} · ${r.prodi}`" class="print:hidden">
        <template #actions>
          <template v-if="store.status === 'disetujui'">
            <Button variant="outline" as-child>
              <RouterLink :to="{ name: 'akademik-jadwal' }">
                <CalendarDays /> Lihat jadwal
              </RouterLink>
            </Button>
            <Button variant="outline" @click="cetak">
              <Printer /> Cetak KRS
            </Button>
          </template>
        </template>
      </PageHeader>

      <!-- Ringkasan -->
      <div class="grid grid-cols-2 gap-3 lg:grid-cols-4 print:hidden">
        <div class="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
          <p class="text-sm text-muted-foreground">
            Status KRS
          </p>
          <div class="mt-2">
            <KrsStatusBadge :status="store.status" />
          </div>
          <p class="mt-2 text-xs text-muted-foreground">
            Dosen wali: {{ r.dosenWali }}
          </p>
        </div>
        <div class="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
          <p class="text-sm text-muted-foreground">
            SKS dipilih
          </p>
          <p class="mt-1 text-2xl font-semibold tracking-tight" :class="sks > r.maksSks && 'text-destructive'">
            {{ sks }} <span class="text-sm font-normal text-muted-foreground">/ maks {{ r.maksSks }}</span>
          </p>
          <MeterBar class="mt-2" :value="sks" :max="r.maksSks" label="SKS dipilih terhadap batas maksimal" />
        </div>
        <div class="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
          <p class="text-sm text-muted-foreground">
            IPS lalu · IPK
          </p>
          <p class="mt-1 text-2xl font-semibold tracking-tight">
            {{ r.ipsLalu !== null ? formatAngka(r.ipsLalu, 2) : '—' }} <span class="text-sm font-normal text-muted-foreground">· {{ formatAngka(r.ipk, 2) }}</span>
          </p>
          <p class="mt-1 text-xs text-muted-foreground">
            Batas SKS mengikuti IPS semester lalu
          </p>
        </div>
        <div class="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
          <p class="text-sm text-muted-foreground">
            Masa pengisian
          </p>
          <p class="mt-1 text-sm font-medium">
            {{ jendela?.mulai ? formatRentang(jendela.mulai, jendela.selesai) : '—' }}
          </p>
          <p class="mt-1 inline-flex items-center gap-1 text-xs" :class="jendela?.buka ? 'text-emerald-700 dark:text-emerald-400' : 'text-muted-foreground'">
            <CircleCheck v-if="jendela?.buka" class="size-3.5" />
            <Lock v-else class="size-3.5" />
            {{ jendela?.buka ? (jendela.demoDibuka ? 'Dibuka (mode demo)' : 'Sedang dibuka') : 'Ditutup' }}
          </p>
        </div>
      </div>

      <!-- Mode demo: buka masa KRS -->
      <div
        v-if="USE_MOCK && (!jendela?.buka || jendela.demoDibuka)"
        class="flex flex-wrap items-center gap-3 rounded-lg border border-dashed border-amber-500/50 bg-amber-500/5 px-4 py-3 text-sm print:hidden"
      >
        <FlaskConical class="size-4 shrink-0 text-amber-600" />
        <p class="min-w-0 flex-1 text-muted-foreground">
          <span class="font-medium text-foreground">Mode demo.</span>
          Masa pengisian KRS di kalender akademik sudah lewat. Aktifkan untuk mencoba alur pengisian KRS saat presentasi.
        </p>
        <label class="flex items-center gap-2 font-medium">
          <Switch :model-value="!!jendela?.demoDibuka" @update:model-value="v => store.setDemoBuka(!!v)" />
          Buka masa KRS
        </label>
      </div>

      <!-- Pesan status -->
      <Alert v-if="store.detail.blokir" class="border-amber-500/30 bg-amber-500/5 print:hidden">
        <TriangleAlert class="text-amber-600" />
        <AlertTitle>KRS tidak bisa diisi</AlertTitle>
        <AlertDescription>{{ store.detail.blokir }}</AlertDescription>
      </Alert>
      <Alert v-else-if="store.status === 'ditolak' && store.detail.krs?.catatanWali" variant="destructive" class="border-destructive/30 bg-destructive/5 print:hidden">
        <CircleAlert />
        <AlertTitle>KRS dikembalikan oleh dosen wali</AlertTitle>
        <AlertDescription>“{{ store.detail.krs.catatanWali }}” Perbaiki pilihan Anda lalu ajukan kembali.</AlertDescription>
      </Alert>
      <Alert v-else-if="store.status === 'diajukan'" class="border-amber-500/30 bg-amber-500/5 print:hidden">
        <TriangleAlert class="text-amber-600" />
        <AlertTitle>Menunggu persetujuan dosen wali</AlertTitle>
        <AlertDescription>
          KRS sedang ditinjau oleh {{ r.dosenWali }}. Anda masih bisa membatalkan pengajuan untuk mengubahnya.
          <Button variant="outline" size="sm" class="mt-2" :disabled="store.saving" @click="batalkan">
            <Undo2 /> Batalkan pengajuan
          </Button>
        </AlertDescription>
      </Alert>

      <!-- ======== MODE ISI KRS ======== -->
      <div v-if="store.bisaDiubah" class="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
        <!-- Penawaran -->
        <Card class="gap-0 py-0">
          <div class="flex flex-wrap items-center gap-2 border-b p-3">
            <div class="relative min-w-48 flex-1">
              <Search class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <input
                v-model="cari"
                type="search"
                placeholder="Cari kode atau nama mata kuliah…"
                class="h-9 w-full rounded-lg border border-input bg-transparent pr-3 pl-8 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              >
            </div>
            <Tabs v-model="tampil">
              <TabsList>
                <TabsTrigger value="paket">
                  Disarankan
                </TabsTrigger>
                <TabsTrigger value="semua">
                  Semua ({{ store.penawaran.length }})
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          <div class="divide-y">
            <section v-for="[sem, list] in grup" :key="sem">
              <p class="bg-muted/40 px-4 py-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                Semester {{ sem }}
              </p>
              <ul class="divide-y">
                <li v-for="p in list" :key="p.mataKuliahId" class="px-4 py-3" :class="p.terkunci && 'bg-muted/20'">
                  <div class="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
                    <div class="min-w-0">
                      <p class="font-medium" :class="p.terkunci && 'text-muted-foreground'">
                        {{ p.nama }}
                      </p>
                      <p class="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                        {{ p.kode }} · {{ p.sks }} SKS
                        <Badge v-if="p.sifat === 'Pilihan'" variant="outline" class="h-4 px-1.5 text-[10px]">
                          Pilihan
                        </Badge>
                        <Badge v-if="p.nilaiSebelumnya && !p.terkunci" variant="secondary" class="h-4 bg-amber-500/10 px-1.5 text-[10px] text-amber-700">
                          Perbaikan nilai {{ p.nilaiSebelumnya }}
                        </Badge>
                        <template v-if="p.prasyarat.length">
                          · Prasyarat: {{ p.prasyarat.map(x => x.kode).join(', ') }}
                        </template>
                      </p>
                    </div>
                  </div>
                  <p v-if="p.terkunci" class="mt-1.5 inline-flex items-center gap-1 text-xs text-muted-foreground">
                    <Lock class="size-3" /> {{ p.terkunci }}
                  </p>
                  <div v-else class="mt-2 flex flex-wrap gap-2">
                    <button
                      v-for="k in p.kelas"
                      :key="k.id"
                      type="button"
                      :disabled="k.terisi >= k.kuota && dipilihUntuk(p) !== k.id"
                      class="rounded-lg border px-3 py-1.5 text-left text-xs transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50"
                      :class="[
                        dipilihUntuk(p) === k.id
                          ? (kelasBermasalah.has(k.id) ? 'border-destructive bg-destructive/10 text-destructive' : 'border-primary bg-primary text-primary-foreground')
                          : 'bg-card hover:border-primary/50 hover:bg-primary/5',
                      ]"
                      :aria-pressed="dipilihUntuk(p) === k.id"
                      @click="toggle(p, k.id)"
                    >
                      <span class="font-semibold">Kelas {{ k.nama }}</span>
                      <span class="opacity-80"> · {{ k.hari ? formatSlot(k) : 'Tanpa tatap muka' }}<template v-if="k.ruang"> · {{ k.ruang }}</template></span>
                      <span class="block opacity-80">{{ k.dosen[0] ?? '—' }} · {{ k.terisi }}/{{ k.kuota }} kursi</span>
                    </button>
                  </div>
                </li>
              </ul>
            </section>
            <p v-if="!grup.length" class="px-4 py-12 text-center text-sm text-muted-foreground">
              Tidak ada mata kuliah yang cocok.
            </p>
          </div>
        </Card>

        <!-- Rencana studi -->
        <Card class="lg:sticky lg:top-20">
          <CardHeader>
            <CardTitle class="flex items-center justify-between">
              Rencana studi
              <span class="text-sm font-normal text-muted-foreground">{{ store.kelasDipilih.length }} MK · {{ sks }} SKS</span>
            </CardTitle>
          </CardHeader>
          <CardContent class="space-y-4">
            <ul v-if="store.kelasDipilih.length" class="space-y-2">
              <li
                v-for="k in store.kelasDipilih"
                :key="k.id"
                class="flex items-start gap-2 rounded-lg border p-2.5"
                :class="kelasBermasalah.has(k.id) && 'border-destructive/50 bg-destructive/5'"
              >
                <div class="min-w-0 flex-1">
                  <p class="truncate text-sm font-medium">
                    {{ k.namaMk }}
                  </p>
                  <p class="text-xs text-muted-foreground">
                    {{ k.kodeMk }} · Kelas {{ k.nama }} · {{ k.sks }} SKS
                  </p>
                  <p class="text-xs text-muted-foreground">
                    {{ k.hari ? formatSlot(k) : 'Tanpa tatap muka' }}
                  </p>
                </div>
                <Button variant="ghost" size="icon-xs" :aria-label="`Hapus ${k.namaMk}`" @click="store.pilihKelas(k.mataKuliahId, null)">
                  <X />
                </Button>
              </li>
            </ul>
            <p v-else class="rounded-lg border border-dashed px-3 py-6 text-center text-sm text-muted-foreground">
              Belum ada mata kuliah dipilih. Pilih kelas dari daftar di samping.
            </p>

            <div>
              <div class="mb-1.5 flex justify-between text-xs text-muted-foreground">
                <span>Total SKS</span>
                <span :class="sks > r.maksSks && 'font-semibold text-destructive'">{{ sks }} / {{ r.maksSks }}</span>
              </div>
              <MeterBar :value="sks" :max="r.maksSks" label="Total SKS" />
            </div>

            <ul v-if="errors.length || warnings.length || store.serverIssues.length" class="space-y-1.5">
              <li v-for="(i, idx) in [...errors, ...store.serverIssues.filter(s => !errors.some(e => e.pesan === s.pesan))]" :key="`e${idx}`" class="flex gap-1.5 text-xs text-destructive">
                <CircleAlert class="mt-px size-3.5 shrink-0" /> {{ i.pesan }}
              </li>
              <li v-for="(i, idx) in warnings" :key="`w${idx}`" class="flex gap-1.5 text-xs text-amber-700 dark:text-amber-400">
                <TriangleAlert class="mt-px size-3.5 shrink-0" /> {{ i.pesan }}
              </li>
            </ul>

            <div class="grid gap-2">
              <Button :disabled="store.saving || !store.kelasDipilih.length || errors.length > 0" @click="confirmOpen = true">
                <Send /> Ajukan ke dosen wali
              </Button>
              <Button variant="outline" :disabled="store.saving || !store.berubah" @click="simpanDraf">
                <Loader2 v-if="store.saving" class="animate-spin" />
                Simpan draf
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <!-- ======== MODE LIHAT ======== -->
      <div v-else class="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Card class="gap-0 py-0">
          <div v-if="!store.detail.kelasDipilih.length" class="px-6 py-14 text-center">
            <p class="font-medium">
              Anda belum mengisi KRS untuk {{ store.detail.periode.nama }}
            </p>
            <p class="mt-1 text-sm text-muted-foreground">
              {{ store.detail.blokir ? 'KRS tersedia lagi setelah status Anda kembali aktif.' : 'Masa pengisian KRS sudah ditutup. Hubungi dosen wali atau bagian akademik program studi.' }}
            </p>
          </div>
          <div v-else class="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow class="bg-muted/40 hover:bg-muted/40">
                  <TableHead class="pl-4">
                    Kode
                  </TableHead>
                  <TableHead>Mata kuliah</TableHead>
                  <TableHead>Kelas</TableHead>
                  <TableHead class="text-right">
                    SKS
                  </TableHead>
                  <TableHead>Jadwal</TableHead>
                  <TableHead class="pr-4">
                    Dosen
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow v-for="k in store.detail.kelasDipilih" :key="k.id">
                  <TableCell class="pl-4 font-medium">
                    {{ k.kodeMk }}
                  </TableCell>
                  <TableCell>{{ k.namaMk }}</TableCell>
                  <TableCell>{{ k.nama }}</TableCell>
                  <TableCell class="text-right tabular-nums">
                    {{ k.sks }}
                  </TableCell>
                  <TableCell class="whitespace-nowrap text-muted-foreground">
                    {{ k.hari ? `${formatSlot(k)} · ${k.ruang}` : 'Tanpa tatap muka' }}
                  </TableCell>
                  <TableCell class="pr-4 text-muted-foreground">
                    {{ k.dosen.join(', ') }}
                  </TableCell>
                </TableRow>
              </TableBody>
              <TableFooter>
                <TableRow>
                  <TableCell class="pl-4" colspan="3">
                    Total
                  </TableCell>
                  <TableCell class="text-right tabular-nums">
                    {{ totalSks(store.detail.kelasDipilih) }}
                  </TableCell>
                  <TableCell colspan="2" />
                </TableRow>
              </TableFooter>
            </Table>
          </div>
        </Card>
        <Card v-if="store.detail.krs?.riwayat.length" class="print:hidden">
          <CardHeader>
            <CardTitle>Riwayat KRS</CardTitle>
          </CardHeader>
          <CardContent>
            <KrsRiwayat :riwayat="store.detail.krs.riwayat" />
          </CardContent>
        </Card>
      </div>
    </template>

    <AlertDialog v-model:open="confirmOpen">
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Ajukan KRS ke dosen wali?</AlertDialogTitle>
          <AlertDialogDescription>
            {{ store.kelasDipilih.length }} mata kuliah · {{ sks }} SKS akan dikirim ke {{ r?.dosenWali }} untuk disetujui.
            Selama menunggu, KRS tidak bisa diubah kecuali pengajuan dibatalkan.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel :disabled="store.saving">
            Periksa lagi
          </AlertDialogCancel>
          <Button :disabled="store.saving" @click="ajukan">
            <Loader2 v-if="store.saving" class="animate-spin" />
            <Send v-else /> Ajukan
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>
</template>
