<script setup lang="ts">
import type { BerkasKp } from '@/types/kp'
import type { TaLogbook as TaLogbookEntry, TaPengajuanInput } from '@/types/ta'
import { CircleAlert, CircleCheck, CircleX, Hourglass, Info, Loader2, Pencil, Plus, Send } from '@lucide/vue'
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { toast } from 'vue-sonner'
import MeterBar from '@/components/akademik/charts/MeterBar.vue'
import BerkasInput from '@/components/akademik/kp/BerkasInput.vue'
import KpRiwayat from '@/components/akademik/kp/KpRiwayat.vue'
import PageHeader from '@/components/akademik/PageHeader.vue'
import PageState from '@/components/akademik/PageState.vue'
import PilihDosen from '@/components/akademik/ta/PilihDosen.vue'
import TaLogbook from '@/components/akademik/ta/TaLogbook.vue'
import TaRingkasan from '@/components/akademik/ta/TaRingkasan.vue'
import TahapStepper from '@/components/akademik/TahapStepper.vue'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { formatTanggal, tanggalLokal } from '@/lib/format'
import { useTaStore } from '@/stores/ta'

const store = useTaStore()
onMounted(() => store.load())

const d = computed(() => store.data)
const ta = computed(() => d.value?.ta ?? null)
const today = tanggalLokal()

/** Jalankan aksi; pesan gagal masuk ke `error` milik form yang bersangkutan. */
async function kirim(error: { value: string | null }, aksi: () => Promise<void>, sukses: string) {
  error.value = null
  try {
    await aksi()
    toast.success(sukses)
    return true
  }
  catch (e) {
    error.value = e instanceof Error ? e.message : 'Gagal menyimpan.'
    return false
  }
}

// ======================== 1. PENGAJUAN JUDUL ========================
const bisaIsiPengajuan = computed(() => !ta.value || (ta.value.tahap === 'pengajuan' && ta.value.pengajuan.status !== 'diajukan'))
const form = reactive<TaPengajuanInput>({ judul: '', latarBelakang: '', deskripsi: '', pembimbingIds: [] })
const formError = ref<string | null>(null)
watch(ta, (t) => {
  if (t)
    Object.assign(form, { judul: t.pengajuan.judul, latarBelakang: t.pengajuan.latarBelakang, deskripsi: t.pengajuan.deskripsi, pembimbingIds: [...t.pengajuan.pembimbingIds] })
}, { immediate: true })
watch(form, () => {
  formError.value = null
})
const simpanPengajuan = (ajukan: boolean) => kirim(formError, () => store.simpanPengajuan({ ...form, pembimbingIds: [...form.pembimbingIds] }, ajukan), ajukan ? 'Pengajuan judul terkirim ke admin/TU.' : 'Draf pengajuan tersimpan.')

// ======================== 2. BIMBINGAN & UJIAN ========================
const ujian = computed(() => ta.value?.ujian.find(u => u.jenis === ta.value?.tahap) ?? null)
/** Sebelum mendaftar (atau setelah dikembalikan / tidak lulus) */
const sebelumDaftar = computed(() => !!ujian.value && ['belum', 'dikembalikan', 'mengulang'].includes(ujian.value.status))
const cukupBimbingan = computed(() => !!ujian.value && ujian.value.bimbinganDisetujui >= ujian.value.minimalBimbingan)

const logOpen = ref(false)
const logEdit = ref<TaLogbookEntry | null>(null)
const logForm = reactive({ tanggal: today, topik: '', uraian: '', pembimbingId: '' })
const logError = ref<string | null>(null)
function bukaLog(entry?: TaLogbookEntry) {
  logEdit.value = entry ?? null
  Object.assign(logForm, entry
    ? { tanggal: entry.tanggal, topik: entry.topik, uraian: entry.uraian, pembimbingId: entry.pembimbingId }
    : { tanggal: today, topik: '', uraian: '', pembimbingId: '' })
  logError.value = null
  logOpen.value = true
}
async function simpanLog() {
  if (await kirim(logError, () => store.simpanLogbook({ ...logForm }, logEdit.value?.id), 'Catatan bimbingan terkirim ke pembimbing.'))
    logOpen.value = false
}

const naskah = ref<BerkasKp>()
const daftarError = ref<string | null>(null)
watch(() => ta.value?.tahap, () => {
  naskah.value = undefined
  daftarError.value = null
})
const daftarUjian = () => kirim(daftarError, () => store.daftarUjian(naskah.value), 'Pendaftaran terkirim ke semua pembimbing.')

// ======================== 3. DOKUMEN FINAL ========================
const dokumen = reactive<Record<string, BerkasKp | undefined>>({})
watch(ta, t => t?.dokumenWajib.forEach(x => dokumen[x.id] = t.dokumenFinal.berkas[x.id]), { immediate: true })
const bisaUnggahFinal = computed(() => ta.value?.tahap === 'dokumen-final' && ta.value.dokumenFinal.status !== 'diajukan')
const finalError = ref<string | null>(null)
function simpanFinal(ajukan: boolean) {
  const berkas = Object.fromEntries(Object.entries(dokumen).filter(([, v]) => !!v)) as Record<string, BerkasKp>
  return kirim(finalError, () => store.simpanDokumenFinal(berkas, ajukan), ajukan ? 'Dokumen final terkirim untuk diverifikasi.' : 'Dokumen tersimpan.')
}

// ======================== arahan langkah berikutnya ========================
type Arahan = { tone: 'info' | 'wait' | 'ok' | 'error', judul: string, isi: string }
const arahan = computed((): Arahan => {
  const t = ta.value
  const u = ujian.value
  if (!t)
    return { tone: 'info', judul: 'Mulai dengan mengajukan judul', isi: `Isi judul, latar belakang, dan deskripsi penelitian, lalu pilih minimal ${d.value?.pengaturan.minPembimbing} dosen pembimbing.` }
  if (t.tahap === 'pengajuan') {
    if (t.pengajuan.status === 'diajukan')
      return { tone: 'wait', judul: 'Judul sedang diperiksa', isi: 'Admin/TU akan memeriksa judul dan menetapkan dosen pembimbing Anda.' }
    if (t.pengajuan.status === 'ditolak')
      return { tone: 'error', judul: 'Pengajuan dikembalikan', isi: t.pengajuan.catatanAdmin ?? 'Perbaiki lalu ajukan kembali.' }
    return { tone: 'info', judul: 'Draf pengajuan', isi: 'Lengkapi data lalu ajukan ke admin/TU.' }
  }
  if (u) {
    switch (u.status) {
      case 'menunggu-pembimbing': return { tone: 'wait', judul: `Pendaftaran ${u.label} menunggu pembimbing`, isi: `Belum menyetujui: ${u.namaPersetujuan.filter(p => p.status === 'menunggu').map(p => p.nama).join('; ')}.` }
      case 'menunggu-jadwal': return { tone: 'wait', judul: `Menunggu jadwal ${u.label}`, isi: 'Semua pembimbing sudah setuju. Admin/TU akan menetapkan tanggal, ruang, dan penguji.' }
      case 'dijadwalkan': return { tone: 'ok', judul: `${u.label} sudah dijadwalkan`, isi: `${formatTanggal(u.jadwal!.tanggal, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}, ${u.jadwal!.mulai}–${u.jadwal!.selesai} di ruang ${u.ruang}.` }
      case 'dikembalikan': return { tone: 'error', judul: `Pendaftaran ${u.label} dikembalikan`, isi: u.namaPersetujuan.filter(p => p.status === 'dikembalikan').map(p => `${p.nama}: ${p.catatan}`).join(' ') }
      case 'mengulang': return { tone: 'error', judul: `Belum lulus ${u.label}`, isi: `${u.catatan ?? ''} Perbaiki naskah, lalu daftar kembali.` }
    }
    return cukupBimbingan.value
      ? { tone: 'ok', judul: `Siap mendaftar ${u.label}`, isi: 'Bimbingan sudah cukup. Unggah naskah untuk mendaftar.' }
      : { tone: 'info', judul: `Bimbingan ${u.bimbinganDisetujui} dari minimal ${u.minimalBimbingan} sebelum ${u.label}`, isi: 'Catat setiap bimbingan. Pembimbing yang Anda temui akan menyetujuinya.' }
  }
  if (t.tahap === 'dokumen-final') {
    if (t.dokumenFinal.status === 'diajukan')
      return { tone: 'wait', judul: 'Dokumen final sedang diverifikasi', isi: 'Admin/TU akan memeriksa kelengkapan dokumen Anda.' }
    if (t.dokumenFinal.status === 'revisi')
      return { tone: 'error', judul: 'Dokumen final perlu revisi', isi: t.dokumenFinal.catatanAdmin ?? '' }
    return { tone: 'info', judul: 'Semua ujian lulus', isi: 'Unggah dokumen final dari setiap ujian untuk menyelesaikan tugas akhir.' }
  }
  return { tone: 'ok', judul: `${t.karya} selesai`, isi: `Nilai akhir ${t.nilaiAkhir?.huruf} (${t.nilaiAkhir?.angka}). Selamat!` }
})
const tone = {
  info: { icon: Info, cls: 'border-primary/30 bg-primary/5', ic: 'text-primary' },
  wait: { icon: Hourglass, cls: 'border-amber-500/30 bg-amber-500/5', ic: 'text-amber-600' },
  ok: { icon: CircleCheck, cls: 'border-emerald-500/30 bg-emerald-500/5', ic: 'text-emerald-600' },
  error: { icon: CircleX, cls: 'border-destructive/30 bg-destructive/5', ic: 'text-destructive' },
} as const

const langkah = computed(() => ta.value?.langkah ?? [
  { key: 'pengajuan', label: 'Pengajuan' },
  { key: 'proposal', label: 'Ujian Proposal' },
  { key: 'hasil', label: 'Seminar Hasil' },
  { key: 'akhir', label: `Ujian ${d.value?.karya}` },
  { key: 'dokumen-final', label: 'Dokumen Final' },
])
</script>

<template>
  <div class="mx-auto max-w-7xl space-y-5 p-4 sm:p-6">
    <PageHeader title="Tugas Akhir" :description="`Pengajuan judul, bimbingan, ujian, dan dokumen final ${d?.karya.toLowerCase() ?? 'tugas akhir'} Anda.`" />

    <PageState :loading="store.loading" :error="store.error" :ready="!!d" error-title="Gagal memuat tugas akhir" @retry="store.load()">
      <template v-if="d">
        <Card>
          <CardContent class="space-y-5">
            <TahapStepper :langkah="langkah" :aktif="ta?.tahap ?? 'pengajuan'" />
            <div class="flex items-start gap-3 rounded-lg border px-4 py-3" :class="tone[arahan.tone].cls">
              <component :is="tone[arahan.tone].icon" class="mt-0.5 size-5 shrink-0" :class="tone[arahan.tone].ic" />
              <div class="min-w-0">
                <p class="font-medium">
                  {{ arahan.judul }}
                </p>
                <p class="text-sm text-muted-foreground">
                  {{ arahan.isi }}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <div class="mt-5 grid items-start gap-5" :class="ta && 'lg:grid-cols-[minmax(0,1fr)_340px]'">
          <div class="min-w-0 space-y-5">
            <!-- ============ PENGAJUAN JUDUL ============ -->
            <Card v-if="bisaIsiPengajuan">
              <CardHeader>
                <CardTitle>Pengajuan judul {{ d.karya.toLowerCase() }}</CardTitle>
                <CardDescription>Diperiksa admin/TU, yang juga menetapkan dosen pembimbing Anda.</CardDescription>
              </CardHeader>
              <CardContent class="space-y-5">
                <div class="space-y-1.5">
                  <Label for="ta-judul">Judul penelitian</Label>
                  <Textarea id="ta-judul" v-model="form.judul" class="min-h-16" placeholder="mis. Deteksi Penyakit Daun Padi Menggunakan Convolutional Neural Network" />
                </div>
                <div class="space-y-1.5">
                  <Label for="ta-latar">Latar belakang</Label>
                  <Textarea id="ta-latar" v-model="form.latarBelakang" class="min-h-32" placeholder="Masalah yang ingin diselesaikan dan mengapa penting." />
                </div>
                <div class="space-y-1.5">
                  <Label for="ta-desk">Deskripsi penelitian</Label>
                  <Textarea id="ta-desk" v-model="form.deskripsi" class="min-h-32" placeholder="Tujuan, metode, data, dan keluaran yang direncanakan." />
                </div>
                <div class="space-y-3 rounded-lg border p-4">
                  <div>
                    <p class="text-sm font-medium">
                      Dosen pembimbing
                    </p>
                    <p class="text-xs text-muted-foreground">
                      Pilih minimal {{ d.pengaturan.minPembimbing }} dosen aktif di fakultas Anda.
                    </p>
                  </div>
                  <PilihDosen v-model="form.pembimbingIds" :min="d.pengaturan.minPembimbing" :dosen="d.dosen" label="Pembimbing" :disabled="store.saving" />
                </div>
                <Alert v-if="formError" variant="destructive" class="border-destructive/30 bg-destructive/5">
                  <CircleAlert />
                  <AlertDescription>{{ formError }}</AlertDescription>
                </Alert>
                <div class="flex flex-wrap justify-end gap-2">
                  <Button variant="outline" :disabled="store.saving" @click="simpanPengajuan(false)">
                    Simpan draf
                  </Button>
                  <Button :disabled="store.saving" @click="simpanPengajuan(true)">
                    <Loader2 v-if="store.saving" class="animate-spin" />
                    <Send v-else /> Ajukan judul
                  </Button>
                </div>
              </CardContent>
            </Card>

            <!-- ============ DAFTAR UJIAN ============ -->
            <Card v-if="ujian && sebelumDaftar && cukupBimbingan">
              <CardHeader>
                <CardTitle>Pendaftaran {{ ujian.label }}</CardTitle>
                <CardDescription>Semua pembimbing harus menyetujui, lalu admin/TU menetapkan jadwal dan penguji.</CardDescription>
              </CardHeader>
              <CardContent class="space-y-4">
                <BerkasInput v-model="naskah" :label="`Naskah ${ujian.label}`" wajib :disabled="store.saving" @error="m => toast.error(m)" />
                <Alert v-if="daftarError" variant="destructive" class="border-destructive/30 bg-destructive/5">
                  <CircleAlert />
                  <AlertDescription>{{ daftarError }}</AlertDescription>
                </Alert>
                <div class="flex justify-end">
                  <Button :disabled="store.saving" @click="daftarUjian">
                    <Loader2 v-if="store.saving" class="animate-spin" />
                    <Send v-else /> Daftar {{ ujian.label }}
                  </Button>
                </div>
              </CardContent>
            </Card>

            <!-- ============ DOKUMEN FINAL ============ -->
            <Card v-if="ta && bisaUnggahFinal">
              <CardHeader>
                <CardTitle>Dokumen final</CardTitle>
                <CardDescription>Unggah naskah yang sudah diperbaiki sesuai masukan penguji di setiap ujian.</CardDescription>
              </CardHeader>
              <CardContent class="space-y-3">
                <BerkasInput v-for="x in ta.dokumenWajib" :key="x.id" v-model="dokumen[x.id]" :label="x.nama" :wajib="x.wajib" :disabled="store.saving" @error="m => toast.error(m)" />
                <Alert v-if="finalError" variant="destructive" class="border-destructive/30 bg-destructive/5">
                  <CircleAlert />
                  <AlertDescription>{{ finalError }}</AlertDescription>
                </Alert>
                <div class="flex flex-wrap justify-end gap-2 pt-1">
                  <Button variant="outline" :disabled="store.saving" @click="simpanFinal(false)">
                    Simpan
                  </Button>
                  <Button :disabled="store.saving" @click="simpanFinal(true)">
                    <Loader2 v-if="store.saving" class="animate-spin" />
                    <Send v-else /> Ajukan verifikasi
                  </Button>
                </div>
              </CardContent>
            </Card>

            <!-- ============ RINCIAN ============ -->
            <Card v-if="ta && !bisaIsiPengajuan">
              <CardHeader>
                <CardTitle>Rincian penelitian</CardTitle>
              </CardHeader>
              <CardContent>
                <TaRingkasan :ta="ta" />
              </CardContent>
            </Card>

            <!-- ============ LOGBOOK ============ -->
            <Card v-if="ta && ta.tahap !== 'pengajuan'">
              <CardHeader class="flex flex-row items-start justify-between gap-3">
                <div class="min-w-0 flex-1">
                  <CardTitle>Bimbingan</CardTitle>
                  <template v-if="ujian">
                    <CardDescription class="mt-1">
                      {{ ujian.bimbinganDisetujui }} dari minimal {{ ujian.minimalBimbingan }} disetujui sebelum {{ ujian.label }}
                    </CardDescription>
                    <MeterBar class="mt-2 max-w-xs" :value="ujian.bimbinganDisetujui" :max="ujian.minimalBimbingan" label="Bimbingan disetujui terhadap minimal" />
                  </template>
                </div>
                <Button v-if="sebelumDaftar" size="sm" @click="bukaLog()">
                  <Plus /> Catat bimbingan
                </Button>
              </CardHeader>
              <CardContent>
                <TaLogbook :ta="ta">
                  <template #aksi="{ entry }">
                    <Button v-if="sebelumDaftar && entry.status === 'revisi'" variant="outline" size="sm" @click="bukaLog(entry)">
                      <Pencil /> Perbaiki
                    </Button>
                  </template>
                </TaLogbook>
              </CardContent>
            </Card>
          </div>

          <Card v-if="ta?.riwayat.length">
            <CardHeader>
              <CardTitle>Riwayat</CardTitle>
            </CardHeader>
            <CardContent>
              <KpRiwayat :riwayat="ta.riwayat" />
            </CardContent>
          </Card>
        </div>
      </template>
    </PageState>

    <Dialog v-model:open="logOpen">
      <DialogContent class="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{{ logEdit ? 'Perbaiki catatan bimbingan' : 'Catat bimbingan' }}</DialogTitle>
          <DialogDescription>Catatan dikirim ke pembimbing yang Anda temui untuk disetujui.</DialogDescription>
        </DialogHeader>
        <form id="ta-log-form" class="space-y-4" novalidate @submit.prevent="simpanLog">
          <p v-if="logEdit?.catatanDosen" class="rounded-md bg-muted/60 px-3 py-2 text-sm">
            <span class="text-xs text-muted-foreground">Catatan pembimbing:</span> {{ logEdit.catatanDosen }}
          </p>
          <Alert v-if="logError" variant="destructive" class="border-destructive/30 bg-destructive/5">
            <CircleAlert />
            <AlertDescription>{{ logError }}</AlertDescription>
          </Alert>
          <div class="space-y-1.5">
            <Label for="tl-dosen">Pembimbing yang ditemui</Label>
            <Select v-model="logForm.pembimbingId">
              <SelectTrigger id="tl-dosen" class="h-9 w-full">
                <SelectValue placeholder="Pilih pembimbing" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem v-for="p in ta?.pembimbing" :key="p.id" :value="p.id">
                  {{ p.nama }}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div class="space-y-1.5">
            <Label for="tl-tgl">Tanggal bimbingan</Label>
            <Input id="tl-tgl" v-model="logForm.tanggal" type="date" :max="today" class="h-9" />
          </div>
          <div class="space-y-1.5">
            <Label for="tl-topik">Topik</Label>
            <Input id="tl-topik" v-model="logForm.topik" class="h-9" placeholder="mis. Metodologi penelitian" />
          </div>
          <div class="space-y-1.5">
            <Label for="tl-uraian">Uraian pembahasan & hasil</Label>
            <Textarea id="tl-uraian" v-model="logForm.uraian" class="min-h-24" />
          </div>
        </form>
        <DialogFooter>
          <Button variant="outline" :disabled="store.saving" @click="logOpen = false">
            Batal
          </Button>
          <Button type="submit" form="ta-log-form" :disabled="store.saving">
            <Loader2 v-if="store.saving" class="animate-spin" /> Kirim
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
</template>
