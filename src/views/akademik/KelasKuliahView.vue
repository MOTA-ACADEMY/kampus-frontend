<script setup lang="ts">
import type { ScheduleItem } from '@/components/akademik/jadwal/WeeklySchedule.vue'
import type { KelasKuliahView } from '@/types/perkuliahan'
import { refDebounced } from '@vueuse/core'
import { CalendarDays, Ellipsis, FilterX, List, Loader2, Pencil, Plus, Search, SearchX, Trash2 } from '@lucide/vue'
import { computed, onMounted, ref, watch } from 'vue'
import { toast } from 'vue-sonner'
import MeterBar from '@/components/akademik/charts/MeterBar.vue'
import WeeklySchedule from '@/components/akademik/jadwal/WeeklySchedule.vue'
import KelasFormSheet from '@/components/akademik/kelas/KelasFormSheet.vue'
import PageHeader from '@/components/akademik/PageHeader.vue'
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
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { formatSlot, hariLabel } from '@/lib/jadwal'
import { useKelasKuliahStore } from '@/stores/kelasKuliah'
import { useMasterDataStore } from '@/stores/masterData'

const store = useKelasKuliahStore()
const master = useMasterDataStore()

const ALL = '__all'
const search = ref('')
const searchDebounced = refDebounced(search, 250)
const prodiId = ref<string>(ALL)
const semester = ref<string>(ALL)
const hari = ref<string>(ALL)
const tampilan = ref<'daftar' | 'jadwal'>('daftar')

const periodeNama = computed(() => String(master.cache.periode?.find(p => p.aktif)?.nama ?? ''))
const prodiOptions = computed(() => (master.cache.prodi ?? []).filter(p => !master.allowedProdi || master.allowedProdi.has(p.id)))
const semesterOptions = [1, 2, 3, 4, 5, 6, 7, 8]
const filtering = computed(() => !!search.value || prodiId.value !== ALL || semester.value !== ALL || hari.value !== ALL)

function load() {
  store.load({
    search: searchDebounced.value,
    prodiId: prodiId.value === ALL ? undefined : prodiId.value,
    semester: semester.value === ALL ? undefined : Number(semester.value),
    hari: hari.value === ALL ? undefined : Number(hari.value),
  })
}
watch([searchDebounced, prodiId, semester, hari], load)
onMounted(async () => {
  await Promise.all([master.ensure('prodi'), master.ensure('periode')])
  if (master.allowedProdi?.size === 1)
    prodiId.value = [...master.allowedProdi][0]!
  load()
})

function resetFilter() {
  search.value = ''
  semester.value = ALL
  hari.value = ALL
  if (!(master.allowedProdi?.size === 1))
    prodiId.value = ALL
}

const ringkas = computed(() => {
  const items = store.items
  return {
    kelas: items.length,
    mk: new Set(items.map(k => k.mataKuliahId)).size,
    kursi: items.reduce((s, k) => s + k.kuota, 0),
    penuh: items.filter(k => k.terisi >= k.kuota).length,
  }
})

// Warna jadwal mengikuti semester paket (entitas tetap), bukan urutan tampil
const semesterColor = (s: number) => `var(--viz-${((s - 1) % 7) + 1})`
const scheduleItems = computed<ScheduleItem[]>(() => store.items.filter(k => k.hari).map(k => ({
  id: k.id,
  hari: k.hari!,
  mulai: k.mulai!,
  selesai: k.selesai!,
  title: `${k.namaMk} ${k.nama}`,
  subtitle: k.ruang,
  meta: k.dosen.join(', '),
  color: semesterColor(k.semester),
})))
const tanpaJadwal = computed(() => store.items.filter(k => !k.hari))
const legend = computed(() => [...new Set(store.items.filter(k => k.hari).map(k => k.semester))].sort((a, b) => a - b))

// ----- form & hapus -----
const formOpen = ref(false)
const editing = ref<KelasKuliahView | null>(null)
function openCreate() {
  editing.value = null
  formOpen.value = true
}
function openEdit(k: KelasKuliahView) {
  editing.value = k
  formOpen.value = true
}
function selectFromGrid(id: string) {
  const k = store.items.find(x => x.id === id)
  if (k)
    openEdit(k)
}

const deleteOpen = ref(false)
const deleting = ref<KelasKuliahView | null>(null)
const deleteBusy = ref(false)
const deleteError = ref<string | null>(null)
function openDelete(k: KelasKuliahView) {
  deleting.value = k
  deleteError.value = null
  deleteOpen.value = true
}
async function confirmDelete() {
  if (!deleting.value)
    return
  deleteBusy.value = true
  deleteError.value = null
  try {
    await store.remove(deleting.value.id)
    toast.success('Kelas berhasil dihapus.')
    deleteOpen.value = false
    load()
  }
  catch (e) {
    deleteError.value = e instanceof Error ? e.message : 'Gagal menghapus kelas.'
  }
  finally {
    deleteBusy.value = false
  }
}
</script>

<template>
  <div class="mx-auto max-w-7xl space-y-5 p-4 sm:p-6">
    <PageHeader title="Kelas Kuliah & Jadwal" :description="`Penawaran mata kuliah ${periodeNama}: kelas, dosen pengampu, ruang, kuota, dan jadwal. Menjadi dasar pengisian KRS.`">
      <template #actions>
        <Button @click="openCreate">
          <Plus /> Tambah kelas
        </Button>
      </template>
    </PageHeader>

    <!-- Ringkasan -->
    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <div v-for="(item, i) in [
        { label: 'Kelas dibuka', value: ringkas.kelas },
        { label: 'Mata kuliah', value: ringkas.mk },
        { label: 'Total kursi', value: ringkas.kursi },
        { label: 'Kelas penuh', value: ringkas.penuh },
      ]" :key="i" class="rounded-xl bg-card px-4 py-3 ring-1 ring-foreground/10"
      >
        <p class="text-xs text-muted-foreground">
          {{ item.label }}
        </p>
        <p class="mt-1 text-2xl font-semibold tracking-tight">
          {{ item.value.toLocaleString('id-ID') }}
        </p>
      </div>
    </div>

    <div class="overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10">
      <!-- Toolbar -->
      <div class="flex flex-wrap items-center gap-2 border-b p-3">
        <div class="relative w-full sm:w-64">
          <Search class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            v-model="search"
            type="search"
            placeholder="Cari MK, dosen, ruang…"
            class="h-9 w-full rounded-lg border border-input bg-transparent pr-3 pl-8 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          >
        </div>
        <Select v-model="prodiId" :disabled="master.allowedProdi?.size === 1">
          <SelectTrigger class="h-9 max-w-64">
            <span class="text-muted-foreground">Prodi:</span><SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem :value="ALL">
              Semua
            </SelectItem>
            <SelectItem v-for="p in prodiOptions" :key="p.id" :value="p.id">
              {{ p.nama }}
            </SelectItem>
          </SelectContent>
        </Select>
        <Select v-model="semester">
          <SelectTrigger class="h-9">
            <span class="text-muted-foreground">Semester:</span><SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem :value="ALL">
              Semua
            </SelectItem>
            <SelectItem v-for="s in semesterOptions" :key="s" :value="String(s)">
              Semester {{ s }}
            </SelectItem>
          </SelectContent>
        </Select>
        <Select v-model="hari">
          <SelectTrigger class="h-9">
            <span class="text-muted-foreground">Hari:</span><SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem :value="ALL">
              Semua
            </SelectItem>
            <SelectItem v-for="h in [1, 2, 3, 4, 5, 6]" :key="h" :value="String(h)">
              {{ hariLabel[h] }}
            </SelectItem>
          </SelectContent>
        </Select>
        <Button v-if="filtering" variant="ghost" size="sm" class="text-muted-foreground" @click="resetFilter">
          <FilterX /> Reset
        </Button>
        <Tabs v-model="tampilan" class="ml-auto">
          <TabsList>
            <TabsTrigger value="daftar">
              <List /> Daftar
            </TabsTrigger>
            <TabsTrigger value="jadwal">
              <CalendarDays /> Jadwal mingguan
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      <div v-if="store.loading && !store.items.length" class="space-y-2 p-4">
        <Skeleton v-for="i in 6" :key="i" class="h-10" />
      </div>

      <p v-else-if="store.error" class="p-4 text-sm text-destructive">
        {{ store.error }}
      </p>

      <div v-else-if="!store.items.length" class="flex flex-col items-center px-6 py-14 text-center">
        <SearchX class="size-6 text-muted-foreground" />
        <p class="mt-3 font-medium">
          {{ filtering ? 'Tidak ada kelas yang cocok' : 'Belum ada kelas dibuka' }}
        </p>
        <Button v-if="!filtering" class="mt-4" @click="openCreate">
          <Plus /> Tambah kelas
        </Button>
      </div>

      <!-- Daftar -->
      <div v-else-if="tampilan === 'daftar'" class="overflow-x-auto" :class="store.loading && 'opacity-60'">
        <Table>
          <TableHeader>
            <TableRow class="bg-muted/40 hover:bg-muted/40">
              <TableHead class="pl-4">
                Mata kuliah
              </TableHead>
              <TableHead>Kelas</TableHead>
              <TableHead>Dosen pengampu</TableHead>
              <TableHead>Jadwal</TableHead>
              <TableHead>Ruang</TableHead>
              <TableHead class="w-36">
                Terisi
              </TableHead>
              <TableHead class="w-12 pr-4">
                <span class="sr-only">Aksi</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow v-for="k in store.items" :key="k.id" class="cursor-pointer" @click="openEdit(k)">
              <TableCell class="pl-4">
                <p class="font-medium">
                  {{ k.namaMk }}
                </p>
                <p class="text-xs text-muted-foreground">
                  {{ k.kodeMk }} · {{ k.sks }} SKS · Smt {{ k.semester }}<template v-if="!(master.allowedProdi?.size === 1)">
                    · {{ k.prodi }}
                  </template>
                  <Badge v-if="k.sifat === 'Pilihan'" variant="outline" class="ml-1 h-4 px-1.5 text-[10px]">
                    Pilihan
                  </Badge>
                </p>
              </TableCell>
              <TableCell class="font-medium">
                {{ k.nama }}
              </TableCell>
              <TableCell class="max-w-56 text-muted-foreground">
                <span class="line-clamp-2 whitespace-normal">{{ k.dosen.join(', ') || '—' }}</span>
              </TableCell>
              <TableCell class="whitespace-nowrap text-muted-foreground">
                {{ k.hari ? formatSlot(k) : 'Tanpa tatap muka' }}
              </TableCell>
              <TableCell class="text-muted-foreground">
                {{ k.ruang ?? '—' }}
              </TableCell>
              <TableCell>
                <div class="flex items-center gap-2">
                  <MeterBar class="w-16" :value="k.terisi" :max="k.kuota" :label="`Terisi ${k.terisi} dari ${k.kuota}`" />
                  <span class="text-xs tabular-nums" :class="k.terisi >= k.kuota ? 'font-semibold text-destructive' : 'text-muted-foreground'">{{ k.terisi }}/{{ k.kuota }}</span>
                </div>
              </TableCell>
              <TableCell class="pr-4 text-right" @click.stop>
                <DropdownMenu>
                  <DropdownMenuTrigger as-child>
                    <Button variant="ghost" size="icon-sm" aria-label="Aksi">
                      <Ellipsis />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem @select="openEdit(k)">
                      <Pencil /> Ubah
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem variant="destructive" @select="openDelete(k)">
                      <Trash2 /> Hapus
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
        <p class="border-t px-4 py-3 text-sm text-muted-foreground">
          {{ store.items.length }} kelas
        </p>
      </div>

      <!-- Jadwal mingguan -->
      <div v-else class="space-y-4 p-4" :class="store.loading && 'opacity-60'">
        <div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <span>Warna = semester paket:</span>
          <span v-for="s in legend" :key="s" class="inline-flex items-center gap-1.5">
            <span class="size-2.5 rounded-[3px]" :style="{ background: semesterColor(s) }" /> Semester {{ s }}
          </span>
        </div>
        <WeeklySchedule :items="scheduleItems" @select="selectFromGrid" />
        <div v-if="tanpaJadwal.length" class="rounded-lg border border-dashed p-3">
          <p class="mb-2 text-xs font-medium text-muted-foreground">
            Tanpa jadwal tatap muka ({{ tanpaJadwal.length }})
          </p>
          <div class="flex flex-wrap gap-2">
            <button
              v-for="k in tanpaJadwal"
              :key="k.id"
              type="button"
              class="rounded-md border bg-card px-2.5 py-1 text-xs hover:bg-muted"
              @click="openEdit(k)"
            >
              {{ k.namaMk }} {{ k.nama }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <KelasFormSheet v-model:open="formOpen" :kelas="editing" @saved="load" />

    <AlertDialog v-model:open="deleteOpen">
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Hapus kelas?</AlertDialogTitle>
          <AlertDialogDescription>
            <span class="font-medium text-foreground">{{ deleting?.namaMk }} kelas {{ deleting?.nama }}</span> akan dihapus dari penawaran {{ periodeNama }}.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <p v-if="deleteError" class="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
          {{ deleteError }}
        </p>
        <AlertDialogFooter>
          <AlertDialogCancel :disabled="deleteBusy">
            Batal
          </AlertDialogCancel>
          <Button variant="destructive" :disabled="deleteBusy" @click="confirmDelete">
            <Loader2 v-if="deleteBusy" class="animate-spin" />
            <Trash2 v-else /> Hapus
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>
</template>
