<script setup lang="ts">
import type { MonitoringKrs, MonitoringKrsRow, StatusKrsRow } from '@/types/monitoring'
import type { KrsDetail, KrsIssue } from '@/types/perkuliahan'
import { CalendarClock, TriangleAlert } from '@lucide/vue'
import { computed, ref, watch } from 'vue'
import { toast } from 'vue-sonner'
import SegmentedBar from '@/components/akademik/charts/SegmentedBar.vue'
import KrsRincian from '@/components/akademik/krs/KrsRincian.vue'
import KrsStatusBadge from '@/components/akademik/krs/KrsStatusBadge.vue'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { unduhCsv } from '@/lib/csv'
import { formatTanggal, tanggalLokal } from '@/lib/format'
import { useMonitoringStore } from '@/stores/monitoring'
import FilterBar from './FilterBar.vue'
import { buatRekap, keteranganJendela } from './rekap'
import RekapTabel from './RekapTabel.vue'

const props = defineProps<{ data: MonitoringKrs }>()
const store = useMonitoringStore()

const statusList: { key: StatusKrsRow, label: string, color: string }[] = [
  { key: 'disetujui', label: 'Disetujui', color: 'var(--viz-1)' },
  { key: 'diajukan', label: 'Menunggu persetujuan', color: 'var(--viz-2)' },
  { key: 'ditolak', label: 'Ditolak', color: 'var(--viz-5)' },
  { key: 'draft', label: 'Draf', color: 'var(--viz-4)' },
  { key: 'belum', label: 'Belum diisi', color: 'var(--viz-3)' },
]
const labelStatus = Object.fromEntries(statusList.map(s => [s.key, s.label])) as Record<StatusKrsRow, string>

// ----- filter (berlaku juga untuk ringkasan dan rekap, kecuali status) -----
const prodiId = ref('semua')
const angkatan = ref('semua')
const waliId = ref('')
const cari = ref('')
const status = ref<StatusKrsRow | 'semua'>('semua')
const tampilan = ref<'mahasiswa' | 'wali' | 'prodi'>('mahasiswa')

const prodiOpsi = computed(() => [...new Map(props.data.items.map(r => [r.prodiId, r.prodi]))].map(([id, nama]) => ({ id, nama })).sort((a, b) => a.nama.localeCompare(b.nama)))
const angkatanOpsi = computed(() => [...new Set(props.data.items.map(r => r.angkatan))].sort((a, b) => b - a).map(a => ({ id: String(a), nama: `Angkatan ${a}` })))
const namaWali = computed(() => props.data.items.find(r => r.dosenWaliId === waliId.value)?.dosenWali)
const tersaring = computed(() => {
  const q = cari.value.toLowerCase().trim()
  return props.data.items.filter(r =>
    (prodiId.value === 'semua' || r.prodiId === prodiId.value)
    && (angkatan.value === 'semua' || String(r.angkatan) === angkatan.value)
    && (!waliId.value || r.dosenWaliId === waliId.value)
    && (!q || `${r.nim} ${r.nama} ${r.dosenWali}`.toLowerCase().includes(q)))
})
const jumlah = (s: StatusKrsRow) => tersaring.value.filter(r => r.status === s).length
const persen = computed(() => (tersaring.value.length ? Math.floor(jumlah('disetujui') / tersaring.value.length * 100) : 0))
const tanpaKelas = computed(() => {
  const rows = tersaring.value.filter(r => !r.adaKelas)
  return { jumlah: rows.length, prodi: [...new Set(rows.map(r => r.prodi))] }
})

const daftar = computed(() => tersaring.value.filter(r => status.value === 'semua' || r.status === status.value))
const LANGKAH = 25
const batas = ref(LANGKAH)
watch([prodiId, angkatan, waliId, cari, status], () => (batas.value = LANGKAH))

// ----- rekap -----
type Kolom = 'belum' | 'diajukan' | 'disetujui'
const kolom: { key: Kolom, label: string }[] = [
  { key: 'belum', label: 'Belum mengajukan' },
  { key: 'diajukan', label: 'Menunggu' },
  { key: 'disetujui', label: 'Disetujui' },
]
const rekap = computed(() => buatRekap(
  tersaring.value,
  r => [tampilan.value === 'wali' ? { key: r.dosenWaliId, label: r.dosenWali } : { key: r.prodiId, label: r.prodi, sub: r.adaKelas ? undefined : 'Belum ada kelas kuliah' }],
  kolom.map(k => k.key),
  r => (r.status === 'disetujui' || r.status === 'diajukan' ? r.status : 'belum'),
  tampilan.value === 'wali' ? ['diajukan', 'belum'] : ['belum'],
))
function pilihRekap(key: string) {
  if (tampilan.value === 'wali')
    waliId.value = key
  else
    prodiId.value = key
  status.value = 'semua'
  tampilan.value = 'mahasiswa'
}

function unduh() {
  unduhCsv(
    `monitoring-krs-${tanggalLokal()}.csv`,
    ['NIM', 'Nama', 'Email', 'Program studi', 'Angkatan', 'Semester', 'Dosen wali', 'Status KRS', 'SKS', 'Diajukan'],
    daftar.value.map(r => [r.nim, r.nama, r.email, r.prodi, r.angkatan, r.semesterKe, r.dosenWali, labelStatus[r.status], r.sks, r.diajukanPada?.slice(0, 10)]),
  )
  toast.success(`${daftar.value.length} mahasiswa diunduh.`)
}

// ----- rincian -----
const open = ref(false)
const aktif = ref<MonitoringKrsRow | null>(null)
const detail = ref<(KrsDetail & { issues: KrsIssue[] }) | null>(null)
const errorDetail = ref<string | null>(null)
async function buka(r: MonitoringKrsRow) {
  aktif.value = r
  detail.value = null
  errorDetail.value = null
  open.value = true
  try {
    const d = await store.detailKrs(r.mahasiswaId)
    // Abaikan bila pengguna sudah membuka mahasiswa lain
    if (aktif.value?.mahasiswaId === r.mahasiswaId)
      detail.value = d
  }
  catch (e) {
    errorDetail.value = e instanceof Error ? e.message : 'Gagal memuat KRS.'
  }
}
</script>

<template>
  <div class="space-y-4">
    <FilterBar
      v-model:prodi-id="prodiId" v-model:lain-id="angkatan" v-model:cari="cari"
      :prodi="prodiOpsi" :lain="{ label: 'Angkatan', opsi: angkatanOpsi }" placeholder="Cari mahasiswa atau dosen wali…"
      :dosen="waliId ? `Wali: ${namaWali}` : undefined" :bisa-unduh="!!daftar.length"
      @hapus-dosen="waliId = ''" @unduh="unduh"
    />

    <section class="grid gap-x-8 gap-y-5 rounded-xl bg-card p-5 ring-1 ring-foreground/10 md:grid-cols-[14rem_minmax(0,1fr)]">
      <div>
        <p class="text-4xl font-semibold tracking-tight">
          {{ persen }}%
        </p>
        <p class="text-sm text-muted-foreground">
          {{ jumlah('disetujui') }} dari {{ tersaring.length }} mahasiswa sudah disetujui KRS-nya
        </p>
        <p class="mt-3 flex items-start gap-1.5 text-xs text-muted-foreground">
          <CalendarClock class="mt-px size-3.5 shrink-0" /> Masa KRS: {{ keteranganJendela(data.jendela) }}
        </p>
      </div>
      <SegmentedBar unit="mahasiswa" :columns="2" :items="statusList.map(s => ({ ...s, value: jumlah(s.key) }))" />
    </section>

    <Alert v-if="tanpaKelas.jumlah">
      <TriangleAlert />
      <AlertTitle>{{ tanpaKelas.jumlah }} mahasiswa belum bisa mengisi KRS</AlertTitle>
      <AlertDescription>
        <p>
          Belum ada kelas kuliah semester ini di prodi {{ tanpaKelas.prodi.join(', ') }}.
          <RouterLink :to="{ name: 'akademik-kelas' }" class="font-medium text-primary underline-offset-4 hover:underline">
            Atur kelas kuliah
          </RouterLink>
        </p>
      </AlertDescription>
    </Alert>

    <div class="flex flex-wrap items-center gap-2">
      <Tabs v-model="tampilan">
        <TabsList>
          <TabsTrigger value="mahasiswa">
            Mahasiswa
          </TabsTrigger>
          <TabsTrigger value="wali">
            Per dosen wali
          </TabsTrigger>
          <TabsTrigger v-if="prodiOpsi.length > 1" value="prodi">
            Per prodi
          </TabsTrigger>
        </TabsList>
      </Tabs>
      <div v-if="tampilan === 'mahasiswa'" class="flex flex-wrap gap-1.5 sm:ml-auto" role="group" aria-label="Filter status KRS">
        <Button v-for="s in [{ key: 'semua' as const, label: 'Semua' }, ...statusList]" :key="s.key" size="sm" :variant="status === s.key ? 'default' : 'outline'" :aria-pressed="status === s.key" @click="status = s.key">
          {{ s.label }} ({{ s.key === 'semua' ? tersaring.length : jumlah(s.key) }})
        </Button>
      </div>
    </div>

    <RekapTabel
      v-if="tampilan !== 'mahasiswa'"
      :judul="tampilan === 'wali' ? 'Dosen wali' : 'Program studi'" :kolom="kolom" :baris="rekap" selesai="disetujui" label-selesai="Disetujui"
      kosong="Tidak ada mahasiswa yang cocok dengan filter." @pilih="pilihRekap"
    />
    <div v-else class="overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10">
      <Table v-if="daftar.length">
        <TableHeader>
          <TableRow class="bg-muted/40 hover:bg-muted/40">
            <TableHead class="pl-4">
              Mahasiswa
            </TableHead>
            <TableHead>Dosen wali</TableHead>
            <TableHead class="text-right">
              SKS
            </TableHead>
            <TableHead>Diajukan</TableHead>
            <TableHead class="pr-4">
              Status
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow v-for="r in daftar.slice(0, batas)" :key="r.mahasiswaId" class="cursor-pointer" tabindex="0" @click="buka(r)" @keydown.enter="buka(r)">
            <TableCell class="pl-4">
              <p class="font-medium">
                {{ r.nama }}
              </p>
              <p class="text-xs text-muted-foreground">
                {{ r.nim }} · {{ r.prodi }} · Semester {{ r.semesterKe }}
              </p>
            </TableCell>
            <TableCell>{{ r.dosenWali }}</TableCell>
            <TableCell class="text-right whitespace-nowrap tabular-nums">
              {{ r.sks || '—' }}<span v-if="r.sks" class="text-xs text-muted-foreground"> / {{ r.maksSks }}</span>
            </TableCell>
            <TableCell class="whitespace-nowrap text-muted-foreground">
              {{ r.diajukanPada ? formatTanggal(r.diajukanPada.slice(0, 10)) : '—' }}
            </TableCell>
            <TableCell class="pr-4">
              <KrsStatusBadge :status="r.status" />
              <p v-if="!r.adaKelas" class="mt-1 text-xs text-muted-foreground">
                Prodi belum membuka kelas
              </p>
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
      <p v-else class="px-4 py-12 text-center text-sm text-muted-foreground">
        Tidak ada mahasiswa yang cocok dengan filter.
      </p>
      <div v-if="daftar.length > batas" class="flex items-center justify-center gap-3 border-t p-3 text-sm text-muted-foreground">
        {{ batas }} dari {{ daftar.length }} ditampilkan
        <Button variant="outline" size="sm" @click="batas += LANGKAH">
          Tampilkan lagi
        </Button>
      </div>
    </div>

    <Sheet v-model:open="open">
      <SheetContent class="gap-0 p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-2xl">
        <template v-if="aktif">
          <SheetHeader class="border-b p-5">
            <SheetTitle>{{ aktif.nama }}</SheetTitle>
            <SheetDescription>{{ aktif.nim }} · {{ aktif.prodi }} · Semester {{ aktif.semesterKe }}</SheetDescription>
          </SheetHeader>
          <div class="flex-1 space-y-5 overflow-y-auto p-5">
            <dl class="grid gap-3 text-sm sm:grid-cols-3">
              <div>
                <dt class="text-xs text-muted-foreground">
                  Status KRS
                </dt>
                <dd class="mt-1">
                  <KrsStatusBadge :status="aktif.status" />
                </dd>
              </div>
              <div>
                <dt class="text-xs text-muted-foreground">
                  Dosen wali
                </dt>
                <dd class="mt-0.5 font-medium">
                  {{ aktif.dosenWali }}
                </dd>
              </div>
              <div class="min-w-0">
                <dt class="text-xs text-muted-foreground">
                  Email mahasiswa
                </dt>
                <dd class="mt-0.5 break-words">
                  <a :href="`mailto:${aktif.email}`" class="text-primary underline-offset-4 hover:underline">{{ aktif.email }}</a>
                </dd>
              </div>
            </dl>
            <p v-if="errorDetail" class="text-sm text-destructive">
              {{ errorDetail }}
            </p>
            <div v-else-if="!detail" class="space-y-2">
              <Skeleton v-for="i in 5" :key="i" class="h-10" />
            </div>
            <KrsRincian v-else :detail="detail" />
          </div>
        </template>
      </SheetContent>
    </Sheet>
  </div>
</template>
