<script setup lang="ts">
import type { KomponenKelas, NilaiKomponen } from '@/types/nilai'
import { ArrowLeft, CircleAlert, CircleCheck, Info, Loader2, Lock, LockOpen, Percent, Save, Send } from '@lucide/vue'
import { useEventListener } from '@vueuse/core'
import { computed, ref, watch } from 'vue'
import { onBeforeRouteLeave, useRoute } from 'vue-router'
import { toast } from 'vue-sonner'
import KpRiwayat from '@/components/akademik/kp/KpRiwayat.vue'
import BobotDialog from '@/components/akademik/nilai/BobotDialog.vue'
import PageHeader from '@/components/akademik/PageHeader.vue'
import PageState from '@/components/akademik/PageState.vue'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'
import { formatAngka, formatRentang } from '@/lib/format'
import { hitungAkhir, komponenDipakai, konversiNilai } from '@/lib/nilai'
import { useNilaiStore } from '@/stores/nilai'

const store = useNilaiStore()
const route = useRoute()
const kelasId = computed(() => String(route.params.kelasId))
watch(kelasId, id => id && store.loadLembar(id), { immediate: true })

const d = computed(() => store.lembar)
const bisaUbah = computed(() => d.value?.sumber === 'dosen' && d.value.status !== 'terbit')

// ----- isi lembar (teks per sel, supaya "78,5" bisa diketik apa adanya) -----
const komponen = ref<KomponenKelas[]>([])
const sel = ref<Record<string, Record<string, string>>>({})
const dirty = ref(false)
const error = ref<string | null>(null)
watch(d, (v) => {
  komponen.value = v?.komponen.map(k => ({ ...k })) ?? []
  sel.value = Object.fromEntries((v?.mahasiswa ?? []).map(m => [m.id, Object.fromEntries((v?.komponen ?? []).map(k => [k.id, m.nilai[k.id] === undefined ? '' : String(m.nilai[k.id]).replace('.', ',')]))]))
  dirty.value = false
  error.value = null
}, { immediate: true })
const kolom = computed(() => komponenDipakai(komponen.value))

/** Angka dari teks sel: undefined = kosong, NaN = tidak valid. */
function baca(teks: string | undefined): number | undefined {
  const t = (teks ?? '').trim().replace(',', '.')
  if (!t)
    return undefined
  const n = /^\d+(?:\.\d{1,2})?$/.test(t) ? Number(t) : Number.NaN
  return n > 100 ? Number.NaN : n
}
const salah = (mhsId: string, kompId: string) => Number.isNaN(baca(sel.value[mhsId]?.[kompId]))
function ubah(mhsId: string, kompId: string, e: Event) {
  sel.value[mhsId]![kompId] = (e.target as HTMLInputElement).value
  dirty.value = true
  error.value = null
}
/** Enter / panah: pindah ke mahasiswa berikutnya pada komponen yang sama. */
function pindah(e: KeyboardEvent, baris: number, kol: number) {
  const el = document.querySelector<HTMLInputElement>(`[data-sel="${baris}-${kol}"]`)
  if (el) {
    e.preventDefault()
    el.focus()
    el.select()
  }
}

const baris = computed(() => (d.value?.mahasiswa ?? []).map((m) => {
  const nilai = Object.fromEntries(komponen.value.map(k => [k.id, baca(sel.value[m.id]?.[k.id])]))
  const adaSalah = Object.values(nilai).some(n => Number.isNaN(n))
  const akhir = adaSalah ? null : hitungAkhir(nilai, komponen.value)
  const hadir = nilai[komponen.value.find(k => k.kode === 'HDR')?.id ?? '']
  return {
    ...m,
    hasil: bisaUbah.value ? (akhir === null ? null : konversiNilai(akhir, d.value!.skala)) : m.hasil,
    kurangHadir: hadir !== undefined && hadir < 75,
  }
}))
const lengkap = computed(() => baris.value.filter(b => b.hasil).length)
const adaSalah = computed(() => baris.value.some(b => kolom.value.some(k => salah(b.id, k.id))))
const rerata = computed(() => {
  const h = baris.value.filter(b => b.hasil)
  return h.length ? h.reduce((s, b) => s + b.hasil!.angka, 0) / h.length : null
})
const sebaran = computed(() => (d.value?.skala ?? []).map(s => ({ huruf: s.huruf, jumlah: baris.value.filter(b => b.hasil?.huruf === s.huruf).length })).filter(s => s.jumlah))

// ----- aksi -----
function input() {
  const nilai: NilaiKomponen = {}
  for (const m of d.value?.mahasiswa ?? []) {
    nilai[m.id] = {}
    for (const k of komponen.value) {
      const n = baca(sel.value[m.id]?.[k.id])
      if (n !== undefined)
        nilai[m.id]![k.id] = n
    }
  }
  return { komponen: komponen.value, nilai }
}
async function kirim(aksi: () => Promise<void>, sukses: string) {
  error.value = null
  if (adaSalah.value) {
    error.value = 'Ada nilai yang tidak valid (ditandai merah). Isi angka 0–100.'
    return false
  }
  try {
    await aksi()
    toast.success(sukses)
    return true
  }
  catch (e) {
    error.value = e instanceof Error ? e.message : 'Gagal menyimpan nilai.'
    return false
  }
}
const simpan = () => kirim(() => store.simpan(kelasId.value, input()), 'Draf nilai tersimpan.')

const bobotOpen = ref(false)
function terapkanBobot(k: KomponenKelas[]) {
  komponen.value = k
  dirty.value = true
}

const terbitOpen = ref(false)
async function terbitkan() {
  await kirim(() => store.terbitkan(kelasId.value, input()), 'Nilai terbit dan sudah tampil di KHS mahasiswa.')
  terbitOpen.value = false
}
const bukaOpen = ref(false)
const alasan = ref('')
async function bukaKembali() {
  await kirim(() => store.bukaKembali(kelasId.value, alasan.value), 'Lembar nilai dibuka kembali untuk koreksi.')
  bukaOpen.value = false
  alasan.value = ''
}

// ----- jangan sampai isian hilang -----
const tinggalkan = () => !dirty.value || window.confirm('Perubahan nilai belum disimpan. Tinggalkan halaman ini?')
onBeforeRouteLeave(tinggalkan)
useEventListener(window, 'beforeunload', (e: BeforeUnloadEvent) => {
  if (dirty.value)
    e.preventDefault()
})
</script>

<template>
  <div class="mx-auto max-w-7xl space-y-5 p-4 sm:p-6">
    <Button variant="ghost" size="sm" class="-ml-2" as-child>
      <RouterLink :to="{ name: 'akademik-input-nilai' }">
        <ArrowLeft /> Semua kelas
      </RouterLink>
    </Button>

    <PageState :loading="store.loading" :error="store.error" :ready="!!d" error-title="Gagal memuat lembar nilai" @retry="store.loadLembar(kelasId)">
      <div v-if="d" class="space-y-5">
        <PageHeader :title="`${d.kelas.namaMk} · Kelas ${d.kelas.nama}`" :description="`${d.kelas.kodeMk} · ${d.kelas.sks} SKS · ${d.kelas.prodi} · ${d.periode}`">
          <template v-if="d.peserta && d.sumber === 'dosen'" #actions>
            <template v-if="bisaUbah">
              <Button variant="outline" :disabled="store.saving" @click="bobotOpen = true">
                <Percent /> Atur bobot
              </Button>
              <Button variant="outline" :disabled="store.saving || !dirty" @click="simpan">
                <Loader2 v-if="store.saving && !terbitOpen" class="animate-spin" /><Save v-else /> Simpan draf
              </Button>
              <Button :disabled="store.saving || !d.jendela.buka || lengkap < d.peserta || adaSalah" @click="terbitOpen = true">
                <Send /> Terbitkan
              </Button>
            </template>
            <Button v-else variant="outline" :disabled="store.saving || !d.jendela.buka" @click="bukaOpen = true">
              <LockOpen /> Koreksi nilai
            </Button>
          </template>
        </PageHeader>

        <!-- Status lembar -->
        <div v-if="d.sumber !== 'dosen'" class="flex items-start gap-3 rounded-lg border border-primary/30 bg-primary/5 px-4 py-3 text-sm">
          <Info class="mt-0.5 size-4 shrink-0 text-primary" />
          <p>Nilai mata kuliah ini diambil otomatis dari modul <span class="font-medium">{{ d.sumber === 'ta' ? 'Tugas Akhir' : 'Kerja Praktek' }}</span> setelah mahasiswa dinyatakan selesai, jadi tidak perlu diisi di sini.</p>
        </div>
        <div v-else-if="d.status === 'terbit'" class="flex items-start gap-3 rounded-lg border border-emerald-500/30 bg-emerald-500/5 px-4 py-3 text-sm">
          <CircleCheck class="mt-0.5 size-4 shrink-0 text-emerald-600" />
          <p>
            <span class="font-medium">Nilai sudah terbit</span> dan tampil di KHS mahasiswa.
            {{ d.jendela.buka ? 'Gunakan “Koreksi nilai” bila ada yang perlu diperbaiki.' : 'Masa input nilai sudah ditutup, koreksi lewat admin prodi.' }}
          </p>
        </div>
        <div v-else-if="!d.jendela.buka && d.peserta" class="flex items-start gap-3 rounded-lg border bg-card px-4 py-3 text-sm text-muted-foreground">
          <Lock class="mt-0.5 size-4 shrink-0" />
          <p>Nilai bisa dicicil dan disimpan sebagai draf. Penerbitan dibuka {{ d.jendela.mulai ? formatRentang(d.jendela.mulai, d.jendela.selesai) : 'setelah jadwalnya ditetapkan' }}.</p>
        </div>

        <Alert v-if="error" variant="destructive" class="border-destructive/30 bg-destructive/5">
          <CircleAlert />
          <AlertDescription>{{ error }}</AlertDescription>
        </Alert>

        <p v-if="!d.peserta" class="rounded-xl border border-dashed px-6 py-14 text-center text-sm text-muted-foreground">
          Belum ada mahasiswa dengan KRS disetujui di kelas ini.
        </p>
        <div v-else class="overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10">
          <div class="flex flex-wrap items-center gap-x-6 gap-y-1 border-b px-4 py-3 text-sm">
            <span><span class="font-semibold">{{ lengkap }}</span> dari {{ d.peserta }} mahasiswa lengkap</span>
            <span v-if="rerata !== null">Rata-rata <span class="font-semibold">{{ formatAngka(rerata, 1) }}</span></span>
            <span v-if="sebaran.length" class="text-muted-foreground">
              <template v-for="(s, i) in sebaran" :key="s.huruf">{{ i ? ' · ' : '' }}<span class="font-medium text-foreground">{{ s.huruf }}</span> {{ s.jumlah }}</template>
            </span>
            <span v-if="dirty" class="font-medium text-amber-700 sm:ml-auto dark:text-amber-400">Perubahan belum disimpan</span>
          </div>
          <Table>
            <TableHeader>
              <TableRow class="bg-muted/40 hover:bg-muted/40">
                <TableHead class="sticky left-0 z-10 bg-muted pl-4">
                  Mahasiswa
                </TableHead>
                <template v-if="d.sumber === 'dosen'">
                  <TableHead v-for="k in kolom" :key="k.id" class="text-center whitespace-nowrap" :title="k.nama">
                    {{ k.nama.length > 12 ? k.kode : k.nama }} <span class="font-normal text-muted-foreground">{{ k.bobot }}%</span>
                  </TableHead>
                </template>
                <TableHead class="text-right whitespace-nowrap">
                  Nilai akhir
                </TableHead>
                <TableHead class="pr-4 text-center">
                  Huruf
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow v-for="(m, i) in baris" :key="m.id">
                <TableCell class="sticky left-0 z-10 max-w-40 bg-card pl-4 sm:max-w-none [tr:hover_&]:bg-muted">
                  <p class="truncate font-medium">
                    {{ m.nama }}
                  </p>
                  <p class="text-xs text-muted-foreground">
                    {{ m.nim }}
                  </p>
                  <p v-if="m.kurangHadir" class="text-xs text-amber-700 dark:text-amber-400">
                    Kehadiran di bawah 75%
                  </p>
                </TableCell>
                <template v-if="d.sumber === 'dosen'">
                  <TableCell v-for="(k, j) in kolom" :key="k.id" class="text-center">
                    <input
                      v-if="bisaUbah"
                      :value="sel[m.id]?.[k.id]"
                      :data-sel="`${i}-${j}`"
                      type="text"
                      inputmode="decimal"
                      autocomplete="off"
                      placeholder="–"
                      :disabled="store.saving"
                      :aria-label="`${k.nama} ${m.nama}`"
                      :aria-invalid="salah(m.id, k.id)"
                      class="h-9 w-16 rounded-md border border-input bg-transparent text-center text-sm tabular-nums outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:bg-destructive/10 aria-invalid:text-destructive"
                      @input="ubah(m.id, k.id, $event)"
                      @focus="($event.target as HTMLInputElement).select()"
                      @keydown.enter="pindah($event, i + 1, j)"
                      @keydown.down="pindah($event, i + 1, j)"
                      @keydown.up="pindah($event, i - 1, j)"
                    >
                    <span v-else class="tabular-nums">{{ sel[m.id]?.[k.id] || '–' }}</span>
                  </TableCell>
                </template>
                <TableCell class="text-right font-medium tabular-nums">
                  {{ m.hasil ? formatAngka(m.hasil.angka, 1) : '–' }}
                </TableCell>
                <TableCell class="pr-4 text-center font-semibold" :class="m.hasil && !m.hasil.lulus && 'text-destructive'">
                  <template v-if="m.hasil">
                    {{ m.hasil.huruf }}
                  </template>
                  <span v-else class="text-xs font-normal text-muted-foreground">{{ d.sumber === 'dosen' ? 'Belum lengkap' : 'Belum selesai' }}</span>
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>

        <div v-if="d.riwayat.length" class="max-w-xl">
          <Card>
            <CardHeader>
              <CardTitle>Riwayat</CardTitle>
            </CardHeader>
            <CardContent>
              <KpRiwayat :riwayat="d.riwayat" />
            </CardContent>
          </Card>
        </div>
      </div>
    </PageState>

    <BobotDialog v-model:open="bobotOpen" :komponen="komponen" @simpan="terapkanBobot" />

    <AlertDialog v-model:open="terbitOpen">
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Terbitkan nilai {{ d?.peserta }} mahasiswa?</AlertDialogTitle>
          <AlertDialogDescription>
            Nilai langsung tampil di KHS dan ikut dihitung ke IPK mahasiswa.
            <template v-if="baris.some(b => b.hasil && !b.hasil.lulus)">
              {{ baris.filter(b => b.hasil && !b.hasil.lulus).length }} mahasiswa dinyatakan tidak lulus.
            </template>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel :disabled="store.saving">
            Batal
          </AlertDialogCancel>
          <Button :disabled="store.saving" @click="terbitkan">
            <Loader2 v-if="store.saving" class="animate-spin" /> Terbitkan nilai
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>

    <AlertDialog v-model:open="bukaOpen">
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Koreksi nilai yang sudah terbit?</AlertDialogTitle>
          <AlertDialogDescription>Nilai kelas ini ditarik dari KHS mahasiswa sampai Anda menerbitkannya lagi. Alasannya tercatat di riwayat.</AlertDialogDescription>
        </AlertDialogHeader>
        <div class="space-y-1.5">
          <Label for="alasan-koreksi">Alasan koreksi</Label>
          <Textarea id="alasan-koreksi" v-model="alasan" class="min-h-16" />
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel :disabled="store.saving">
            Batal
          </AlertDialogCancel>
          <Button :disabled="store.saving || !alasan.trim()" @click="bukaKembali">
            <Loader2 v-if="store.saving" class="animate-spin" /> Buka untuk koreksi
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>
</template>
