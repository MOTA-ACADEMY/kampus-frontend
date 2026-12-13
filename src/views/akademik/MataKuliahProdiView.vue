<script setup lang="ts">
import type { MkKurikulum, StatusMkMahasiswa } from '@/types/mahasiswa'
import { BookOpen, CircleCheck, CircleDashed, Hourglass, RotateCcw, Search, SearchX } from '@lucide/vue'
import { computed, onMounted, ref } from 'vue'
import MeterBar from '@/components/akademik/charts/MeterBar.vue'
import PageHeader from '@/components/akademik/PageHeader.vue'
import PageState from '@/components/akademik/PageState.vue'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useMahasiswaAkademikStore } from '@/stores/mahasiswaAkademik'

const store = useMahasiswaAkademikStore()
onMounted(() => store.loadKurikulum())

const k = computed(() => store.kurikulum)
const cari = ref('')
const status = ref<'semua' | StatusMkMahasiswa>('semua')
const sifat = ref<'semua' | 'Wajib' | 'Pilihan'>('semua')

const statusView: Record<StatusMkMahasiswa, { label: string, icon: unknown, cls: string }> = {
  lulus: { label: 'Lulus', icon: CircleCheck, cls: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400' },
  diambil: { label: 'Sedang diambil', icon: Hourglass, cls: 'bg-primary/10 text-primary' },
  mengulang: { label: 'Perlu diulang', icon: RotateCcw, cls: 'bg-destructive/10 text-destructive' },
  belum: { label: 'Belum diambil', icon: CircleDashed, cls: 'bg-muted text-muted-foreground' },
}

const ringkas = computed(() => {
  const mk = k.value?.mataKuliah ?? []
  const lulus = mk.filter(m => m.status === 'lulus')
  return {
    sksLulus: lulus.reduce((s, m) => s + m.sks, 0),
    sksWajibLulus: lulus.filter(m => m.sifat === 'Wajib').reduce((s, m) => s + m.sks, 0),
    lulus: lulus.length,
    diambil: mk.filter(m => m.status === 'diambil').length,
    mengulang: mk.filter(m => m.status === 'mengulang').length,
    total: mk.length,
  }
})
const hitung = (s: StatusMkMahasiswa) => (k.value?.mataKuliah ?? []).filter(m => m.status === s).length

const grup = computed(() => {
  const q = cari.value.toLowerCase().trim()
  const list = (k.value?.mataKuliah ?? []).filter(m =>
    (!q || `${m.kode} ${m.nama}`.toLowerCase().includes(q))
    && (status.value === 'semua' || m.status === status.value)
    && (sifat.value === 'semua' || m.sifat === sifat.value))
  const map = new Map<number, MkKurikulum[]>()
  for (const m of list)
    map.set(m.semester, [...(map.get(m.semester) ?? []), m])
  return [...map.entries()].sort((a, b) => a[0] - b[0])
})
</script>

<template>
  <div class="mx-auto max-w-7xl space-y-5 p-4 sm:p-6">
    <PageHeader title="Mata Kuliah Prodi" :description="k ? `${k.kurikulum.nama} · berlaku sejak ${k.kurikulum.tahunBerlaku}` : 'Daftar mata kuliah di kurikulum prodi Anda.'" />

    <PageState :loading="store.loading" :error="store.error" :ready="!!k" error-title="Gagal memuat kurikulum" @retry="store.loadKurikulum()">
      <template v-if="k">
        <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div class="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
            <p class="text-sm text-muted-foreground">
              SKS wajib lulus
            </p>
            <p class="mt-1 text-2xl font-semibold tracking-tight">
              {{ ringkas.sksWajibLulus }} <span class="text-sm font-normal text-muted-foreground">/ {{ k.kurikulum.sksWajib }}</span>
            </p>
            <MeterBar class="mt-2" :value="ringkas.sksWajibLulus" :max="k.kurikulum.sksWajib" label="SKS wajib lulus terhadap total SKS wajib kurikulum" />
          </div>
          <div class="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
            <p class="text-sm text-muted-foreground">
              Mata kuliah lulus
            </p>
            <p class="mt-1 text-2xl font-semibold tracking-tight">
              {{ ringkas.lulus }} <span class="text-sm font-normal text-muted-foreground">/ {{ ringkas.total }}</span>
            </p>
            <p class="mt-1 text-xs text-muted-foreground">
              {{ ringkas.sksLulus }} SKS termasuk pilihan
            </p>
          </div>
          <div class="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
            <p class="text-sm text-muted-foreground">
              Sedang diambil
            </p>
            <p class="mt-1 text-2xl font-semibold tracking-tight">
              {{ ringkas.diambil }}
            </p>
            <p class="mt-1 text-xs text-muted-foreground">
              dari KRS semester ini
            </p>
          </div>
          <div class="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
            <p class="text-sm text-muted-foreground">
              Perlu diulang
            </p>
            <p class="mt-1 text-2xl font-semibold tracking-tight">
              {{ ringkas.mengulang }}
            </p>
            <p class="mt-1 text-xs text-muted-foreground">
              nilai D / E
            </p>
          </div>
        </div>

        <Card class="mt-5 gap-0 py-0">
          <div class="flex flex-wrap items-center gap-2 border-b p-3">
            <div class="relative w-full sm:w-72">
              <Search class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <input
                v-model="cari"
                type="search"
                placeholder="Cari kode atau nama mata kuliah…"
                class="h-9 w-full rounded-lg border border-input bg-transparent pr-3 pl-8 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              >
            </div>
            <Select v-model="status">
              <SelectTrigger class="h-9">
                <span class="text-muted-foreground">Status:</span><SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="semua">
                  Semua ({{ ringkas.total }})
                </SelectItem>
                <SelectItem v-for="(v, key) in statusView" :key="key" :value="key">
                  {{ v.label }} ({{ hitung(key) }})
                </SelectItem>
              </SelectContent>
            </Select>
            <Select v-model="sifat">
              <SelectTrigger class="h-9">
                <span class="text-muted-foreground">Sifat:</span><SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="semua">
                  Semua
                </SelectItem>
                <SelectItem value="Wajib">
                  Wajib
                </SelectItem>
                <SelectItem value="Pilihan">
                  Pilihan
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div v-if="!grup.length" class="flex flex-col items-center px-6 py-14 text-center">
            <SearchX class="size-6 text-muted-foreground" />
            <p class="mt-3 font-medium">
              Tidak ada mata kuliah yang cocok
            </p>
          </div>

          <section v-for="[sem, list] in grup" :key="sem" class="border-b last:border-b-0">
            <div class="flex flex-wrap items-center justify-between gap-2 bg-muted/40 px-4 py-2">
              <p class="flex items-center gap-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                <BookOpen class="size-3.5" /> Semester {{ sem }}
                <Badge v-if="sem === k.semesterKe" variant="secondary" class="bg-primary/10 text-[10px] text-primary normal-case">
                  Semester Anda sekarang
                </Badge>
              </p>
              <span class="text-xs text-muted-foreground">{{ list.length }} MK · {{ list.reduce((s, m) => s + m.sks, 0) }} SKS</span>
            </div>
            <!-- Layar kecil: daftar ringkas supaya status tetap terlihat -->
            <ul class="divide-y md:hidden">
              <li v-for="m in list" :key="m.id" class="flex items-start justify-between gap-3 px-4 py-3">
                <div class="min-w-0">
                  <p class="text-sm font-medium">
                    {{ m.nama }}
                  </p>
                  <p class="text-xs text-muted-foreground">
                    {{ m.kode }} · {{ m.sks }} SKS · {{ m.sifat }}<template v-if="m.prasyarat.length">
                      · Prasyarat {{ m.prasyarat.map(x => x.kode).join(', ') }}
                    </template>
                  </p>
                </div>
                <span class="inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap" :class="statusView[m.status].cls">
                  <component :is="statusView[m.status].icon" class="size-3.5" />
                  <template v-if="m.nilai && m.status !== 'diambil'">{{ m.nilai }}</template>
                  <template v-else>{{ statusView[m.status].label }}</template>
                </span>
              </li>
            </ul>
            <div class="hidden overflow-x-auto md:block">
              <Table>
                <TableHeader>
                  <TableRow class="hover:bg-transparent">
                    <TableHead class="w-28 pl-4">
                      Kode
                    </TableHead>
                    <TableHead>Mata kuliah</TableHead>
                    <TableHead class="w-24 text-right">
                      SKS (T/P)
                    </TableHead>
                    <TableHead class="w-24">
                      Sifat
                    </TableHead>
                    <TableHead>Prasyarat</TableHead>
                    <TableHead class="w-44 pr-4">
                      Status Anda
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <TableRow v-for="m in list" :key="m.id">
                    <TableCell class="pl-4 font-medium">
                      {{ m.kode }}
                    </TableCell>
                    <TableCell>
                      {{ m.nama }}
                      <span v-if="m.jenis !== 'Teori'" class="block text-xs text-muted-foreground">{{ m.jenis }}</span>
                    </TableCell>
                    <TableCell class="text-right tabular-nums">
                      {{ m.sks }} <span class="text-xs text-muted-foreground">({{ m.sksTeori }}/{{ m.sksPraktik }})</span>
                    </TableCell>
                    <TableCell>
                      <Badge :variant="m.sifat === 'Wajib' ? 'secondary' : 'outline'">
                        {{ m.sifat }}
                      </Badge>
                    </TableCell>
                    <TableCell class="max-w-64 text-xs whitespace-normal text-muted-foreground">
                      <template v-if="m.prasyarat.length">
                        <span v-for="(x, i) in m.prasyarat" :key="x.kode" :title="x.nama">{{ x.kode }}<template v-if="i < m.prasyarat.length - 1">, </template></span>
                      </template>
                      <template v-else>
                        —
                      </template>
                    </TableCell>
                    <TableCell class="pr-4">
                      <span class="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap" :class="statusView[m.status].cls">
                        <component :is="statusView[m.status].icon" class="size-3.5" />
                        {{ statusView[m.status].label }}<template v-if="m.nilai && m.status !== 'diambil'"> · {{ m.nilai }}</template>
                      </span>
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </div>
          </section>
        </Card>
      </template>
    </PageState>
  </div>
</template>
