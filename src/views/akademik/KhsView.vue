<script setup lang="ts">
import { Info, Printer, RefreshCw } from '@lucide/vue'
import { computed, onMounted, ref, watch } from 'vue'
import PageHeader from '@/components/akademik/PageHeader.vue'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { formatAngka, formatTanggal } from '@/lib/format'
import { useKhsStore } from '@/stores/khs'

const store = useKhsStore()
onMounted(() => store.load())

const tab = ref<'khs' | 'transkrip'>('khs')
const semesterPilih = ref<string>('')
const data = computed(() => store.data)
watch(data, (d) => {
  if (d && !semesterPilih.value) {
    const last = [...d.semester].reverse().find(s => s.nilai.length)
    semesterPilih.value = last?.periodeKode ?? ''
  }
}, { immediate: true })
const khs = computed(() => data.value?.semester.find(s => s.periodeKode === semesterPilih.value))
const mutu = (sks: number, bobot: number) => formatAngka(sks * bobot, 2)

/** Transkrip dikelompokkan per semester paket */
const transkripGrup = computed(() => {
  const map = new Map<number, NonNullable<typeof data.value>['transkrip']>()
  for (const n of data.value?.transkrip ?? [])
    map.set(n.semester, [...(map.get(n.semester) ?? []), n])
  return [...map.entries()].sort((a, b) => a[0] - b[0])
})
const berjalan = computed(() => data.value?.semester.find(s => s.belumTerbit))
const nilaiKurang = computed(() => (data.value?.transkrip ?? []).filter(n => !n.lulus))
const cetak = () => window.print()
</script>

<template>
  <div class="mx-auto max-w-6xl space-y-5 p-4 sm:p-6">
    <div v-if="store.loading && !data" class="space-y-4">
      <Skeleton class="h-8 w-60" />
      <Skeleton class="h-96 rounded-xl" />
    </div>

    <Alert v-else-if="store.error" variant="destructive" class="max-w-lg">
      <AlertTitle>Gagal memuat KHS</AlertTitle>
      <AlertDescription>
        {{ store.error }}
        <Button variant="outline" size="sm" class="mt-2" @click="store.load()">
          <RefreshCw /> Coba lagi
        </Button>
      </AlertDescription>
    </Alert>

    <template v-else-if="data">
      <!-- Kop untuk cetak -->
      <div class="hidden print:block">
        <p class="text-lg font-semibold">
          {{ tab === 'khs' ? `Kartu Hasil Studi · ${khs?.periodeNama}` : 'Transkrip Nilai Sementara' }}
        </p>
        <p class="text-sm">
          {{ data.ringkasan.nim }} · {{ data.ringkasan.nama }} · {{ data.ringkasan.prodi }}
        </p>
      </div>

      <PageHeader title="KHS & Transkrip" :description="`${data.ringkasan.nim} · ${data.ringkasan.prodi} · Angkatan ${data.ringkasan.angkatan}`" class="print:hidden">
        <template #actions>
          <Button variant="outline" @click="cetak">
            <Printer /> Cetak {{ tab === 'khs' ? 'KHS' : 'transkrip' }}
          </Button>
        </template>
      </PageHeader>

      <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div v-for="(s, i) in [
          { label: 'IPK', value: formatAngka(data.ipk, 2), hint: data.predikat },
          { label: 'SKS lulus', value: String(data.ringkasan.sksLulus), hint: `dari ${data.totalSks} SKS ditempuh` },
          { label: 'Semester ditempuh', value: String(data.semester.filter(s => !s.belumTerbit).length), hint: `kini semester ${data.ringkasan.semesterKe}` },
          { label: 'Nilai D / E', value: String(nilaiKurang.length), hint: nilaiKurang.length ? 'perlu diulang' : 'tidak ada' },
        ]" :key="i" class="rounded-xl bg-card p-4 ring-1 ring-foreground/10"
        >
          <p class="text-sm text-muted-foreground">
            {{ s.label }}
          </p>
          <p class="mt-1 text-2xl font-semibold tracking-tight">
            {{ s.value }}
          </p>
          <p class="mt-1 text-xs text-muted-foreground">
            {{ s.hint }}
          </p>
        </div>
      </div>

      <div class="flex items-start gap-2 rounded-lg border bg-card px-3.5 py-2.5 text-sm text-muted-foreground print:hidden">
        <Info class="mt-0.5 size-4 shrink-0 text-primary" />
        <p>
          <template v-if="berjalan && !berjalan.belumTerbit?.length">
            Semua nilai {{ data.periodeBerjalan.nama }} sudah terbit.
          </template>
          <template v-else-if="berjalan?.nilai.length">
            Nilai {{ data.periodeBerjalan.nama }} baru terbit {{ berjalan.nilai.length }} dari {{ berjalan.nilai.length + berjalan.belumTerbit!.length }} mata kuliah, jadi IPS dan IPK masih sementara
          </template>
          <template v-else>
            Nilai {{ data.periodeBerjalan.nama }} belum terbit
          </template>
          <template v-if="data.periodeBerjalan.batasInputNilai && (!berjalan || berjalan.belumTerbit?.length)">
            (batas input nilai dosen {{ formatTanggal(data.periodeBerjalan.batasInputNilai) }}).</template>
        </p>
      </div>

      <Card class="gap-0 py-0">
        <div class="flex flex-wrap items-center gap-2 border-b p-3 print:hidden">
          <Tabs v-model="tab">
            <TabsList>
              <TabsTrigger value="khs">
                KHS per semester
              </TabsTrigger>
              <TabsTrigger value="transkrip">
                Transkrip
              </TabsTrigger>
            </TabsList>
          </Tabs>
          <Select v-if="tab === 'khs'" v-model="semesterPilih">
            <SelectTrigger class="ml-auto h-9 min-w-56">
              <SelectValue placeholder="Pilih semester" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem v-for="s in [...data.semester].reverse()" :key="s.periodeKode" :value="s.periodeKode">
                Semester {{ s.semesterKe }} · {{ s.periodeNama }}{{ s.status === 'Cuti' ? ' (cuti)' : s.belumTerbit ? ' (berjalan)' : '' }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <!-- KHS -->
        <template v-if="tab === 'khs' && khs">
          <div v-if="khs.status === 'Cuti'" class="px-6 py-14 text-center text-sm text-muted-foreground">
            Anda berstatus <span class="font-medium text-foreground">cuti akademik</span> pada {{ khs.periodeNama }}.
          </div>
          <div v-else class="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow class="bg-muted/40 hover:bg-muted/40">
                  <TableHead class="pl-4">
                    Kode
                  </TableHead>
                  <TableHead>Mata kuliah</TableHead>
                  <TableHead class="text-right">
                    SKS
                  </TableHead>
                  <TableHead class="text-right">
                    Nilai angka
                  </TableHead>
                  <TableHead class="text-center">
                    Huruf
                  </TableHead>
                  <TableHead class="text-right">
                    Bobot
                  </TableHead>
                  <TableHead class="pr-4 text-right">
                    Mutu
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow v-for="n in khs.nilai" :key="n.mataKuliahId">
                  <TableCell class="pl-4 font-medium">
                    {{ n.kode }}
                  </TableCell>
                  <TableCell>{{ n.nama }}</TableCell>
                  <TableCell class="text-right tabular-nums">
                    {{ n.sks }}
                  </TableCell>
                  <TableCell class="text-right text-muted-foreground tabular-nums">
                    {{ formatAngka(n.nilaiAngka, 1) }}
                  </TableCell>
                  <TableCell class="text-center font-semibold" :class="!n.lulus && 'text-destructive'">
                    {{ n.huruf }}
                  </TableCell>
                  <TableCell class="text-right tabular-nums">
                    {{ formatAngka(n.bobot, 2) }}
                  </TableCell>
                  <TableCell class="pr-4 text-right tabular-nums">
                    {{ mutu(n.sks, n.bobot) }}
                  </TableCell>
                </TableRow>
                <TableRow v-for="n in khs.belumTerbit" :key="n.mataKuliahId" class="text-muted-foreground">
                  <TableCell class="pl-4 font-medium">
                    {{ n.kode }}
                  </TableCell>
                  <TableCell>{{ n.nama }}</TableCell>
                  <TableCell class="text-right tabular-nums">
                    {{ n.sks }}
                  </TableCell>
                  <TableCell colspan="4" class="pr-4 text-right text-xs">
                    Nilai belum terbit
                  </TableCell>
                </TableRow>
              </TableBody>
              <TableFooter>
                <TableRow>
                  <TableCell class="pl-4" colspan="2">
                    Jumlah{{ khs.belumTerbit?.length ? ' yang sudah terbit' : '' }}
                  </TableCell>
                  <TableCell class="text-right tabular-nums">
                    {{ khs.sks }}
                  </TableCell>
                  <TableCell colspan="3" />
                  <TableCell class="pr-4 text-right tabular-nums">
                    {{ formatAngka(khs.nilai.reduce((s, n) => s + n.sks * n.bobot, 0), 2) }}
                  </TableCell>
                </TableRow>
              </TableFooter>
            </Table>
            <div class="flex flex-wrap justify-end gap-x-8 gap-y-1 border-t px-4 py-3 text-sm">
              <span>IPS{{ khs.belumTerbit?.length ? ' sementara' : '' }}: <span class="font-semibold">{{ khs.ips !== null ? formatAngka(khs.ips, 2) : '—' }}</span></span>
              <span>SKS kumulatif: <span class="font-semibold">{{ khs.sksKumulatif }}</span></span>
              <span>IPK: <span class="font-semibold">{{ khs.ipk !== null ? formatAngka(khs.ipk, 2) : '—' }}</span></span>
            </div>
          </div>
        </template>

        <!-- Transkrip -->
        <div v-else-if="tab === 'transkrip'" class="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow class="bg-muted/40 hover:bg-muted/40">
                <TableHead class="pl-4">
                  Kode
                </TableHead>
                <TableHead>Mata kuliah</TableHead>
                <TableHead class="text-right">
                  SKS
                </TableHead>
                <TableHead class="text-center">
                  Nilai
                </TableHead>
                <TableHead class="pr-4 text-right">
                  Mutu
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <template v-for="[sem, list] in transkripGrup" :key="sem">
                <TableRow class="bg-muted/20 hover:bg-muted/20">
                  <TableCell colspan="5" class="pl-4 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    Semester {{ sem }}
                  </TableCell>
                </TableRow>
                <TableRow v-for="n in list" :key="n.mataKuliahId">
                  <TableCell class="pl-4 font-medium">
                    {{ n.kode }}
                  </TableCell>
                  <TableCell>{{ n.nama }}</TableCell>
                  <TableCell class="text-right tabular-nums">
                    {{ n.sks }}
                  </TableCell>
                  <TableCell class="text-center font-semibold" :class="!n.lulus && 'text-destructive'">
                    {{ n.huruf }}
                  </TableCell>
                  <TableCell class="pr-4 text-right tabular-nums">
                    {{ mutu(n.sks, n.bobot) }}
                  </TableCell>
                </TableRow>
              </template>
            </TableBody>
            <TableFooter>
              <TableRow>
                <TableCell class="pl-4" colspan="2">
                  Total
                </TableCell>
                <TableCell class="text-right tabular-nums">
                  {{ data.totalSks }}
                </TableCell>
                <TableCell />
                <TableCell class="pr-4 text-right tabular-nums">
                  {{ formatAngka(data.totalMutu, 2) }}
                </TableCell>
              </TableRow>
            </TableFooter>
          </Table>
          <div class="flex flex-wrap justify-end gap-x-8 gap-y-1 border-t px-4 py-3 text-sm">
            <span>IPK: <span class="font-semibold">{{ formatAngka(data.ipk, 2) }}</span></span>
            <span>Predikat: <span class="font-semibold">{{ data.predikat }}</span></span>
          </div>
        </div>
      </Card>
    </template>
  </div>
</template>
