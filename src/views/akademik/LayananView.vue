<script setup lang="ts">
import type { BerkasKp } from '@/types/kp'
import type { KategoriPermohonan, PermohonanView, Syarat } from '@/types/layanan'
import { ChevronRight, CircleAlert, FileText, FlaskConical, Loader2, Printer, Send, Undo2, UserCheck } from '@lucide/vue'
import { computed, onMounted, reactive, ref } from 'vue'
import { toast } from 'vue-sonner'
import BerkasInput from '@/components/akademik/kp/BerkasInput.vue'
import PermohonanBadge from '@/components/akademik/layanan/PermohonanBadge.vue'
import PermohonanDetail from '@/components/akademik/layanan/PermohonanDetail.vue'
import SyaratList from '@/components/akademik/layanan/SyaratList.vue'
import PageHeader from '@/components/akademik/PageHeader.vue'
import PageState from '@/components/akademik/PageState.vue'
import StatusMahasiswaBadge from '@/components/akademik/StatusMahasiswaBadge.vue'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { jenisStatus } from '@/config/akademik/layanan'
import { USE_MOCK } from '@/config/site'
import { formatTanggal } from '@/lib/format'
import { useLayananStore } from '@/stores/layanan'

const store = useLayananStore()
onMounted(() => store.load())
const d = computed(() => store.data)

/** Layanan yang bisa dipilih, disatukan supaya daftar dan formulirnya sama. */
interface Pilihan {
  kategori: KategoriPermohonan
  jenis: string
  nama: string
  keterangan: string
  label: string
  contoh: string
  perluTujuan: boolean
  syarat: Syarat[]
  berkas?: string
  berkasWajib?: boolean
}
const surat = computed<Pilihan[]>(() => (d.value?.surat ?? []).map(s => ({
  kategori: 'surat',
  jenis: s.id,
  nama: s.nama,
  keterangan: s.keterangan,
  label: s.labelKeperluan,
  contoh: s.contohKeperluan,
  perluTujuan: s.perluTujuan,
  syarat: [],
})))
const perubahan = computed<Pilihan[]>(() => (d.value?.perubahanStatus ?? []).map((s) => {
  const a = jenisStatus[s.jenis]
  return { kategori: 'status', jenis: s.jenis, nama: a.label, keterangan: a.deskripsi, label: 'Alasan', contoh: '', perluTujuan: false, syarat: s.syarat, berkas: a.berkas, berkasWajib: a.berkasWajib }
}))
const grup = computed(() => [
  { judul: 'Minta surat', icon: FileText, items: surat.value, kosong: 'Tidak ada surat yang tersedia untuk status Anda.' },
  { judul: 'Perubahan status', icon: UserCheck, items: perubahan.value, kosong: 'Status Anda sudah final.' },
])
const sedangDiproses = (o: Pilihan) => (d.value?.permohonan ?? []).some(p => (p.tahap === 'wali' || p.tahap === 'admin') && p.kategori === o.kategori && (o.kategori === 'status' || p.jenis === o.jenis))

// ----- formulir -----
const formOpen = ref(false)
const pilih = ref<Pilihan | null>(null)
const form = reactive({ keperluan: '', tujuan: '', berkas: undefined as BerkasKp | undefined })
const error = ref<string | null>(null)
const busy = ref(false)
const syaratKurang = computed(() => !!pilih.value?.syarat.some(s => !s.terpenuhi))
function buka(o: Pilihan) {
  pilih.value = o
  Object.assign(form, { keperluan: '', tujuan: '', berkas: undefined })
  error.value = null
  formOpen.value = true
}
async function ajukan() {
  const o = pilih.value!
  busy.value = true
  error.value = null
  try {
    await store.ajukan({ kategori: o.kategori, jenis: o.jenis, ...form })
    formOpen.value = false
    toast.success('Permohonan terkirim.')
  }
  catch (e) {
    error.value = e instanceof Error ? e.message : 'Gagal mengirim permohonan.'
  }
  finally {
    busy.value = false
  }
}

// ----- detail -----
const detailOpen = ref(false)
const aktifId = ref('')
const aktif = computed(() => d.value?.permohonan.find(p => p.id === aktifId.value))
function lihat(p: PermohonanView) {
  aktifId.value = p.id
  detailOpen.value = true
}
async function batalkan() {
  busy.value = true
  try {
    await store.batalkan(aktifId.value)
    toast.success('Permohonan dibatalkan.')
  }
  catch (e) {
    toast.error(e instanceof Error ? e.message : 'Gagal membatalkan.')
  }
  finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="mx-auto max-w-6xl space-y-5 p-4 sm:p-6">
    <PageHeader title="Surat & Permohonan" description="Minta surat atau ajukan perubahan status, lalu pantau prosesnya di sini." />

    <PageState :loading="store.loading && !d" :error="store.error" :ready="!!d" error-title="Gagal memuat layanan" @retry="store.load()">
      <div v-if="d" class="space-y-5">
        <div
          v-if="USE_MOCK && (!d.jendela.buka || d.jendela.demoDibuka)"
          class="flex flex-wrap items-center gap-3 rounded-lg border border-dashed border-amber-500/50 bg-amber-500/5 px-4 py-3 text-sm"
        >
          <FlaskConical class="size-4 shrink-0 text-amber-600" />
          <p class="min-w-0 flex-1 basis-60 text-muted-foreground">
            <span class="font-medium text-foreground">Mode demo.</span> Masa pengajuan cuti di kalender akademik sudah lewat. Aktifkan untuk mencobanya saat presentasi.
          </p>
          <label class="flex items-center gap-2 font-medium">
            <Switch :model-value="d.jendela.demoDibuka" @update:model-value="v => store.setDemoBuka(!!v)" />
            Buka masa pengajuan cuti
          </label>
        </div>

        <div class="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div class="space-y-5">
            <section v-for="g in grup" :key="g.judul" class="overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10">
              <div class="flex flex-wrap items-center gap-2 border-b px-4 py-3">
                <component :is="g.icon" class="size-4 text-muted-foreground" />
                <h2 class="font-medium">
                  {{ g.judul }}
                </h2>
                <span v-if="g.icon === UserCheck" class="ml-auto flex items-center gap-2 text-xs text-muted-foreground">
                  Status Anda <StatusMahasiswaBadge :kode="d.status.kode" :label="d.status.nama" />
                </span>
              </div>
              <p v-if="!g.items.length" class="px-4 py-6 text-sm text-muted-foreground">
                {{ g.kosong }}
              </p>
              <ul v-else class="divide-y">
                <li v-for="o in g.items" :key="o.jenis" class="flex items-center gap-4 px-4 py-3">
                  <div class="min-w-0 flex-1">
                    <p class="text-sm font-medium">
                      {{ o.nama }}
                    </p>
                    <p class="text-xs text-muted-foreground">
                      {{ o.keterangan }}
                    </p>
                  </div>
                  <span v-if="sedangDiproses(o)" class="text-xs text-muted-foreground">Sedang diproses</span>
                  <Button v-else variant="outline" size="sm" :aria-label="`Ajukan ${o.nama}`" @click="buka(o)">
                    Ajukan
                  </Button>
                </li>
              </ul>
            </section>
          </div>

          <section class="overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10">
            <h2 class="border-b px-4 py-3 font-medium">
              Permohonan Anda
            </h2>
            <p v-if="!d.permohonan.length" class="px-4 py-12 text-center text-sm text-muted-foreground">
              Belum ada permohonan.
            </p>
            <ul v-else class="divide-y">
              <li v-for="p in d.permohonan" :key="p.id">
                <button type="button" class="flex w-full flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 text-left outline-none hover:bg-muted/50 focus-visible:bg-muted" @click="lihat(p)">
                  <span class="min-w-0 flex-1 basis-48">
                    <span class="block text-sm font-medium">{{ p.namaJenis }}</span>
                    <span class="block truncate text-xs text-muted-foreground">{{ formatTanggal(p.diajukan.slice(0, 10)) }} · {{ p.keperluan }}</span>
                  </span>
                  <PermohonanBadge :p="p" />
                  <ChevronRight class="hidden size-4 text-muted-foreground sm:block" />
                </button>
              </li>
            </ul>
          </section>
        </div>
      </div>
    </PageState>

    <Dialog v-model:open="formOpen">
      <DialogContent v-if="pilih" class="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{{ pilih.nama }}</DialogTitle>
          <DialogDescription>
            {{ pilih.kategori === 'surat' ? 'Diproses admin. Setelah terbit, surat bisa langsung Anda cetak dari halaman ini.' : `Berlaku untuk ${d?.periode}. Ditinjau dosen wali, lalu diputuskan admin.` }}
          </DialogDescription>
        </DialogHeader>
        <form id="permohonan-form" class="space-y-4" novalidate @submit.prevent="ajukan">
          <Alert v-if="error" variant="destructive" class="border-destructive/30 bg-destructive/5">
            <CircleAlert />
            <AlertDescription>{{ error }}</AlertDescription>
          </Alert>
          <SyaratList v-if="pilih.syarat.length" :syarat="pilih.syarat" />
          <template v-if="!syaratKurang">
            <div v-if="pilih.perluTujuan" class="space-y-1.5">
              <Label for="pm-tujuan">Penerima surat</Label>
              <Input id="pm-tujuan" v-model="form.tujuan" class="h-9" placeholder="mis. Kepala Dinas Kominfo Kota Bandung" />
            </div>
            <div class="space-y-1.5">
              <Label for="pm-keperluan">{{ pilih.label }}</Label>
              <Textarea id="pm-keperluan" v-model="form.keperluan" class="min-h-20" :placeholder="pilih.contoh" />
            </div>
            <BerkasInput v-if="pilih.berkas" v-model="form.berkas" :label="pilih.berkas" :wajib="pilih.berkasWajib" @error="m => (error = m)" />
          </template>
        </form>
        <DialogFooter>
          <Button variant="outline" :disabled="busy" @click="formOpen = false">
            {{ syaratKurang ? 'Tutup' : 'Batal' }}
          </Button>
          <Button v-if="!syaratKurang" type="submit" form="permohonan-form" :disabled="busy">
            <Loader2 v-if="busy" class="animate-spin" /><Send v-else /> Kirim permohonan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <Sheet v-model:open="detailOpen">
      <SheetContent class="gap-0 p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-lg">
        <template v-if="aktif">
          <SheetHeader class="border-b p-5">
            <SheetTitle>{{ aktif.namaJenis }}</SheetTitle>
            <SheetDescription>Diajukan {{ formatTanggal(aktif.diajukan.slice(0, 10)) }}</SheetDescription>
          </SheetHeader>
          <div class="flex-1 space-y-6 overflow-y-auto p-5">
            <div class="flex flex-wrap items-center gap-3">
              <PermohonanBadge :p="aktif" />
              <Button v-if="aktif.surat" size="sm" class="ml-auto" as-child>
                <RouterLink :to="{ name: 'akademik-surat', params: { id: aktif.id } }">
                  <Printer /> Buka surat
                </RouterLink>
              </Button>
              <Button v-else-if="aktif.tahap === 'wali' || aktif.tahap === 'admin'" variant="outline" size="sm" class="ml-auto" :disabled="busy" @click="batalkan">
                <Undo2 /> Batalkan permohonan
              </Button>
            </div>
            <PermohonanDetail :p="aktif" />
          </div>
        </template>
      </SheetContent>
    </Sheet>
  </div>
</template>
