<script setup lang="ts">
import type { KpTahap, KpView, PersyaratanStatus } from '@/types/kp'
import { CalendarCheck, CircleAlert, CircleCheck, CircleX, Loader2, Search, ShieldQuestion } from '@lucide/vue'
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { toast } from 'vue-sonner'
import KpRingkasan from '@/components/akademik/kp/KpRingkasan.vue'
import KpRiwayat from '@/components/akademik/kp/KpRiwayat.vue'
import KpStatusBadge from '@/components/akademik/kp/KpStatusBadge.vue'
import KpStepper from '@/components/akademik/kp/KpStepper.vue'
import LogbookList from '@/components/akademik/kp/LogbookList.vue'
import PageHeader from '@/components/akademik/PageHeader.vue'
import PageState from '@/components/akademik/PageState.vue'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { useKpAdminStore } from '@/stores/kp'
import { useMasterDataStore } from '@/stores/masterData'

const store = useKpAdminStore()
const master = useMasterDataStore()
onMounted(async () => {
  await Promise.all([store.load(), master.ensure('dosen'), master.ensure('ruang')])
})

type Filter = 'tindakan' | KpTahap | 'semua'
const filter = ref<Filter>('tindakan')
const cari = ref('')
const items = computed(() => store.items ?? [])
const hitung = (f: Filter) => items.value.filter(k => f === 'semua' || (f === 'tindakan' ? k.menunggu === 'admin' : k.tahap === f)).length
const daftar = computed(() => {
  const q = cari.value.toLowerCase().trim()
  return items.value
    .filter(k => filter.value === 'semua' || (filter.value === 'tindakan' ? k.menunggu === 'admin' : k.tahap === filter.value))
    .filter(k => !q || `${k.mahasiswa.nim} ${k.mahasiswa.nama} ${k.instansi.nama} ${k.pembimbing ?? ''}`.toLowerCase().includes(q))
})
const filterList: { key: Filter, label: string }[] = [
  { key: 'tindakan', label: 'Perlu tindakan' },
  { key: 'pengajuan', label: 'Pengajuan' },
  { key: 'bimbingan', label: 'Bimbingan' },
  { key: 'seminar', label: 'Seminar' },
  { key: 'dokumen-final', label: 'Dokumen final' },
  { key: 'selesai', label: 'Selesai' },
  { key: 'semua', label: 'Semua' },
]

// ----- detail -----
const open = ref(false)
const aktifId = ref<string | null>(null)
const aktif = computed(() => items.value.find(k => k.id === aktifId.value) ?? null)
const persyaratan = ref<PersyaratanStatus[]>([])
const error = ref<string | null>(null)
const busy = ref<string | null>(null)

const keputusan = reactive({ pembimbingId: '' as string, catatan: '' })
const jadwal = reactive({ tanggal: '', mulai: '09:00', selesai: '10:30', ruangId: '', pengujiIds: [] as string[] })
const nilai = reactive({ angka: '' as string | number, catatan: '' })
const catatanDokumen = ref('')

async function buka(k: KpView) {
  aktifId.value = k.id
  error.value = null
  keputusan.pembimbingId = k.pengajuan.usulanPembimbingId ?? ''
  keputusan.catatan = ''
  Object.assign(jadwal, k.seminar.jadwal ? { ...k.seminar.jadwal, pengujiIds: [...k.seminar.jadwal.pengujiIds] } : { tanggal: '', mulai: '09:00', selesai: '10:30', ruangId: '', pengujiIds: [] })
  nilai.angka = ''
  nilai.catatan = ''
  catatanDokumen.value = ''
  persyaratan.value = []
  open.value = true
  if (k.tahap === 'pengajuan')
    persyaratan.value = await store.persyaratan(k.id)
}

const dosenProdi = computed(() => (master.cache.dosen ?? []).filter(d => d.prodiId === aktif.value?.mahasiswa.prodiId && d.status === 'Aktif'))
const penguji = computed(() => dosenProdi.value.filter(d => d.id !== aktif.value?.pembimbingId))
const ruangSeminar = computed(() => (master.cache.ruang ?? []).filter(r => r.kondisi !== 'Perbaikan' && (r.jenis === 'Ruang Seminar' || r.jenis === 'Kelas')))
function togglePenguji(id: string, on: boolean | 'indeterminate') {
  jadwal.pengujiIds = on === true ? [...jadwal.pengujiIds, id] : jadwal.pengujiIds.filter(x => x !== id)
}

async function aksi(key: string, fn: () => Promise<unknown>, sukses: string) {
  busy.value = key
  error.value = null
  try {
    await fn()
    toast.success(sukses)
  }
  catch (e) {
    error.value = e instanceof Error ? e.message : 'Gagal menyimpan.'
  }
  finally {
    busy.value = null
  }
}
const setujuiPengajuan = (setuju: boolean) => aksi(setuju ? 'aju-ok' : 'aju-no', () => store.putuskanPengajuan(aktifId.value!, { setuju, pembimbingId: keputusan.pembimbingId || undefined, catatan: keputusan.catatan }), setuju ? 'Pengajuan disetujui dan pembimbing ditetapkan.' : 'Pengajuan dikembalikan ke mahasiswa.')
const simpanJadwal = () => aksi('jadwal', () => store.jadwalkanSeminar(aktifId.value!, { ...jadwal, pengujiIds: [...jadwal.pengujiIds] }), 'Seminar dijadwalkan.')
const simpanNilai = () => aksi('nilai', () => store.inputNilai(aktifId.value!, Number(nilai.angka), nilai.catatan), 'Nilai seminar tersimpan. Mahasiswa dapat mengunggah dokumen final.')
const verifikasi = (setuju: boolean) => aksi(setuju ? 'dok-ok' : 'dok-no', () => store.verifikasiDokumen(aktifId.value!, setuju, catatanDokumen.value), setuju ? 'KP dinyatakan selesai.' : 'Permintaan revisi terkirim.')

watch(open, (o) => {
  if (!o)
    error.value = null
})
</script>

<template>
  <div class="mx-auto max-w-7xl space-y-5 p-4 sm:p-6">
    <PageHeader title="Kerja Praktek" description="Verifikasi pengajuan, tetapkan pembimbing, jadwalkan seminar, dan verifikasi dokumen final." />

    <PageState :loading="store.loading" :error="store.error" :ready="!!store.items" error-title="Gagal memuat data KP" @retry="store.load()">
      <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <button
          v-for="f in filterList.filter(x => x.key !== 'semua')"
          :key="f.key"
          type="button"
          class="rounded-xl bg-card px-4 py-3 text-left ring-1 transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          :class="filter === f.key ? 'ring-primary' : 'ring-foreground/10 hover:ring-primary/40'"
          :aria-pressed="filter === f.key"
          @click="filter = f.key"
        >
          <p class="text-xs text-muted-foreground">
            {{ f.label }}
          </p>
          <p class="mt-1 text-2xl font-semibold tracking-tight" :class="f.key === 'tindakan' && hitung(f.key) > 0 && 'text-amber-600'">
            {{ hitung(f.key) }}
          </p>
        </button>
      </div>

      <div class="mt-5 overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10">
        <div class="flex flex-wrap items-center gap-2 border-b p-3">
          <Tabs v-model="filter">
            <TabsList class="flex-wrap">
              <TabsTrigger v-for="f in filterList" :key="f.key" :value="f.key">
                {{ f.label }}
              </TabsTrigger>
            </TabsList>
          </Tabs>
          <div class="relative ml-auto w-full sm:w-64">
            <Search class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              v-model="cari"
              type="search"
              placeholder="Cari mahasiswa, instansi, dosen…"
              class="h-9 w-full rounded-lg border border-input bg-transparent pr-3 pl-8 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            >
          </div>
        </div>
        <div class="overflow-x-auto" :class="store.loading && 'opacity-60'">
          <Table>
            <TableHeader>
              <TableRow class="bg-muted/40 hover:bg-muted/40">
                <TableHead class="pl-4">
                  Mahasiswa
                </TableHead>
                <TableHead>Instansi</TableHead>
                <TableHead>Pembimbing</TableHead>
                <TableHead class="pr-4">
                  Status
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow v-for="k in daftar" :key="k.id" class="cursor-pointer" @click="buka(k)">
                <TableCell class="pl-4">
                  <p class="font-medium">
                    {{ k.mahasiswa.nama }}
                  </p>
                  <p class="text-xs text-muted-foreground">
                    {{ k.mahasiswa.nim }} · {{ k.mahasiswa.prodi }}
                  </p>
                </TableCell>
                <TableCell class="max-w-64">
                  <p class="truncate">
                    {{ k.instansi.nama }}
                  </p>
                  <p class="truncate text-xs text-muted-foreground">
                    {{ k.pengajuan.topik }}
                  </p>
                </TableCell>
                <TableCell class="text-muted-foreground">
                  {{ k.pembimbing ?? '—' }}
                </TableCell>
                <TableCell class="pr-4">
                  <KpStatusBadge :kp="k" untuk="admin" />
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
          <p v-if="!daftar.length" class="px-4 py-12 text-center text-sm text-muted-foreground">
            {{ filter === 'tindakan' ? 'Tidak ada KP yang menunggu tindakan admin.' : 'Tidak ada data.' }}
          </p>
        </div>
      </div>
    </PageState>

    <Sheet v-model:open="open">
      <SheetContent class="gap-0 p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-2xl">
        <template v-if="aktif">
          <SheetHeader class="border-b p-5">
            <SheetTitle>{{ aktif.mahasiswa.nama }}</SheetTitle>
            <SheetDescription>{{ aktif.mahasiswa.nim }} · {{ aktif.mahasiswa.prodi }} · {{ aktif.ringkasStatus }}</SheetDescription>
          </SheetHeader>
          <div class="flex-1 space-y-6 overflow-y-auto p-5">
            <KpStepper :tahap="aktif.tahap" />

            <Alert v-if="error" variant="destructive" class="border-destructive/30 bg-destructive/5">
              <CircleAlert />
              <AlertDescription>{{ error }}</AlertDescription>
            </Alert>

            <!-- Verifikasi pengajuan -->
            <section v-if="aktif.tahap === 'pengajuan' && aktif.pengajuan.status === 'diajukan'" class="space-y-4 rounded-lg border border-amber-500/40 bg-amber-500/5 p-4">
              <p class="font-medium">
                Verifikasi pengajuan
              </p>
              <ul class="divide-y rounded-lg border bg-card">
                <li v-for="p in persyaratan" :key="p.id" class="flex items-start gap-3 px-3 py-2">
                  <CircleCheck v-if="p.hasil === 'terpenuhi'" class="mt-0.5 size-4 shrink-0 text-emerald-600" />
                  <CircleX v-else-if="p.hasil === 'belum'" class="mt-0.5 size-4 shrink-0 text-destructive" />
                  <ShieldQuestion v-else class="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                  <div class="min-w-0">
                    <p class="text-sm">
                      {{ p.nama }}
                    </p>
                    <p class="text-xs text-muted-foreground">
                      {{ p.keterangan }}
                    </p>
                  </div>
                </li>
              </ul>
              <div class="space-y-1.5">
                <Label for="pb">Dosen pembimbing</Label>
                <Select v-model="keputusan.pembimbingId">
                  <SelectTrigger id="pb" class="h-9 w-full bg-card">
                    <SelectValue placeholder="Pilih dosen pembimbing" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem v-for="d in dosenProdi" :key="d.id" :value="d.id">
                      {{ d.nama }}{{ d.id === aktif.pengajuan.usulanPembimbingId ? ' (usulan mahasiswa)' : '' }}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div class="space-y-1.5">
                <Label for="cat-aju">Catatan (wajib bila dikembalikan)</Label>
                <Textarea id="cat-aju" v-model="keputusan.catatan" class="min-h-16 bg-card" />
              </div>
              <div class="flex justify-end gap-2">
                <Button variant="outline" class="text-destructive" :disabled="!!busy" @click="setujuiPengajuan(false)">
                  <Loader2 v-if="busy === 'aju-no'" class="animate-spin" /><CircleX v-else /> Kembalikan
                </Button>
                <Button :disabled="!!busy || !keputusan.pembimbingId" @click="setujuiPengajuan(true)">
                  <Loader2 v-if="busy === 'aju-ok'" class="animate-spin" /><CircleCheck v-else /> Setujui & tetapkan pembimbing
                </Button>
              </div>
            </section>

            <!-- Jadwal seminar -->
            <section v-if="aktif.seminar.status === 'menunggu-jadwal' || aktif.seminar.status === 'dijadwalkan'" class="space-y-4 rounded-lg border p-4" :class="aktif.seminar.status === 'menunggu-jadwal' && 'border-amber-500/40 bg-amber-500/5'">
              <p class="font-medium">
                {{ aktif.seminar.status === 'dijadwalkan' ? 'Jadwal seminar' : 'Jadwalkan seminar' }}
              </p>
              <div class="grid gap-3 sm:grid-cols-3">
                <div class="space-y-1.5">
                  <Label for="sm-tgl">Tanggal</Label>
                  <Input id="sm-tgl" v-model="jadwal.tanggal" type="date" class="h-9 bg-card" />
                </div>
                <div class="space-y-1.5">
                  <Label for="sm-mulai">Mulai</Label>
                  <Input id="sm-mulai" v-model="jadwal.mulai" type="time" class="h-9 bg-card" />
                </div>
                <div class="space-y-1.5">
                  <Label for="sm-selesai">Selesai</Label>
                  <Input id="sm-selesai" v-model="jadwal.selesai" type="time" class="h-9 bg-card" />
                </div>
              </div>
              <div class="space-y-1.5">
                <Label for="sm-ruang">Ruang</Label>
                <Select v-model="jadwal.ruangId">
                  <SelectTrigger id="sm-ruang" class="h-9 w-full bg-card">
                    <SelectValue placeholder="Pilih ruang" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem v-for="r in ruangSeminar" :key="r.id" :value="r.id">
                      {{ r.kode }} · {{ r.nama }} ({{ r.kapasitas }} kursi)
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div class="space-y-1.5">
                <Label>Dosen penguji</Label>
                <div class="grid gap-1 rounded-lg border bg-card p-2 sm:grid-cols-2">
                  <label v-for="d in penguji" :key="d.id" class="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-muted">
                    <Checkbox :model-value="jadwal.pengujiIds.includes(d.id)" @update:model-value="v => togglePenguji(d.id, v)" />
                    <span class="truncate">{{ d.nama }}</span>
                  </label>
                </div>
                <p class="text-xs text-muted-foreground">
                  Pembimbing tidak bisa menjadi penguji. Sistem menolak jadwal yang bentrok dengan seminar lain atau jadwal kuliah.
                </p>
              </div>
              <div class="flex justify-end">
                <Button :disabled="!!busy" @click="simpanJadwal">
                  <Loader2 v-if="busy === 'jadwal'" class="animate-spin" /><CalendarCheck v-else />
                  {{ aktif.seminar.status === 'dijadwalkan' ? 'Ubah jadwal' : 'Simpan jadwal' }}
                </Button>
              </div>
            </section>

            <!-- Nilai seminar -->
            <section v-if="aktif.seminar.status === 'dijadwalkan'" class="space-y-3 rounded-lg border p-4">
              <p class="font-medium">
                Nilai seminar
              </p>
              <p class="text-xs text-muted-foreground">
                Diisi dari berita acara seminar (rata-rata nilai penguji & pembimbing), skala 0–100.
              </p>
              <div class="grid gap-3 sm:grid-cols-[8rem_1fr]">
                <div class="space-y-1.5">
                  <Label for="nl">Nilai</Label>
                  <Input id="nl" v-model="nilai.angka" type="number" min="0" max="100" class="h-9" />
                </div>
                <div class="space-y-1.5">
                  <Label for="nl-cat">Catatan revisi dari penguji</Label>
                  <Input id="nl-cat" v-model="nilai.catatan" class="h-9" />
                </div>
              </div>
              <div class="flex justify-end">
                <Button :disabled="!!busy || nilai.angka === ''" @click="simpanNilai">
                  <Loader2 v-if="busy === 'nilai'" class="animate-spin" /> Simpan nilai
                </Button>
              </div>
            </section>

            <!-- Verifikasi dokumen final -->
            <section v-if="aktif.tahap === 'dokumen-final' && aktif.dokumenFinal.status === 'diajukan'" class="space-y-3 rounded-lg border border-amber-500/40 bg-amber-500/5 p-4">
              <p class="font-medium">
                Verifikasi dokumen final
              </p>
              <div class="space-y-1.5">
                <Label for="cat-dok">Catatan (wajib bila minta revisi)</Label>
                <Textarea id="cat-dok" v-model="catatanDokumen" class="min-h-16 bg-card" />
              </div>
              <div class="flex justify-end gap-2">
                <Button variant="outline" class="text-destructive" :disabled="!!busy" @click="verifikasi(false)">
                  <Loader2 v-if="busy === 'dok-no'" class="animate-spin" /><CircleX v-else /> Minta revisi
                </Button>
                <Button :disabled="!!busy" @click="verifikasi(true)">
                  <Loader2 v-if="busy === 'dok-ok'" class="animate-spin" /><CircleCheck v-else /> Verifikasi & selesaikan KP
                </Button>
              </div>
            </section>

            <section>
              <p class="mb-2 text-sm font-medium">
                Ringkasan KP
              </p>
              <KpRingkasan :kp="aktif" />
            </section>

            <section v-if="aktif.logbook.length">
              <p class="mb-2 text-sm font-medium">
                Logbook bimbingan · {{ aktif.logbookDisetujui }}/{{ aktif.minimalBimbingan }} disetujui
              </p>
              <LogbookList :items="aktif.logbook" />
            </section>

            <section>
              <p class="mb-3 text-sm font-medium">
                Riwayat
              </p>
              <KpRiwayat :riwayat="aktif.riwayat" />
            </section>
          </div>
        </template>
      </SheetContent>
    </Sheet>
  </div>
</template>
