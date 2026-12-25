<script setup lang="ts">
import type { BerkasKp, LogbookEntry } from '@/types/kp'
import type { PengajuanInput } from '@/services/akademik/kp.service'
import {
  Award,
  CircleAlert,
  CircleCheck,
  CircleX,
  Download,
  Hourglass,
  Loader2,
  Pencil,
  Plus,
  Send,
  ShieldQuestion,
} from '@lucide/vue'
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { toast } from 'vue-sonner'
import MeterBar from '@/components/akademik/charts/MeterBar.vue'
import BerkasInput from '@/components/akademik/kp/BerkasInput.vue'
import KpRingkasan from '@/components/akademik/kp/KpRingkasan.vue'
import KpRiwayat from '@/components/akademik/kp/KpRiwayat.vue'
import KpStepper from '@/components/akademik/kp/KpStepper.vue'
import LogbookList from '@/components/akademik/kp/LogbookList.vue'
import PageHeader from '@/components/akademik/PageHeader.vue'
import PageState from '@/components/akademik/PageState.vue'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { formatTanggal, tanggalLokal } from '@/lib/format'
import { useKpStore } from '@/stores/kp'
import { DOKUMEN_FINAL } from '@/types/kp'

const store = useKpStore()
onMounted(() => store.load())

const d = computed(() => store.data)
const kp = computed(() => d.value?.kp ?? null)
const today = tanggalLokal()

// ======================== 1. PENGAJUAN ========================
const bisaIsiPengajuan = computed(() => !kp.value || (kp.value.tahap === 'pengajuan' && (kp.value.pengajuan.status === 'draft' || kp.value.pengajuan.status === 'ditolak')))
const modeInstansi = ref<'mitra' | 'baru'>('mitra')
const form = reactive<PengajuanInput>({
  instansiId: undefined,
  instansiBaru: { nama: '', kota: '', alamat: '' },
  bagian: '',
  topik: '',
  deskripsi: '',
  mulai: '',
  selesai: '',
  pembimbingLapangan: { nama: '', jabatan: '', kontak: '' },
  usulanPembimbingId: undefined,
  berkas: {},
})
watch(kp, (k) => {
  if (!k)
    return
  const p = k.pengajuan
  Object.assign(form, {
    instansiId: p.instansiId,
    instansiBaru: p.instansiBaru ?? { nama: '', kota: '', alamat: '' },
    bagian: p.bagian,
    topik: p.topik,
    deskripsi: p.deskripsi,
    mulai: p.mulai,
    selesai: p.selesai,
    pembimbingLapangan: { ...p.pembimbingLapangan },
    usulanPembimbingId: p.usulanPembimbingId,
    berkas: { ...p.berkas },
  })
  modeInstansi.value = p.instansiId || !p.instansiBaru?.nama ? 'mitra' : 'baru'
}, { immediate: true })

const persyaratanAkademik = computed(() => (d.value?.persyaratan ?? []).filter(p => p.jenis === 'Akademik'))
const persyaratanDokumen = computed(() => (d.value?.persyaratan ?? []).filter(p => p.jenis === 'Dokumen'))
const akademikBelum = computed(() => persyaratanAkademik.value.filter(p => p.wajib && p.hasil === 'belum'))
const formError = ref<string | null>(null)
// Pesan validasi lama hilang begitu mahasiswa mulai memperbaiki form
watch([form, modeInstansi], () => {
  formError.value = null
}, { deep: true })

function payload(): PengajuanInput {
  return {
    ...JSON.parse(JSON.stringify(form)),
    instansiId: modeInstansi.value === 'mitra' ? form.instansiId : undefined,
    instansiBaru: modeInstansi.value === 'baru' ? form.instansiBaru : undefined,
  }
}
async function simpanPengajuan(ajukan: boolean) {
  formError.value = null
  try {
    await store.simpanPengajuan(payload(), ajukan)
    toast.success(ajukan ? 'Pengajuan KP terkirim ke admin prodi.' : 'Draf pengajuan tersimpan.')
  }
  catch (e) {
    formError.value = e instanceof Error ? e.message : 'Gagal menyimpan pengajuan.'
  }
}

// ======================== 2. BIMBINGAN ========================
const logOpen = ref(false)
const logEdit = ref<LogbookEntry | null>(null)
const logForm = reactive({ tanggal: today, topik: '', uraian: '' })
const logError = ref<string | null>(null)
const bisaIsiLogbook = computed(() => kp.value?.tahap === 'bimbingan' || (kp.value?.tahap === 'seminar' && kp.value.seminar.status === 'belum'))
function bukaLog(entry?: LogbookEntry) {
  logEdit.value = entry ?? null
  Object.assign(logForm, entry ? { tanggal: entry.tanggal, topik: entry.topik, uraian: entry.uraian } : { tanggal: today, topik: '', uraian: '' })
  logError.value = null
  logOpen.value = true
}
async function simpanLog() {
  logError.value = null
  try {
    if (logEdit.value)
      await store.perbaikiLogbook(logEdit.value.id, { ...logForm })
    else
      await store.tambahLogbook({ ...logForm })
    toast.success('Catatan bimbingan terkirim ke pembimbing.')
    logOpen.value = false
  }
  catch (e) {
    logError.value = e instanceof Error ? e.message : 'Gagal menyimpan.'
  }
}

// ======================== 3. SEMINAR ========================
const siapSeminar = computed(() => !!kp.value && kp.value.logbookDisetujui >= kp.value.minimalBimbingan)
const bisaDaftarSeminar = computed(() => !!kp.value && siapSeminar.value && (kp.value.tahap === 'bimbingan' || (kp.value.tahap === 'seminar' && ['belum', 'ditolak-pembimbing'].includes(kp.value.seminar.status))))
const seminarForm = reactive<{ judulLaporan: string, draftLaporan?: BerkasKp }>({ judulLaporan: '', draftLaporan: undefined })
watch(kp, (k) => {
  if (k) {
    seminarForm.judulLaporan = k.seminar.judulLaporan ?? k.pengajuan.topik
    seminarForm.draftLaporan = k.seminar.draftLaporan
  }
}, { immediate: true })
const seminarError = ref<string | null>(null)
async function daftarSeminar() {
  seminarError.value = null
  try {
    await store.daftarSeminar({ ...seminarForm })
    toast.success('Pendaftaran seminar terkirim ke pembimbing.')
  }
  catch (e) {
    seminarError.value = e instanceof Error ? e.message : 'Gagal mendaftar seminar.'
  }
}

// ======================== 4. DOKUMEN FINAL ========================
const dokumen = reactive<Record<string, BerkasKp | undefined>>({})
watch(kp, (k) => {
  for (const x of DOKUMEN_FINAL)
    dokumen[x.id] = k?.dokumenFinal.berkas[x.id]
}, { immediate: true })
const bisaUnggahFinal = computed(() => kp.value?.tahap === 'dokumen-final' && (kp.value.dokumenFinal.status === 'belum' || kp.value.dokumenFinal.status === 'revisi'))
const finalError = ref<string | null>(null)
async function simpanFinal(ajukan: boolean) {
  finalError.value = null
  const berkas = Object.fromEntries(Object.entries(dokumen).filter(([, v]) => !!v)) as Record<string, BerkasKp>
  try {
    await store.simpanDokumenFinal(berkas, ajukan)
    toast.success(ajukan ? 'Dokumen final terkirim untuk diverifikasi.' : 'Dokumen tersimpan.')
  }
  catch (e) {
    finalError.value = e instanceof Error ? e.message : 'Gagal menyimpan dokumen.'
  }
}

// ======================== umum ========================
/** Langkah berikutnya bagi mahasiswa (banner di atas) */
const arahan = computed(() => {
  const k = kp.value
  if (!k)
    return { tone: 'info', judul: 'Mulai pengajuan Kerja Praktek', isi: 'Periksa persyaratan, lengkapi data instansi, lalu ajukan ke admin prodi.' }
  if (k.tahap === 'pengajuan') {
    if (k.pengajuan.status === 'diajukan')
      return { tone: 'wait', judul: 'Pengajuan sedang diverifikasi', isi: 'Admin prodi akan memeriksa persyaratan dan menetapkan dosen pembimbing.' }
    if (k.pengajuan.status === 'ditolak')
      return { tone: 'error', judul: 'Pengajuan dikembalikan', isi: k.pengajuan.catatanAdmin ?? 'Perbaiki pengajuan lalu ajukan kembali.' }
    return { tone: 'info', judul: 'Draf pengajuan', isi: 'Lengkapi data lalu ajukan ke admin prodi.' }
  }
  if (k.tahap === 'bimbingan') {
    if (siapSeminar.value)
      return { tone: 'ok', judul: 'Bimbingan sudah cukup', isi: 'Anda sudah bisa mendaftar seminar KP.' }
    return { tone: 'info', judul: `Bimbingan ${k.logbookDisetujui} dari minimal ${k.minimalBimbingan}`, isi: `Setiap catatan bimbingan perlu disetujui pembimbing Anda (${k.pembimbing}).` }
  }
  if (k.tahap === 'seminar') {
    switch (k.seminar.status) {
      case 'menunggu-pembimbing': return { tone: 'wait', judul: 'Menunggu persetujuan pembimbing', isi: `${k.pembimbing} sedang meninjau pendaftaran seminar Anda.` }
      case 'ditolak-pembimbing': return { tone: 'error', judul: 'Pendaftaran seminar dikembalikan', isi: k.seminar.catatanPembimbing ?? 'Perbaiki lalu daftar kembali.' }
      case 'menunggu-jadwal': return { tone: 'wait', judul: 'Menunggu jadwal seminar', isi: 'Admin prodi akan menetapkan tanggal, ruang, dan penguji.' }
      case 'dijadwalkan': return { tone: 'ok', judul: 'Seminar sudah dijadwalkan', isi: `${formatTanggal(k.seminar.jadwal!.tanggal, { weekday: 'long', day: 'numeric', month: 'long' })}, ${k.seminar.jadwal!.mulai} di ruang ${k.ruangSeminar}. Siapkan presentasi Anda.` }
      default: return { tone: 'info', judul: 'Daftar seminar', isi: 'Lengkapi pendaftaran seminar.' }
    }
  }
  if (k.tahap === 'dokumen-final') {
    if (k.dokumenFinal.status === 'diajukan')
      return { tone: 'wait', judul: 'Dokumen final sedang diverifikasi', isi: 'Admin prodi akan memeriksa kelengkapan dokumen Anda.' }
    if (k.dokumenFinal.status === 'revisi')
      return { tone: 'error', judul: 'Dokumen final perlu revisi', isi: k.dokumenFinal.catatanAdmin ?? '' }
    return { tone: 'info', judul: `Seminar selesai · nilai ${k.seminar.nilai}`, isi: 'Unggah laporan akhir dan dokumen pendukung untuk menyelesaikan KP.' }
  }
  return { tone: 'ok', judul: 'Kerja Praktek selesai', isi: `Nilai akhir ${k.nilaiAkhir?.huruf} (${k.nilaiAkhir?.angka}). Selamat!` }
})
const toneView = {
  info: { icon: ShieldQuestion, cls: 'border-primary/30 bg-primary/5', ic: 'text-primary' },
  wait: { icon: Hourglass, cls: 'border-amber-500/30 bg-amber-500/5', ic: 'text-amber-600' },
  ok: { icon: CircleCheck, cls: 'border-emerald-500/30 bg-emerald-500/5', ic: 'text-emerald-600' },
  error: { icon: CircleX, cls: 'border-destructive/30 bg-destructive/5', ic: 'text-destructive' },
} as const

const tahapTemplate = computed(() => ({ 'pengajuan': 'Pengajuan', 'bimbingan': 'Bimbingan', 'seminar': 'Seminar', 'dokumen-final': 'Dokumen Final', 'selesai': 'Dokumen Final' } as const)[kp.value?.tahap ?? 'pengajuan'])
const template = computed(() => (d.value?.template ?? []).filter(t => t.tahap === tahapTemplate.value))
function unduh(nama: string) {
  toast.info(`"${nama}" akan tersedia untuk diunduh setelah backend aktif.`)
}
</script>

<template>
  <div class="mx-auto max-w-7xl space-y-5 p-4 sm:p-6">
    <PageHeader title="Kerja Praktek" description="Pengajuan, bimbingan, seminar, dan dokumen final KP Anda." />

    <PageState :loading="store.loading" :error="store.error" :ready="!!d" error-title="Gagal memuat data KP" @retry="store.load()">
      <template v-if="d">
        <Card>
          <CardContent class="space-y-5">
            <KpStepper :tahap="kp?.tahap ?? 'pengajuan'" />
            <div class="flex items-start gap-3 rounded-lg border px-4 py-3" :class="toneView[arahan.tone as keyof typeof toneView].cls">
              <component :is="toneView[arahan.tone as keyof typeof toneView].icon" class="mt-0.5 size-5 shrink-0" :class="toneView[arahan.tone as keyof typeof toneView].ic" />
              <div>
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

        <div class="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div class="space-y-5">
            <!-- ============ FORM PENGAJUAN ============ -->
            <Card v-if="bisaIsiPengajuan">
              <CardHeader>
                <CardTitle>Pengajuan KP</CardTitle>
                <CardDescription>Persyaratan akademik dicek otomatis dari data Anda.</CardDescription>
              </CardHeader>
              <CardContent class="space-y-6">
                <section>
                  <p class="mb-2 text-sm font-medium">
                    Persyaratan akademik
                  </p>
                  <ul class="divide-y rounded-lg border">
                    <li v-for="p in persyaratanAkademik" :key="p.id" class="flex items-start gap-3 px-3 py-2.5">
                      <CircleCheck v-if="p.hasil === 'terpenuhi'" class="mt-0.5 size-4 shrink-0 text-emerald-600" />
                      <CircleX v-else-if="p.hasil === 'belum'" class="mt-0.5 size-4 shrink-0 text-destructive" />
                      <ShieldQuestion v-else class="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                      <div class="min-w-0 flex-1">
                        <p class="text-sm">
                          {{ p.nama }}<span v-if="!p.wajib" class="text-xs text-muted-foreground"> (opsional)</span>
                        </p>
                        <p class="text-xs text-muted-foreground">
                          {{ p.keterangan }}
                        </p>
                      </div>
                    </li>
                  </ul>
                  <p v-if="akademikBelum.length" class="mt-2 text-xs text-destructive">
                    Ada persyaratan akademik yang belum terpenuhi. Anda bisa menyimpan draf, tetapi belum bisa mengajukan.
                  </p>
                </section>

                <section class="space-y-2">
                  <p class="text-sm font-medium">
                    Dokumen persyaratan
                  </p>
                  <BerkasInput
                    v-for="p in persyaratanDokumen"
                    :key="p.id"
                    v-model="form.berkas[p.id]"
                    :label="p.nama"
                    :wajib="p.wajib"
                    :disabled="store.saving"
                    @error="m => toast.error(m)"
                  />
                </section>

                <section class="space-y-4">
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <p class="text-sm font-medium">
                      Instansi
                    </p>
                    <Tabs v-model="modeInstansi">
                      <TabsList>
                        <TabsTrigger value="mitra">
                          Mitra kampus
                        </TabsTrigger>
                        <TabsTrigger value="baru">
                          Instansi baru
                        </TabsTrigger>
                      </TabsList>
                    </Tabs>
                  </div>
                  <Select v-if="modeInstansi === 'mitra'" v-model="form.instansiId">
                    <SelectTrigger class="h-9 w-full">
                      <SelectValue placeholder="Pilih instansi mitra" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem v-for="i in d.instansi" :key="i.id" :value="i.id">
                        {{ i.nama }} · {{ i.kota }}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                  <div v-else class="grid gap-3 sm:grid-cols-2">
                    <div class="space-y-1.5 sm:col-span-2">
                      <Label for="ib-nama">Nama instansi</Label>
                      <Input id="ib-nama" v-model="form.instansiBaru!.nama" class="h-9" />
                    </div>
                    <div class="space-y-1.5">
                      <Label for="ib-kota">Kota</Label>
                      <Input id="ib-kota" v-model="form.instansiBaru!.kota" class="h-9" />
                    </div>
                    <div class="space-y-1.5">
                      <Label for="ib-alamat">Alamat</Label>
                      <Input id="ib-alamat" v-model="form.instansiBaru!.alamat" class="h-9" />
                    </div>
                  </div>
                  <div class="grid gap-3 sm:grid-cols-2">
                    <div class="space-y-1.5 sm:col-span-2">
                      <Label for="kp-bagian">Bagian / divisi</Label>
                      <Input id="kp-bagian" v-model="form.bagian" class="h-9" placeholder="mis. Divisi Teknologi Informasi" />
                    </div>
                    <div class="space-y-1.5">
                      <Label for="kp-mulai">Mulai</Label>
                      <Input id="kp-mulai" v-model="form.mulai" type="date" class="h-9" />
                    </div>
                    <div class="space-y-1.5">
                      <Label for="kp-selesai">Selesai</Label>
                      <Input id="kp-selesai" v-model="form.selesai" type="date" class="h-9" />
                    </div>
                  </div>
                </section>

                <section class="grid gap-3 sm:grid-cols-2">
                  <div class="space-y-1.5 sm:col-span-2">
                    <Label for="kp-topik">Topik / rencana kegiatan</Label>
                    <Input id="kp-topik" v-model="form.topik" class="h-9" placeholder="mis. Pengembangan Sistem Informasi Inventaris" />
                  </div>
                  <div class="space-y-1.5 sm:col-span-2">
                    <Label for="kp-desk">Deskripsi singkat</Label>
                    <Textarea id="kp-desk" v-model="form.deskripsi" class="min-h-20" />
                  </div>
                  <div class="space-y-1.5">
                    <Label for="pl-nama">Pembimbing lapangan</Label>
                    <Input id="pl-nama" v-model="form.pembimbingLapangan.nama" class="h-9" />
                  </div>
                  <div class="space-y-1.5">
                    <Label for="pl-jabatan">Jabatan</Label>
                    <Input id="pl-jabatan" v-model="form.pembimbingLapangan.jabatan" class="h-9" />
                  </div>
                  <div class="space-y-1.5">
                    <Label for="pl-kontak">Kontak pembimbing lapangan</Label>
                    <Input id="pl-kontak" v-model="form.pembimbingLapangan.kontak" class="h-9" />
                  </div>
                  <div class="space-y-1.5">
                    <Label for="kp-usulan">Usulan dosen pembimbing (opsional)</Label>
                    <Select v-model="form.usulanPembimbingId">
                      <SelectTrigger id="kp-usulan" class="h-9 w-full">
                        <SelectValue placeholder="Ditentukan admin" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem v-for="x in d.dosen" :key="x.id" :value="x.id">
                          {{ x.nama }}
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </section>

                <Alert v-if="formError" variant="destructive" class="border-destructive/30 bg-destructive/5">
                  <CircleAlert />
                  <AlertDescription>{{ formError }}</AlertDescription>
                </Alert>
                <div class="flex flex-wrap justify-end gap-2">
                  <Button variant="outline" :disabled="store.saving" @click="simpanPengajuan(false)">
                    Simpan draf
                  </Button>
                  <Button :disabled="store.saving || akademikBelum.length > 0" @click="simpanPengajuan(true)">
                    <Loader2 v-if="store.saving" class="animate-spin" />
                    <Send v-else /> Ajukan ke admin prodi
                  </Button>
                </div>
              </CardContent>
            </Card>

            <!-- ============ LOGBOOK ============ -->
            <Card v-if="kp && kp.tahap !== 'pengajuan'">
              <CardHeader class="flex flex-row items-start justify-between gap-3">
                <div class="min-w-0 flex-1">
                  <CardTitle>Logbook bimbingan</CardTitle>
                  <CardDescription class="mt-1">
                    {{ kp.logbookDisetujui }} dari minimal {{ kp.minimalBimbingan }} bimbingan disetujui
                  </CardDescription>
                  <MeterBar class="mt-2 max-w-xs" :value="kp.logbookDisetujui" :max="kp.minimalBimbingan" label="Bimbingan disetujui terhadap minimal" />
                </div>
                <Button v-if="bisaIsiLogbook" size="sm" @click="bukaLog()">
                  <Plus /> Catat bimbingan
                </Button>
              </CardHeader>
              <CardContent>
                <LogbookList :items="kp.logbook">
                  <template v-if="bisaIsiLogbook" #aksi="{ entry }">
                    <Button v-if="entry.status === 'revisi'" variant="outline" size="sm" @click="bukaLog(entry)">
                      <Pencil /> Perbaiki
                    </Button>
                  </template>
                </LogbookList>
              </CardContent>
            </Card>

            <!-- ============ DAFTAR SEMINAR ============ -->
            <Card v-if="bisaDaftarSeminar">
              <CardHeader>
                <CardTitle>Pendaftaran seminar KP</CardTitle>
                <CardDescription>Dikirim ke dosen pembimbing untuk disetujui, lalu dijadwalkan admin prodi.</CardDescription>
              </CardHeader>
              <CardContent class="space-y-4">
                <div class="space-y-1.5">
                  <Label for="sm-judul">Judul laporan</Label>
                  <Input id="sm-judul" v-model="seminarForm.judulLaporan" class="h-9" />
                </div>
                <BerkasInput v-model="seminarForm.draftLaporan" label="Draf laporan KP" wajib :disabled="store.saving" @error="m => toast.error(m)" />
                <Alert v-if="seminarError" variant="destructive" class="border-destructive/30 bg-destructive/5">
                  <CircleAlert />
                  <AlertDescription>{{ seminarError }}</AlertDescription>
                </Alert>
                <div class="flex justify-end">
                  <Button :disabled="store.saving" @click="daftarSeminar">
                    <Loader2 v-if="store.saving" class="animate-spin" />
                    <Send v-else /> Daftar seminar
                  </Button>
                </div>
              </CardContent>
            </Card>

            <!-- ============ DOKUMEN FINAL ============ -->
            <Card v-if="bisaUnggahFinal">
              <CardHeader>
                <CardTitle>Dokumen final</CardTitle>
                <CardDescription>Unggah laporan akhir yang sudah direvisi sesuai masukan seminar.</CardDescription>
              </CardHeader>
              <CardContent class="space-y-3">
                <BerkasInput
                  v-for="x in DOKUMEN_FINAL"
                  :key="x.id"
                  v-model="dokumen[x.id]"
                  :label="x.nama"
                  :wajib="x.wajib"
                  :disabled="store.saving"
                  @error="m => toast.error(m)"
                />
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

            <Card v-if="kp?.tahap === 'selesai'" class="border-emerald-500/30 bg-emerald-500/5">
              <CardContent class="flex items-center gap-4">
                <Award class="size-10 text-emerald-600" />
                <div>
                  <p class="text-lg font-semibold">
                    Kerja Praktek selesai
                  </p>
                  <p class="text-sm text-muted-foreground">
                    Nilai akhir {{ kp.nilaiAkhir?.huruf }} ({{ kp.nilaiAkhir?.angka }}) tercantum di KHS bila Kerja Praktek ada di KRS semester ini.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>

          <!-- ============ SAMPING ============ -->
          <div class="space-y-5">
            <Card v-if="kp && !bisaIsiPengajuan">
              <CardHeader>
                <CardTitle>Ringkasan KP</CardTitle>
              </CardHeader>
              <CardContent>
                <KpRingkasan :kp="kp" />
              </CardContent>
            </Card>
            <Card v-if="template.length">
              <CardHeader>
                <CardTitle>Template dokumen</CardTitle>
                <CardDescription>Tahap {{ tahapTemplate }}</CardDescription>
              </CardHeader>
              <CardContent>
                <ul class="space-y-2">
                  <li v-for="t in template" :key="t.id">
                    <button type="button" class="flex w-full items-center gap-2 rounded-lg border px-3 py-2 text-left text-sm hover:bg-muted" @click="unduh(t.nama)">
                      <Download class="size-4 shrink-0 text-primary" />
                      <span class="min-w-0 flex-1 truncate">{{ t.nama }}</span>
                      <span class="text-xs text-muted-foreground">{{ t.format }}</span>
                    </button>
                  </li>
                </ul>
              </CardContent>
            </Card>
            <Card v-if="kp?.riwayat.length">
              <CardHeader>
                <CardTitle>Riwayat</CardTitle>
              </CardHeader>
              <CardContent>
                <KpRiwayat :riwayat="kp.riwayat" />
              </CardContent>
            </Card>
          </div>
        </div>
      </template>
    </PageState>

    <Dialog v-model:open="logOpen">
      <DialogContent class="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{{ logEdit ? 'Perbaiki catatan bimbingan' : 'Catat bimbingan' }}</DialogTitle>
          <DialogDescription>Catatan dikirim ke dosen pembimbing untuk disetujui.</DialogDescription>
        </DialogHeader>
        <form id="log-form" class="space-y-4" novalidate @submit.prevent="simpanLog">
          <p v-if="logEdit?.catatanDosen" class="rounded-md bg-muted/60 px-3 py-2 text-sm">
            <span class="text-xs text-muted-foreground">Catatan pembimbing:</span> {{ logEdit.catatanDosen }}
          </p>
          <Alert v-if="logError" variant="destructive" class="border-destructive/30 bg-destructive/5">
            <CircleAlert />
            <AlertDescription>{{ logError }}</AlertDescription>
          </Alert>
          <div class="space-y-1.5">
            <Label for="lg-tgl">Tanggal bimbingan</Label>
            <Input id="lg-tgl" v-model="logForm.tanggal" type="date" :max="today" class="h-9" />
          </div>
          <div class="space-y-1.5">
            <Label for="lg-topik">Topik</Label>
            <Input id="lg-topik" v-model="logForm.topik" class="h-9" placeholder="mis. Perancangan basis data" />
          </div>
          <div class="space-y-1.5">
            <Label for="lg-uraian">Uraian kegiatan & hasil</Label>
            <Textarea id="lg-uraian" v-model="logForm.uraian" class="min-h-24" />
          </div>
        </form>
        <DialogFooter>
          <Button variant="outline" :disabled="store.saving" @click="logOpen = false">
            Batal
          </Button>
          <Button type="submit" form="log-form" :disabled="store.saving">
            <Loader2 v-if="store.saving" class="animate-spin" /> Kirim
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
</template>
