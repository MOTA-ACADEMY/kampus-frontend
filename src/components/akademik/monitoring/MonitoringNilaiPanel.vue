<script setup lang="ts">
import type { StatusKelasNilai } from '@/lib/nilai'
import type { MonitoringKelas, MonitoringNilai, MonitoringNilaiRow } from '@/types/monitoring'
import { CalendarClock, CircleAlert, Mail, Phone } from '@lucide/vue'
import { computed, ref, watch } from 'vue'
import { toast } from 'vue-sonner'
import MeterBar from '@/components/akademik/charts/MeterBar.vue'
import SegmentedBar from '@/components/akademik/charts/SegmentedBar.vue'
import KpRiwayat from '@/components/akademik/kp/KpRiwayat.vue'
import NilaiKelasBadge from '@/components/akademik/nilai/NilaiKelasBadge.vue'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { unduhCsv } from '@/lib/csv'
import { formatTanggal, tanggalLokal } from '@/lib/format'
import { statusKelasNilai } from '@/lib/nilai'
import { useMonitoringStore } from '@/stores/monitoring'
import FilterBar from './FilterBar.vue'
import { buatRekap, keteranganJendela } from './rekap'
import RekapTabel from './RekapTabel.vue'

const props = defineProps<{ data: MonitoringNilai }>()
const store = useMonitoringStore()

type Dinilai = 'belum' | 'draft' | 'siap' | 'terbit'
const statusList: { key: Dinilai, label: string, color: string }[] = [
  { key: 'terbit', label: 'Terbit', color: 'var(--viz-1)' },
  { key: 'siap', label: 'Siap diterbitkan', color: 'var(--viz-2)' },
  { key: 'draft', label: 'Draf', color: 'var(--viz-4)' },
  { key: 'belum', label: 'Belum diisi', color: 'var(--viz-3)' },
]
const labelStatus: Record<StatusKelasNilai, string> = { terbit: 'Terbit', siap: 'Siap diterbitkan', draft: 'Draf', belum: 'Belum diisi', otomatis: 'Otomatis', kosong: 'Tanpa peserta' }
const st = statusKelasNilai

// ----- filter -----
const prodiId = ref('semua')
const semester = ref('semua')
const dosenId = ref('')
const cari = ref('')
const status = ref<Dinilai | 'otomatis' | 'semua'>('semua')
const tampilan = ref<'kelas' | 'dosen' | 'prodi'>('kelas')

const berpeserta = computed(() => props.data.items.filter(r => r.peserta))
const tanpaPeserta = computed(() => props.data.items.length - berpeserta.value.length)
const prodiOpsi = computed(() => [...new Map(berpeserta.value.map(r => [r.kelas.prodiId, r.kelas.prodi]))].map(([id, nama]) => ({ id, nama })).sort((a, b) => a.nama.localeCompare(b.nama)))
const semesterOpsi = computed(() => [...new Set(berpeserta.value.map(r => r.kelas.semester))].sort((a, b) => a - b).map(s => ({ id: String(s), nama: `Semester ${s}` })))
const pengampu = (r: MonitoringNilaiRow) => r.kelas.dosenIds.map((id, i) => ({ key: id, label: r.kelas.dosen[i] ?? '—' }))
const namaDosen = computed(() => berpeserta.value.flatMap(pengampu).find(d => d.key === dosenId.value)?.label)
const tersaring = computed(() => {
  const q = cari.value.toLowerCase().trim()
  return berpeserta.value.filter(r =>
    (prodiId.value === 'semua' || r.kelas.prodiId === prodiId.value)
    && (semester.value === 'semua' || String(r.kelas.semester) === semester.value)
    && (!dosenId.value || r.kelas.dosenIds.includes(dosenId.value))
    && (!q || `${r.kelas.kodeMk} ${r.kelas.namaMk} ${r.kelas.dosen.join(' ')}`.toLowerCase().includes(q)))
})
/** Kelas yang diisi dosen; KP & TA terisi otomatis dari modulnya. */
const dinilai = computed(() => tersaring.value.filter(r => r.sumber === 'dosen'))
const jumlah = (s: StatusKelasNilai) => tersaring.value.filter(r => st(r) === s).length
const persen = computed(() => (dinilai.value.length ? Math.floor(jumlah('terbit') / dinilai.value.length * 100) : 0))
const terlambat = computed(() => (props.data.jendela.selesai && !props.data.jendela.buka && tanggalLokal() > props.data.jendela.selesai ? dinilai.value.length - jumlah('terbit') : 0))

const daftar = computed(() => tersaring.value.filter(r => status.value === 'semua' || st(r) === status.value))
const LANGKAH = 25
const batas = ref(LANGKAH)
watch([prodiId, semester, dosenId, cari, status], () => (batas.value = LANGKAH))

// ----- rekap -----
const kolom = [...statusList].reverse()
const rekap = computed(() => buatRekap(
  dinilai.value,
  r => (tampilan.value === 'dosen' ? pengampu(r) : [{ key: r.kelas.prodiId, label: r.kelas.prodi }]),
  kolom.map(k => k.key),
  r => st(r) as Dinilai,
  ['belum', 'draft', 'siap'],
))
function pilihRekap(key: string) {
  if (tampilan.value === 'dosen')
    dosenId.value = key
  else
    prodiId.value = key
  status.value = 'semua'
  tampilan.value = 'kelas'
}

function unduh() {
  unduhCsv(
    `monitoring-nilai-${tanggalLokal()}.csv`,
    ['Kode', 'Mata kuliah', 'Kelas', 'Program studi', 'Semester', 'Dosen pengampu', 'Peserta', 'Nilai lengkap', 'Terisi (%)', 'Status', 'Terakhir diubah'],
    daftar.value.map(r => [r.kelas.kodeMk, r.kelas.namaMk, r.kelas.nama, r.kelas.prodi, r.kelas.semester, r.kelas.dosen.join(', '), r.peserta, r.lengkap, r.persen, labelStatus[st(r)], r.terakhir?.slice(0, 10)]),
  )
  toast.success(`${daftar.value.length} kelas diunduh.`)
}

// ----- rincian -----
const open = ref(false)
const aktif = ref<MonitoringNilaiRow | null>(null)
const detail = ref<MonitoringKelas | null>(null)
const errorDetail = ref<string | null>(null)
async function buka(r: MonitoringNilaiRow) {
  aktif.value = r
  detail.value = null
  errorDetail.value = null
  open.value = true
  try {
    const d = await store.detailKelas(r.kelas.id)
    if (aktif.value?.kelas.id === r.kelas.id)
      detail.value = d
  }
  catch (e) {
    errorDetail.value = e instanceof Error ? e.message : 'Gagal memuat kelas.'
  }
}
</script>

<template>
  <div class="space-y-4">
    <FilterBar
      v-model:prodi-id="prodiId" v-model:lain-id="semester" v-model:cari="cari"
      :prodi="prodiOpsi" :lain="{ label: 'Semester', opsi: semesterOpsi }" placeholder="Cari mata kuliah atau dosen…"
      :dosen="dosenId ? namaDosen : undefined" :bisa-unduh="!!daftar.length"
      @hapus-dosen="dosenId = ''" @unduh="unduh"
    />

    <section class="grid gap-x-8 gap-y-5 rounded-xl bg-card p-5 ring-1 ring-foreground/10 md:grid-cols-[14rem_minmax(0,1fr)]">
      <div>
        <p class="text-4xl font-semibold tracking-tight">
          {{ persen }}%
        </p>
        <p class="text-sm text-muted-foreground">
          {{ jumlah('terbit') }} dari {{ dinilai.length }} kelas sudah terbit nilainya
        </p>
        <p class="mt-3 flex items-start gap-1.5 text-xs text-muted-foreground">
          <CalendarClock class="mt-px size-3.5 shrink-0" /> Masa input nilai: {{ keteranganJendela(data.jendela) }}
        </p>
      </div>
      <SegmentedBar unit="kelas" :columns="2" :items="statusList.map(s => ({ ...s, value: jumlah(s.key) }))" />
    </section>

    <Alert v-if="terlambat" variant="destructive" class="border-destructive/30 bg-destructive/5">
      <CircleAlert />
      <AlertTitle>{{ terlambat }} kelas melewati batas input nilai</AlertTitle>
      <AlertDescription>Hubungi dosen pengampunya. Kontaknya ada di rincian tiap kelas.</AlertDescription>
    </Alert>

    <div class="flex flex-wrap items-center gap-2">
      <Tabs v-model="tampilan">
        <TabsList>
          <TabsTrigger value="kelas">
            Kelas
          </TabsTrigger>
          <TabsTrigger value="dosen">
            Per dosen
          </TabsTrigger>
          <TabsTrigger v-if="prodiOpsi.length > 1" value="prodi">
            Per prodi
          </TabsTrigger>
        </TabsList>
      </Tabs>
      <div v-if="tampilan === 'kelas'" class="flex flex-wrap gap-1.5 sm:ml-auto" role="group" aria-label="Filter status nilai">
        <Button
          v-for="s in [{ key: 'semua' as const, label: 'Semua' }, ...statusList, { key: 'otomatis' as const, label: 'Otomatis' }]"
          :key="s.key" size="sm" :variant="status === s.key ? 'default' : 'outline'" :aria-pressed="status === s.key" @click="status = s.key"
        >
          {{ s.label }} ({{ s.key === 'semua' ? tersaring.length : jumlah(s.key) }})
        </Button>
      </div>
    </div>

    <RekapTabel
      v-if="tampilan !== 'kelas'"
      :judul="tampilan === 'dosen' ? 'Dosen pengampu' : 'Program studi'" :kolom="kolom" :baris="rekap" selesai="terbit" label-selesai="Terbit"
      kosong="Tidak ada kelas yang cocok dengan filter." @pilih="pilihRekap"
    />
    <div v-else class="overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10">
      <Table v-if="daftar.length">
        <TableHeader>
          <TableRow class="bg-muted/40 hover:bg-muted/40">
            <TableHead class="pl-4">
              Kelas
            </TableHead>
            <TableHead>Dosen pengampu</TableHead>
            <TableHead class="text-right">
              Peserta
            </TableHead>
            <TableHead class="min-w-40 pl-8">
              Nilai terisi
            </TableHead>
            <TableHead>Terakhir diubah</TableHead>
            <TableHead class="pr-4">
              Status
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow v-for="r in daftar.slice(0, batas)" :key="r.kelas.id" class="cursor-pointer" tabindex="0" @click="buka(r)" @keydown.enter="buka(r)">
            <TableCell class="pl-4">
              <p class="font-medium">
                {{ r.kelas.namaMk }} <span class="text-muted-foreground">· {{ r.kelas.nama }}</span>
              </p>
              <p class="text-xs text-muted-foreground">
                {{ r.kelas.kodeMk }} · {{ r.kelas.prodi }} · Semester {{ r.kelas.semester }}
              </p>
            </TableCell>
            <TableCell>
              <p v-for="d in r.kelas.dosen" :key="d">
                {{ d }}
              </p>
            </TableCell>
            <TableCell class="text-right tabular-nums">
              {{ r.peserta }}
            </TableCell>
            <TableCell class="pl-8">
              <div class="flex items-center gap-3">
                <MeterBar class="min-w-16 flex-1" :value="r.persen" :max="100" :label="`Nilai terisi ${r.kelas.namaMk} ${r.kelas.nama}`" />
                <span class="w-10 text-right text-xs text-muted-foreground tabular-nums">{{ r.persen }}%</span>
              </div>
            </TableCell>
            <TableCell class="whitespace-nowrap text-muted-foreground">
              {{ r.terakhir ? formatTanggal(r.terakhir.slice(0, 10)) : '—' }}
            </TableCell>
            <TableCell class="pr-4">
              <NilaiKelasBadge :status="st(r)" />
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
      <p v-else class="px-4 py-12 text-center text-sm text-muted-foreground">
        Tidak ada kelas yang cocok dengan filter.
      </p>
      <div v-if="daftar.length > batas" class="flex items-center justify-center gap-3 border-t p-3 text-sm text-muted-foreground">
        {{ batas }} dari {{ daftar.length }} ditampilkan
        <Button variant="outline" size="sm" @click="batas += LANGKAH">
          Tampilkan lagi
        </Button>
      </div>
    </div>
    <p v-if="tanpaPeserta" class="text-xs text-muted-foreground">
      {{ tanpaPeserta }} kelas tanpa peserta tidak ditampilkan.
    </p>

    <Sheet v-model:open="open">
      <SheetContent class="gap-0 p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-xl">
        <template v-if="aktif">
          <SheetHeader class="border-b p-5">
            <SheetTitle>{{ aktif.kelas.namaMk }} · Kelas {{ aktif.kelas.nama }}</SheetTitle>
            <SheetDescription>{{ aktif.kelas.kodeMk }} · {{ aktif.kelas.sks }} SKS · {{ aktif.kelas.prodi }} · {{ aktif.peserta }} peserta</SheetDescription>
          </SheetHeader>
          <div class="flex-1 space-y-6 overflow-y-auto p-5">
            <NilaiKelasBadge :status="st(aktif)" />
            <p v-if="errorDetail" class="text-sm text-destructive">
              {{ errorDetail }}
            </p>
            <div v-else-if="!detail" class="space-y-2">
              <Skeleton v-for="i in 5" :key="i" class="h-10" />
            </div>
            <template v-else>
              <section>
                <h3 class="mb-2 text-sm font-medium">
                  Dosen pengampu
                </h3>
                <ul class="divide-y rounded-lg border text-sm">
                  <li v-for="d in detail.pengampu" :key="d.id" class="space-y-1 px-3 py-2.5">
                    <p class="font-medium">
                      {{ d.nama }}
                    </p>
                    <p class="flex flex-wrap gap-x-4 gap-y-1 text-muted-foreground">
                      <a v-if="d.email" :href="`mailto:${d.email}`" class="inline-flex items-center gap-1.5 hover:text-foreground"><Mail class="size-3.5" /> {{ d.email }}</a>
                      <a v-if="d.telepon" :href="`tel:${d.telepon}`" class="inline-flex items-center gap-1.5 hover:text-foreground"><Phone class="size-3.5" /> {{ d.telepon }}</a>
                    </p>
                  </li>
                </ul>
              </section>

              <section v-if="detail.komponen.length">
                <h3 class="mb-2 text-sm font-medium">
                  Nilai terisi per komponen
                </h3>
                <ul class="space-y-3 rounded-lg border p-3 text-sm">
                  <li v-for="k in detail.komponen" :key="k.id">
                    <p class="mb-1.5 flex justify-between gap-3">
                      <span>{{ k.nama }} <span class="text-xs text-muted-foreground">{{ k.bobot }}%</span></span>
                      <span class="text-muted-foreground tabular-nums">{{ k.terisi }} / {{ detail.peserta }}</span>
                    </p>
                    <MeterBar :value="k.terisi" :max="detail.peserta" :label="`${k.nama} terisi`" />
                  </li>
                </ul>
              </section>
              <p v-else class="text-sm text-muted-foreground">
                Nilai kelas ini terisi otomatis saat {{ detail.sumber === 'ta' ? 'Tugas Akhir' : 'Kerja Praktek' }} mahasiswa selesai.
              </p>

              <section v-if="detail.belumLengkap.length">
                <h3 class="mb-2 text-sm font-medium">
                  {{ detail.sumber === 'dosen' ? 'Nilai belum lengkap' : 'Belum selesai' }} ({{ detail.belumLengkap.length }} dari {{ detail.peserta }} mahasiswa)
                </h3>
                <ul class="max-h-60 divide-y overflow-y-auto rounded-lg border text-sm">
                  <li v-for="m in detail.belumLengkap" :key="m.nim" class="flex justify-between gap-3 px-3 py-2">
                    {{ m.nama }} <span class="text-muted-foreground tabular-nums">{{ m.nim }}</span>
                  </li>
                </ul>
              </section>

              <section v-if="detail.riwayat.length">
                <h3 class="mb-3 text-sm font-medium">
                  Riwayat
                </h3>
                <KpRiwayat :riwayat="detail.riwayat" />
              </section>
            </template>
          </div>
        </template>
      </SheetContent>
    </Sheet>
  </div>
</template>
