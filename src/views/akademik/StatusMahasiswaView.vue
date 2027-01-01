<script setup lang="ts">
import type { PutusanInput } from '@/services/akademik/layanan.service'
import type { MahasiswaStatusRow, PermohonanView } from '@/types/layanan'
import { CircleAlert, Info, Loader2 } from '@lucide/vue'
import { computed, onMounted, reactive, ref } from 'vue'
import { toast } from 'vue-sonner'
import LogStatusList from '@/components/akademik/layanan/LogStatusList.vue'
import MahasiswaTabel from '@/components/akademik/layanan/MahasiswaTabel.vue'
import PermohonanBadge from '@/components/akademik/layanan/PermohonanBadge.vue'
import PermohonanDetail from '@/components/akademik/layanan/PermohonanDetail.vue'
import PermohonanTabel from '@/components/akademik/layanan/PermohonanTabel.vue'
import PutusanForm from '@/components/akademik/layanan/PutusanForm.vue'
import PageHeader from '@/components/akademik/PageHeader.vue'
import PageState from '@/components/akademik/PageState.vue'
import StatusMahasiswaBadge from '@/components/akademik/StatusMahasiswaBadge.vue'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { levelOf } from '@/lib/admin-scope'
import { useAuthStore } from '@/stores/auth'
import { useLayananAdminStore } from '@/stores/layanan'
import { useMasterDataStore } from '@/stores/masterData'

const store = useLayananAdminStore()
const master = useMasterDataStore()
const auth = useAuthStore()
onMounted(() => Promise.all([store.load('status'), master.ensure('status-mahasiswa')]))

const universitas = computed(() => levelOf(auth.user?.adminScope) === 'universitas')
const bisaPutuskan = (p: PermohonanView) => p.tahap === 'admin' && (universitas.value || !p.khususUniversitas)
const tab = ref('permohonan')

// ----- permohonan -----
const permohonanOpen = ref(false)
const permohonanId = ref('')
const permohonan = computed(() => store.permohonan?.find(p => p.id === permohonanId.value))
function bukaPermohonan(p: PermohonanView) {
  permohonanId.value = p.id
  permohonanOpen.value = true
}
async function putuskan(input: PutusanInput) {
  await store.putuskan(permohonanId.value, input)
  toast.success(input.setuju ? 'Permohonan disetujui dan status mahasiswa diperbarui.' : 'Permohonan ditolak.')
}

// ----- penetapan status langsung -----
const mhsOpen = ref(false)
const mhsId = ref('')
const mhs = computed(() => store.mahasiswa?.find(m => m.id === mhsId.value))
const form = reactive({ statusId: '', alasan: '', noSk: '' })
const error = ref<string | null>(null)
const busy = ref(false)
function bukaMahasiswa(m: MahasiswaStatusRow) {
  mhsId.value = m.id
  Object.assign(form, { statusId: '', alasan: '', noSk: '' })
  error.value = null
  mhsOpen.value = true
}
const statusMaster = computed(() => master.cache['status-mahasiswa'] ?? [])
const statusKini = computed(() => statusMaster.value.find(s => s.id === mhs.value?.statusId))
const statusBaru = computed(() => statusMaster.value.find(s => s.id === form.statusId))
const pilihan = computed(() => statusMaster.value.filter(s => s.id !== mhs.value?.statusId && s.kode !== 'L' && (universitas.value || !s.akhir)))
/** Alasan status tidak bisa diubah langsung dari sini. */
const terkunci = computed(() => {
  if (mhs.value?.statusKode === 'L')
    return 'Status lulus hanya berubah lewat proses yudisium.'
  if (mhs.value?.adaPermohonan)
    return 'Mahasiswa ini punya permohonan status yang masih diproses. Putuskan lewat tab Permohonan.'
  if (statusKini.value?.akhir && !universitas.value)
    return `Status ${mhs.value?.status} hanya bisa diubah Admin Universitas.`
  return ''
})
async function simpanStatus() {
  busy.value = true
  error.value = null
  try {
    await store.ubahStatus(mhsId.value, { ...form })
    Object.assign(form, { statusId: '', alasan: '', noSk: '' })
    toast.success('Status mahasiswa diperbarui.')
  }
  catch (e) {
    error.value = e instanceof Error ? e.message : 'Gagal menyimpan status.'
  }
  finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="mx-auto max-w-6xl space-y-5 p-4 sm:p-6">
    <PageHeader title="Status Mahasiswa" description="Putuskan permohonan cuti, aktif kembali, dan pengunduran diri, atau tetapkan status secara langsung." />

    <PageState :loading="store.loading" :error="store.error" :ready="!!store.permohonan && !!store.mahasiswa" error-title="Gagal memuat status mahasiswa" @retry="store.load('status')">
      <Tabs v-model="tab" class="gap-4">
        <TabsList>
          <TabsTrigger value="permohonan">
            Permohonan
          </TabsTrigger>
          <TabsTrigger value="mahasiswa">
            Daftar mahasiswa
          </TabsTrigger>
        </TabsList>
        <TabsContent value="permohonan">
          <PermohonanTabel :items="store.permohonan ?? []" :perlu-tindakan="bisaPutuskan" @buka="bukaPermohonan" />
        </TabsContent>
        <TabsContent value="mahasiswa">
          <MahasiswaTabel :items="store.mahasiswa ?? []" @buka="bukaMahasiswa" />
        </TabsContent>
      </Tabs>
    </PageState>

    <Sheet v-model:open="permohonanOpen">
      <SheetContent class="gap-0 p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-xl">
        <template v-if="permohonan">
          <SheetHeader class="border-b p-5">
            <SheetTitle>{{ permohonan.namaJenis }}</SheetTitle>
            <SheetDescription>{{ permohonan.mahasiswa.nama }} · {{ permohonan.mahasiswa.nim }} · {{ permohonan.mahasiswa.prodi }}</SheetDescription>
          </SheetHeader>
          <div class="flex-1 space-y-6 overflow-y-auto p-5">
            <div class="flex flex-wrap gap-2">
              <PermohonanBadge :p="permohonan" />
              <StatusMahasiswaBadge :kode="permohonan.mahasiswa.statusKode" :label="permohonan.mahasiswa.status" />
            </div>
            <PermohonanDetail :p="permohonan" peninjau />
            <PutusanForm v-if="bisaPutuskan(permohonan)" :key="permohonan.id" judul="Keputusan" label-setuju="Setujui" perlu-sk :aksi="putuskan" />
            <p v-else-if="permohonan.tahap === 'admin'" class="flex gap-2 text-sm text-muted-foreground">
              <Info class="mt-0.5 size-4 shrink-0" /> Permohonan ini diputuskan oleh Admin Universitas.
            </p>
          </div>
        </template>
      </SheetContent>
    </Sheet>

    <Sheet v-model:open="mhsOpen">
      <SheetContent class="gap-0 p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-xl">
        <template v-if="mhs">
          <SheetHeader class="border-b p-5">
            <SheetTitle>{{ mhs.nama }}</SheetTitle>
            <SheetDescription>{{ mhs.nim }} · {{ mhs.prodi }} · Angkatan {{ mhs.angkatan }}</SheetDescription>
          </SheetHeader>
          <div class="flex-1 space-y-6 overflow-y-auto p-5">
            <div class="flex items-center gap-2 text-sm">
              Status saat ini <StatusMahasiswaBadge :kode="mhs.statusKode" :label="mhs.status" />
            </div>

            <p v-if="terkunci" class="flex gap-2 rounded-lg border px-4 py-3 text-sm text-muted-foreground">
              <Info class="mt-0.5 size-4 shrink-0" /> {{ terkunci }}
            </p>
            <form v-else class="space-y-4 rounded-lg border p-4" novalidate @submit.prevent="simpanStatus">
              <p class="font-medium">
                Tetapkan status baru
              </p>
              <Alert v-if="error" variant="destructive" class="border-destructive/30 bg-destructive/5">
                <CircleAlert />
                <AlertDescription>{{ error }}</AlertDescription>
              </Alert>
              <div class="space-y-1.5">
                <Label for="status-baru">Status baru</Label>
                <Select v-model="form.statusId">
                  <SelectTrigger id="status-baru" class="h-9 w-full">
                    <SelectValue placeholder="Pilih status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem v-for="s in pilihan" :key="s.id" :value="s.id">
                      {{ s.nama }}
                    </SelectItem>
                  </SelectContent>
                </Select>
                <p v-if="!universitas" class="text-xs text-muted-foreground">
                  Drop-out dan pengunduran diri ditetapkan Admin Universitas.
                </p>
                <p v-if="statusBaru && !statusBaru.bolehKrs && !['—', 'Belum diisi'].includes(mhs.krs)" class="text-xs text-amber-700 dark:text-amber-400">
                  KRS semester ini ikut dibatalkan, kecuali sudah ada nilai yang terbit.
                </p>
              </div>
              <div class="space-y-1.5">
                <Label for="status-alasan">Alasan</Label>
                <Textarea id="status-alasan" v-model="form.alasan" class="min-h-16" />
              </div>
              <div class="space-y-1.5">
                <Label for="status-sk">Nomor SK{{ statusBaru?.akhir ? '' : ' (opsional)' }}</Label>
                <Input id="status-sk" v-model="form.noSk" class="h-9" />
              </div>
              <div class="flex justify-end">
                <Button type="submit" :disabled="busy || !form.statusId">
                  <Loader2 v-if="busy" class="animate-spin" /> Simpan status
                </Button>
              </div>
            </form>

            <section>
              <p class="mb-3 text-sm font-medium">
                Riwayat perubahan status
              </p>
              <LogStatusList :riwayat="mhs.riwayat" />
            </section>
          </div>
        </template>
      </SheetContent>
    </Sheet>
  </div>
</template>
