<script setup lang="ts">
import type { TaHasilUjian, TaTahap, TaView } from '@/types/ta'
import { CalendarCheck, CircleAlert, CircleCheck, CircleX, Loader2, Search, Settings2 } from '@lucide/vue'
import { computed, onMounted, reactive, ref } from 'vue'
import { toast } from 'vue-sonner'
import KpRiwayat from '@/components/akademik/kp/KpRiwayat.vue'
import KpStatusBadge from '@/components/akademik/kp/KpStatusBadge.vue'
import PageHeader from '@/components/akademik/PageHeader.vue'
import PageState from '@/components/akademik/PageState.vue'
import PilihDosen from '@/components/akademik/ta/PilihDosen.vue'
import TaLogbook from '@/components/akademik/ta/TaLogbook.vue'
import TaRingkasan from '@/components/akademik/ta/TaRingkasan.vue'
import TahapStepper from '@/components/akademik/TahapStepper.vue'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Textarea } from '@/components/ui/textarea'
import { formatTanggal, tanggalLokal } from '@/lib/format'
import { useMasterDataStore } from '@/stores/masterData'
import { useTaAdminStore } from '@/stores/ta'

const store = useTaAdminStore()
const master = useMasterDataStore()
onMounted(() => Promise.all([store.load(), ...['dosen', 'ruang', 'prodi'].map(k => master.ensure(k))]))
const today = tanggalLokal()

type Filter = 'tindakan' | TaTahap | 'semua'
const filterList: { key: Filter, label: string }[] = [
  { key: 'tindakan', label: 'Perlu tindakan' },
  { key: 'pengajuan', label: 'Pengajuan' },
  { key: 'proposal', label: 'Proposal' },
  { key: 'hasil', label: 'Seminar hasil' },
  { key: 'akhir', label: 'Ujian akhir' },
  { key: 'dokumen-final', label: 'Dokumen final' },
  { key: 'selesai', label: 'Selesai' },
  { key: 'semua', label: 'Semua' },
]
const filter = ref<Filter>('tindakan')
const cari = ref('')
const items = computed(() => store.items ?? [])
const cocok = (t: TaView, f: Filter) => f === 'semua' || (f === 'tindakan' ? t.menunggu === 'admin' : t.tahap === f)
const hitung = (f: Filter) => items.value.filter(t => cocok(t, f)).length
const daftar = computed(() => {
  const q = cari.value.toLowerCase().trim()
  return items.value.filter(t => cocok(t, filter.value) && (!q || `${t.mahasiswa.nim} ${t.mahasiswa.nama} ${t.pengajuan.judul} ${t.pembimbing.map(p => p.nama).join(' ')}`.toLowerCase().includes(q)))
})

// ----- detail -----
const open = ref(false)
const aktifId = ref<string | null>(null)
const aktif = computed(() => items.value.find(t => t.id === aktifId.value) ?? null)
const ujian = computed(() => aktif.value?.ujian.find(u => u.jenis === aktif.value?.tahap) ?? null)
const error = ref<string | null>(null)
const busy = ref<string | null>(null)

const keputusan = reactive({ pembimbingIds: [] as string[], catatan: '' })
const jadwal = reactive({ tanggal: '', mulai: '09:00', selesai: '10:30', ruangId: '', pengujiIds: [] as string[] })
const hasil = reactive({ hasil: 'lulus' as TaHasilUjian, nilai: '' as string | number, catatan: '' })
const catatanDokumen = ref('')
const pilihanHasil: { value: TaHasilUjian, label: string }[] = [
  { value: 'lulus', label: 'Lulus' },
  { value: 'lulus-revisi', label: 'Lulus dengan revisi' },
  { value: 'tidak-lulus', label: 'Tidak lulus (mengulang)' },
]

function buka(t: TaView) {
  aktifId.value = t.id
  error.value = null
  Object.assign(keputusan, { pembimbingIds: [...t.pengajuan.pembimbingIds], catatan: '' })
  const j = t.ujian.find(u => u.jenis === t.tahap)?.jadwal
  Object.assign(jadwal, { tanggal: '', mulai: '09:00', selesai: '10:30', ruangId: '', ...j, pengujiIds: [...(j?.pengujiIds ?? [])] })
  Object.assign(hasil, { hasil: 'lulus', nilai: '', catatan: '' })
  catatanDokumen.value = ''
  open.value = true
}

/** Dosen aktif di fakultas mahasiswa (sama dengan aturan di service). */
const kandidat = computed(() => {
  const prodi = new Set((master.cache.prodi ?? []).filter(p => p.fakultasId === aktif.value?.mahasiswa.fakultasId).map(p => p.id))
  return (master.cache.dosen ?? []).filter(d => d.status === 'Aktif' && prodi.has(String(d.prodiId))).map(d => ({ id: d.id, nama: String(d.nama) }))
})
const calonPenguji = computed(() => kandidat.value.filter(d => !aktif.value?.pembimbingIds.includes(d.id)))
const ruangUjian = computed(() => (master.cache.ruang ?? []).filter(r => r.kondisi !== 'Perbaikan' && (r.jenis === 'Ruang Seminar' || r.jenis === 'Kelas')))
function togglePenguji(id: string, on: boolean | 'indeterminate') {
  jadwal.pengujiIds = on === true ? [...jadwal.pengujiIds, id] : jadwal.pengujiIds.filter(x => x !== id)
}

async function aksi(key: string, fn: () => Promise<void>, sukses: string) {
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
const putuskan = (setuju: boolean) => aksi(setuju ? 'aju-ok' : 'aju-no', () => store.putuskanPengajuan(aktifId.value!, { setuju, pembimbingIds: [...keputusan.pembimbingIds], catatan: keputusan.catatan }), setuju ? 'Judul disetujui dan pembimbing ditetapkan.' : 'Pengajuan dikembalikan ke mahasiswa.')
const simpanJadwal = () => aksi('jadwal', () => store.jadwalkan(aktifId.value!, { ...jadwal, pengujiIds: [...jadwal.pengujiIds] }), 'Jadwal ujian tersimpan.')
const simpanHasil = () => aksi('hasil', () => store.inputHasil(aktifId.value!, { hasil: hasil.hasil, nilai: Number(hasil.nilai), catatan: hasil.catatan }), 'Hasil ujian tersimpan.')
const verifikasi = (setuju: boolean) => aksi(setuju ? 'dok-ok' : 'dok-no', () => store.verifikasiDokumen(aktifId.value!, setuju, catatanDokumen.value), setuju ? 'Tugas akhir dinyatakan selesai.' : 'Permintaan revisi terkirim.')
</script>

<template>
  <div class="mx-auto max-w-7xl space-y-5 p-4 sm:p-6">
    <PageHeader title="Tugas Akhir" description="Setujui judul, tetapkan pembimbing, jadwalkan ujian, input hasil, dan verifikasi dokumen final.">
      <template #actions>
        <Button variant="outline" as-child>
          <RouterLink :to="{ name: 'akademik-master-entity', params: { entity: 'pengaturan-ta' } }">
            <Settings2 /> Pengaturan
          </RouterLink>
        </Button>
      </template>
    </PageHeader>

    <PageState :loading="store.loading" :error="store.error" :ready="!!store.items" error-title="Gagal memuat data tugas akhir" @retry="store.load()">
      <div class="overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10">
        <div class="flex flex-wrap items-center gap-2 border-b p-3">
          <div class="flex flex-wrap gap-1.5" role="group" aria-label="Saring menurut tahap">
            <Button v-for="f in filterList" :key="f.key" size="sm" :variant="filter === f.key ? 'default' : 'outline'" :aria-pressed="filter === f.key" @click="filter = f.key">
              {{ f.label }} <span class="tabular-nums opacity-70">{{ hitung(f.key) }}</span>
            </Button>
          </div>
          <div class="relative ml-auto w-full sm:w-64">
            <Search class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              v-model="cari"
              type="search"
              placeholder="Cari mahasiswa, judul, dosen…"
              class="h-9 w-full rounded-lg border border-input bg-transparent pr-3 pl-8 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            >
          </div>
        </div>
        <ul class="divide-y">
          <li v-for="t in daftar" :key="t.id">
            <button
              type="button"
              class="grid w-full gap-x-6 gap-y-2 px-4 py-3 text-left text-sm outline-none hover:bg-muted/50 focus-visible:bg-muted md:grid-cols-[13rem_minmax(0,1fr)_18rem] md:items-center"
              @click="buka(t)"
            >
              <span>
                <span class="block font-medium">{{ t.mahasiswa.nama }}</span>
                <span class="block text-xs text-muted-foreground">{{ t.mahasiswa.nim }} · {{ t.mahasiswa.prodi }}</span>
              </span>
              <span class="min-w-0">
                <span class="line-clamp-2">{{ t.pengajuan.judul }}</span>
                <span class="mt-0.5 block text-xs text-muted-foreground">{{ t.pembimbing.map(p => p.nama).join(' · ') }}</span>
              </span>
              <span><KpStatusBadge :kp="t" untuk="admin" /></span>
            </button>
          </li>
        </ul>
        <p v-if="!daftar.length" class="px-4 py-12 text-center text-sm text-muted-foreground">
          {{ filter === 'tindakan' && !cari ? 'Tidak ada tugas akhir yang menunggu tindakan admin.' : 'Tidak ada data.' }}
        </p>
      </div>
    </PageState>

    <Sheet v-model:open="open">
      <SheetContent class="gap-0 p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-2xl">
        <template v-if="aktif && store.pengaturan">
          <SheetHeader class="border-b p-5">
            <SheetTitle>{{ aktif.mahasiswa.nama }}</SheetTitle>
            <SheetDescription>{{ aktif.mahasiswa.nim }} · {{ aktif.mahasiswa.prodi }} ({{ aktif.mahasiswa.jenjang }}) · {{ aktif.ringkasStatus }}</SheetDescription>
          </SheetHeader>
          <div class="flex-1 space-y-6 overflow-y-auto p-5">
            <TahapStepper :langkah="aktif.langkah" :aktif="aktif.tahap" />

            <Alert v-if="error" variant="destructive" class="border-destructive/30 bg-destructive/5">
              <CircleAlert />
              <AlertDescription>{{ error }}</AlertDescription>
            </Alert>

            <!-- Persetujuan judul -->
            <section v-if="aktif.tahap === 'pengajuan' && aktif.pengajuan.status === 'diajukan'" class="space-y-4 rounded-lg border border-amber-500/40 bg-amber-500/5 p-4">
              <div>
                <p class="font-medium">
                  Persetujuan judul
                </p>
                <p class="text-sm text-muted-foreground">
                  Semester {{ aktif.mahasiswa.semesterKe }} · {{ aktif.mahasiswa.sksLulus }} SKS lulus · IPK {{ aktif.mahasiswa.ipk.toFixed(2).replace('.', ',') }}
                </p>
              </div>
              <PilihDosen v-model="keputusan.pembimbingIds" :min="store.pengaturan.minPembimbing" :dosen="kandidat" label="Pembimbing" :disabled="!!busy" />
              <div class="space-y-1.5">
                <Label for="ta-cat">Catatan (wajib bila dikembalikan)</Label>
                <Textarea id="ta-cat" v-model="keputusan.catatan" class="min-h-16 bg-card" />
              </div>
              <div class="flex flex-wrap justify-end gap-2">
                <Button variant="outline" class="text-destructive" :disabled="!!busy" @click="putuskan(false)">
                  <Loader2 v-if="busy === 'aju-no'" class="animate-spin" /><CircleX v-else /> Kembalikan
                </Button>
                <Button :disabled="!!busy" @click="putuskan(true)">
                  <Loader2 v-if="busy === 'aju-ok'" class="animate-spin" /><CircleCheck v-else /> Setujui judul & pembimbing
                </Button>
              </div>
            </section>

            <!-- Hasil ujian -->
            <section v-if="ujian?.status === 'dijadwalkan'" class="space-y-4 rounded-lg border border-amber-500/40 bg-amber-500/5 p-4">
              <div>
                <p class="font-medium">
                  Hasil {{ ujian.label }}
                </p>
                <p class="text-sm text-muted-foreground">
                  {{ formatTanggal(ujian.jadwal!.tanggal, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) }}, {{ ujian.jadwal!.mulai }}–{{ ujian.jadwal!.selesai }} · Ruang {{ ujian.ruang }}. Isi dari berita acara ujian.
                </p>
              </div>
              <div class="grid gap-3 sm:grid-cols-[1fr_8rem]">
                <div class="space-y-1.5">
                  <Label for="hs">Keputusan</Label>
                  <Select v-model="hasil.hasil">
                    <SelectTrigger id="hs" class="h-9 w-full bg-card">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem v-for="p in pilihanHasil" :key="p.value" :value="p.value">
                        {{ p.label }}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div class="space-y-1.5">
                  <Label for="hs-nilai">Nilai (0–100)</Label>
                  <Input id="hs-nilai" v-model="hasil.nilai" type="number" min="0" max="100" class="h-9 bg-card" />
                </div>
              </div>
              <div class="space-y-1.5">
                <Label for="hs-cat">Catatan penguji{{ hasil.hasil === 'lulus' ? ' (opsional)' : ' (wajib)' }}</Label>
                <Textarea id="hs-cat" v-model="hasil.catatan" class="min-h-16 bg-card" />
              </div>
              <div class="flex justify-end">
                <Button :disabled="!!busy || hasil.nilai === ''" @click="simpanHasil">
                  <Loader2 v-if="busy === 'hasil'" class="animate-spin" /> Simpan hasil
                </Button>
              </div>
            </section>

            <!-- Jadwal ujian -->
            <section v-if="ujian && (ujian.status === 'menunggu-jadwal' || ujian.status === 'dijadwalkan')" class="space-y-4 rounded-lg border p-4" :class="ujian.status === 'menunggu-jadwal' && 'border-amber-500/40 bg-amber-500/5'">
              <p class="font-medium">
                {{ ujian.status === 'dijadwalkan' ? 'Ubah jadwal' : 'Jadwalkan' }} {{ ujian.label }}
              </p>
              <div class="grid gap-3 sm:grid-cols-3">
                <div class="space-y-1.5">
                  <Label for="uj-tgl">Tanggal</Label>
                  <Input id="uj-tgl" v-model="jadwal.tanggal" type="date" :min="today" class="h-9 bg-card" />
                </div>
                <div class="space-y-1.5">
                  <Label for="uj-mulai">Mulai</Label>
                  <Input id="uj-mulai" v-model="jadwal.mulai" type="time" class="h-9 bg-card" />
                </div>
                <div class="space-y-1.5">
                  <Label for="uj-selesai">Selesai</Label>
                  <Input id="uj-selesai" v-model="jadwal.selesai" type="time" class="h-9 bg-card" />
                </div>
              </div>
              <div class="space-y-1.5">
                <Label for="uj-ruang">Ruang</Label>
                <Select v-model="jadwal.ruangId">
                  <SelectTrigger id="uj-ruang" class="h-9 w-full bg-card">
                    <SelectValue placeholder="Pilih ruang" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem v-for="r in ruangUjian" :key="r.id" :value="r.id">
                      {{ r.kode }} · {{ r.nama }} ({{ r.kapasitas }} kursi)
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div class="space-y-1.5">
                <p class="text-sm font-medium">
                  Dosen penguji <span class="font-normal text-muted-foreground">({{ jadwal.pengujiIds.length }} dipilih, minimal {{ store.pengaturan.minPenguji }})</span>
                </p>
                <div class="grid gap-1 rounded-lg border bg-card p-2 sm:grid-cols-2">
                  <label v-for="d in calonPenguji" :key="d.id" class="flex min-w-0 cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-muted">
                    <Checkbox :model-value="jadwal.pengujiIds.includes(d.id)" @update:model-value="v => togglePenguji(d.id, v)" />
                    <span class="truncate">{{ d.nama }}</span>
                  </label>
                </div>
                <p class="text-xs text-muted-foreground">
                  Jadwal ditolak bila ruang, penguji, atau pembimbing bentrok dengan ujian lain atau jadwal kuliah.
                </p>
              </div>
              <div class="flex justify-end">
                <Button :variant="ujian.status === 'dijadwalkan' ? 'outline' : 'default'" :disabled="!!busy" @click="simpanJadwal">
                  <Loader2 v-if="busy === 'jadwal'" class="animate-spin" /><CalendarCheck v-else />
                  {{ ujian.status === 'dijadwalkan' ? 'Ubah jadwal' : 'Simpan jadwal' }}
                </Button>
              </div>
            </section>

            <!-- Verifikasi dokumen final -->
            <section v-if="aktif.tahap === 'dokumen-final' && aktif.dokumenFinal.status === 'diajukan'" class="space-y-3 rounded-lg border border-amber-500/40 bg-amber-500/5 p-4">
              <p class="font-medium">
                Verifikasi dokumen final
              </p>
              <ul class="space-y-1 text-sm">
                <li v-for="d in aktif.dokumenWajib" :key="d.id" class="flex items-center gap-2">
                  <CircleCheck v-if="aktif.dokumenFinal.berkas[d.id]" class="size-4 shrink-0 text-emerald-600" />
                  <CircleX v-else class="size-4 shrink-0 text-muted-foreground" />
                  <span class="truncate">{{ d.nama }}<span class="text-muted-foreground"> · {{ aktif.dokumenFinal.berkas[d.id]?.nama ?? 'tidak dilampirkan (opsional)' }}</span></span>
                </li>
              </ul>
              <div class="space-y-1.5">
                <Label for="ta-cat-dok">Catatan (wajib bila minta revisi)</Label>
                <Textarea id="ta-cat-dok" v-model="catatanDokumen" class="min-h-16 bg-card" />
              </div>
              <div class="flex flex-wrap justify-end gap-2">
                <Button variant="outline" class="text-destructive" :disabled="!!busy" @click="verifikasi(false)">
                  <Loader2 v-if="busy === 'dok-no'" class="animate-spin" /><CircleX v-else /> Minta revisi
                </Button>
                <Button :disabled="!!busy" @click="verifikasi(true)">
                  <Loader2 v-if="busy === 'dok-ok'" class="animate-spin" /><CircleCheck v-else /> Verifikasi & selesaikan
                </Button>
              </div>
            </section>

            <section>
              <p class="mb-3 font-medium">
                Rincian penelitian
              </p>
              <TaRingkasan :ta="aktif" />
            </section>
            <section v-if="aktif.tahap !== 'pengajuan'">
              <p class="mb-3 font-medium">
                Bimbingan
              </p>
              <TaLogbook :ta="aktif" />
            </section>
            <section>
              <p class="mb-3 font-medium">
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
