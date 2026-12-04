<script setup lang="ts">
import type { KrsDetail, KrsIssue } from '@/types/perkuliahan'
import type { KrsWaliRow } from '@/services/akademik/krs.service'
import { CircleAlert, CircleCheck, CircleX, Loader2, Search, TriangleAlert } from '@lucide/vue'
import { computed, onMounted, ref } from 'vue'
import { toast } from 'vue-sonner'
import KrsRiwayat from '@/components/akademik/krs/KrsRiwayat.vue'
import KrsStatusBadge from '@/components/akademik/krs/KrsStatusBadge.vue'
import PageHeader from '@/components/akademik/PageHeader.vue'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { formatAngka } from '@/lib/format'
import { formatSlot } from '@/lib/jadwal'
import { totalSks } from '@/lib/krs-rules'
import { useKrsWaliStore } from '@/stores/krsWali'

const store = useKrsWaliStore()
onMounted(() => store.load())

type Tab = 'diajukan' | 'disetujui' | 'ditolak' | 'belum' | 'semua'
const tab = ref<Tab>('diajukan')
const cari = ref('')
const count = (t: Tab) => store.rows.filter(r => t === 'semua' || (t === 'belum' ? r.status === 'belum' || r.status === 'draft' : r.status === t)).length
const rows = computed(() => {
  const q = cari.value.toLowerCase().trim()
  return store.rows
    .filter(r => tab.value === 'semua' || (tab.value === 'belum' ? r.status === 'belum' || r.status === 'draft' : r.status === tab.value))
    .filter(r => !q || `${r.ringkasan.nim} ${r.ringkasan.nama}`.toLowerCase().includes(q))
})

function waktu(iso?: string) {
  if (!iso)
    return '—'
  return new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}

// ----- detail & keputusan -----
const open = ref(false)
const aktif = ref<KrsWaliRow | null>(null)
const detail = ref<(KrsDetail & { issues: KrsIssue[] }) | null>(null)
const memuat = ref(false)
const catatan = ref('')
const busy = ref<'disetujui' | 'ditolak' | null>(null)
const errorCatatan = ref<string | null>(null)

async function buka(row: KrsWaliRow) {
  aktif.value = row
  detail.value = null
  catatan.value = ''
  errorCatatan.value = null
  open.value = true
  memuat.value = true
  try {
    detail.value = await store.detail(row.ringkasan.mahasiswaId)
  }
  catch (e) {
    toast.error(e instanceof Error ? e.message : 'Gagal memuat KRS.')
    open.value = false
  }
  finally {
    memuat.value = false
  }
}

async function putuskan(status: 'disetujui' | 'ditolak') {
  if (!aktif.value)
    return
  if (status === 'ditolak' && !catatan.value.trim()) {
    errorCatatan.value = 'Tuliskan alasan penolakan agar mahasiswa bisa memperbaiki KRS.'
    return
  }
  busy.value = status
  try {
    await store.putuskan(aktif.value.ringkasan.mahasiswaId, status, catatan.value)
    toast.success(status === 'disetujui' ? `KRS ${aktif.value.ringkasan.nama} disetujui.` : `KRS ${aktif.value.ringkasan.nama} dikembalikan.`)
    open.value = false
  }
  catch (e) {
    toast.error(e instanceof Error ? e.message : 'Gagal menyimpan keputusan.')
  }
  finally {
    busy.value = null
  }
}
</script>

<template>
  <div class="mx-auto max-w-7xl space-y-5 p-4 sm:p-6">
    <PageHeader title="Persetujuan KRS" description="Tinjau rencana studi mahasiswa wali Anda, lalu setujui atau kembalikan dengan catatan." />

    <div class="overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10">
      <div class="flex flex-wrap items-center gap-2 border-b p-3">
        <Tabs v-model="tab">
          <TabsList class="flex-wrap">
            <TabsTrigger value="diajukan">
              Menunggu <span class="ml-1 rounded-full bg-amber-500/15 px-1.5 text-[11px] text-amber-700">{{ count('diajukan') }}</span>
            </TabsTrigger>
            <TabsTrigger value="disetujui">
              Disetujui ({{ count('disetujui') }})
            </TabsTrigger>
            <TabsTrigger value="ditolak">
              Dikembalikan ({{ count('ditolak') }})
            </TabsTrigger>
            <TabsTrigger value="belum">
              Belum mengajukan ({{ count('belum') }})
            </TabsTrigger>
            <TabsTrigger value="semua">
              Semua ({{ count('semua') }})
            </TabsTrigger>
          </TabsList>
        </Tabs>
        <div class="relative ml-auto w-full sm:w-64">
          <Search class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            v-model="cari"
            type="search"
            placeholder="Cari NIM atau nama…"
            class="h-9 w-full rounded-lg border border-input bg-transparent pr-3 pl-8 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          >
        </div>
      </div>

      <div v-if="store.loading && !store.rows.length" class="space-y-2 p-4">
        <Skeleton v-for="i in 5" :key="i" class="h-10" />
      </div>
      <p v-else-if="store.error" class="p-4 text-sm text-destructive">
        {{ store.error }}
      </p>
      <div v-else class="overflow-x-auto" :class="store.loading && 'opacity-60'">
        <Table>
          <TableHeader>
            <TableRow class="bg-muted/40 hover:bg-muted/40">
              <TableHead class="pl-4">
                Mahasiswa
              </TableHead>
              <TableHead>Semester</TableHead>
              <TableHead class="text-right">
                IPS lalu
              </TableHead>
              <TableHead class="text-right">
                SKS
              </TableHead>
              <TableHead>Status</TableHead>
              <TableHead class="pr-4">
                Diajukan
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow v-for="row in rows" :key="row.ringkasan.mahasiswaId" class="cursor-pointer" @click="buka(row)">
              <TableCell class="pl-4">
                <p class="font-medium">
                  {{ row.ringkasan.nama }}
                </p>
                <p class="text-xs text-muted-foreground">
                  {{ row.ringkasan.nim }} · {{ row.ringkasan.prodi }}
                </p>
              </TableCell>
              <TableCell class="text-muted-foreground">
                {{ row.ringkasan.semesterKe }}
              </TableCell>
              <TableCell class="text-right tabular-nums">
                {{ row.ringkasan.ipsLalu !== null ? formatAngka(row.ringkasan.ipsLalu, 2) : '—' }}
              </TableCell>
              <TableCell class="text-right tabular-nums">
                <span :class="row.sks > row.ringkasan.maksSks && 'font-semibold text-destructive'">{{ row.sks || '—' }}</span>
                <span class="text-xs text-muted-foreground"> / {{ row.ringkasan.maksSks }}</span>
              </TableCell>
              <TableCell>
                <div class="flex items-center gap-1.5">
                  <KrsStatusBadge :status="row.status" />
                  <TriangleAlert v-if="row.adaMasalah && row.status === 'diajukan'" class="size-4 text-destructive" aria-label="Ada masalah pada KRS" />
                </div>
              </TableCell>
              <TableCell class="pr-4 text-muted-foreground">
                {{ waktu(row.diajukanPada) }}
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
        <p v-if="!rows.length" class="px-4 py-12 text-center text-sm text-muted-foreground">
          {{ tab === 'diajukan' ? 'Tidak ada KRS yang menunggu persetujuan.' : 'Tidak ada data.' }}
        </p>
      </div>
    </div>

    <!-- Detail KRS mahasiswa -->
    <Sheet v-model:open="open">
      <SheetContent class="w-full gap-0 p-0 data-[side=right]:sm:max-w-2xl">
        <SheetHeader class="border-b p-5">
          <SheetTitle>{{ aktif?.ringkasan.nama }}</SheetTitle>
          <SheetDescription>{{ aktif?.ringkasan.nim }} · {{ aktif?.ringkasan.prodi }} · Semester {{ aktif?.ringkasan.semesterKe }}</SheetDescription>
        </SheetHeader>
        <div class="flex-1 space-y-5 overflow-y-auto p-5">
          <div v-if="memuat" class="space-y-2">
            <Skeleton v-for="i in 5" :key="i" class="h-10" />
          </div>
          <template v-else-if="detail">
            <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div v-for="(s, i) in [
                { label: 'IPK', value: detail.ringkasan.ipsLalu !== null ? formatAngka(detail.ringkasan.ipk, 2) : '—' },
                { label: 'IPS lalu', value: detail.ringkasan.ipsLalu !== null ? formatAngka(detail.ringkasan.ipsLalu, 2) : '—' },
                { label: 'SKS lulus', value: String(detail.ringkasan.sksLulus) },
                { label: 'SKS diambil', value: `${totalSks(detail.kelasDipilih)} / ${detail.ringkasan.maksSks}` },
              ]" :key="i" class="rounded-lg border p-3"
              >
                <p class="text-xs text-muted-foreground">
                  {{ s.label }}
                </p>
                <p class="mt-0.5 text-lg font-semibold">
                  {{ s.value }}
                </p>
              </div>
            </div>

            <ul v-if="detail.issues.length" class="space-y-1.5 rounded-lg border border-destructive/30 bg-destructive/5 p-3">
              <li v-for="(i, idx) in detail.issues" :key="idx" class="flex gap-1.5 text-sm" :class="i.level === 'error' ? 'text-destructive' : 'text-amber-700'">
                <CircleAlert class="mt-0.5 size-4 shrink-0" /> {{ i.pesan }}
              </li>
            </ul>

            <div>
              <p class="mb-2 text-sm font-medium">
                Mata kuliah diambil ({{ detail.kelasDipilih.length }})
              </p>
              <ul v-if="detail.kelasDipilih.length" class="divide-y rounded-lg border">
                <li v-for="k in detail.kelasDipilih" :key="k.id" class="flex items-start justify-between gap-3 p-3">
                  <div class="min-w-0">
                    <p class="text-sm font-medium">
                      {{ k.namaMk }} <span class="font-normal text-muted-foreground">· Kelas {{ k.nama }}</span>
                    </p>
                    <p class="text-xs text-muted-foreground">
                      {{ k.kodeMk }} · Smt {{ k.semester }} · {{ k.hari ? formatSlot(k) : 'Tanpa tatap muka' }}
                    </p>
                  </div>
                  <span class="shrink-0 text-sm tabular-nums">{{ k.sks }} SKS</span>
                </li>
              </ul>
              <p v-else class="rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">
                Mahasiswa belum memilih mata kuliah.
              </p>
            </div>

            <div v-if="detail.krs?.status === 'diajukan'" class="space-y-1.5">
              <Label for="catatan">Catatan untuk mahasiswa</Label>
              <Textarea id="catatan" v-model="catatan" placeholder="Wajib diisi bila KRS dikembalikan, mis. “Ambil Basis Data di semester ini.”" class="min-h-20" @input="errorCatatan = null" />
              <p v-if="errorCatatan" class="text-xs text-destructive">
                {{ errorCatatan }}
              </p>
            </div>

            <div v-if="detail.krs?.riwayat.length">
              <p class="mb-3 text-sm font-medium">
                Riwayat
              </p>
              <KrsRiwayat :riwayat="detail.krs.riwayat" />
            </div>
          </template>
        </div>
        <SheetFooter v-if="detail?.krs?.status === 'diajukan'" class="flex-row justify-end gap-2 border-t p-4">
          <Button variant="outline" class="text-destructive" :disabled="!!busy" @click="putuskan('ditolak')">
            <Loader2 v-if="busy === 'ditolak'" class="animate-spin" />
            <CircleX v-else /> Kembalikan
          </Button>
          <Button :disabled="!!busy || detail.issues.some(i => i.level === 'error')" @click="putuskan('disetujui')">
            <Loader2 v-if="busy === 'disetujui'" class="animate-spin" />
            <CircleCheck v-else /> Setujui KRS
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  </div>
</template>
