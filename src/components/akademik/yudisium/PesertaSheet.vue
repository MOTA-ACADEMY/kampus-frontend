<script setup lang="ts">
import type { PutusanInput } from '@/services/akademik/layanan.service'
import type { IjazahInput, PesertaView } from '@/types/yudisium'
import { CircleAlert, CircleX, FileText, Loader2 } from '@lucide/vue'
import { reactive, ref, watch } from 'vue'
import KpRiwayat from '@/components/akademik/kp/KpRiwayat.vue'
import PutusanForm from '@/components/akademik/layanan/PutusanForm.vue'
import SyaratList from '@/components/akademik/layanan/SyaratList.vue'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { formatTanggal } from '@/lib/format'
import BiodataIjazah from './BiodataIjazah.vue'
import HasilStudiCard from './HasilStudiCard.vue'
import YudisiumBadge from './YudisiumBadge.vue'

const props = defineProps<{
  p?: PesertaView
  /** Boleh mengisi data ijazah (fakultas & universitas) */
  bolehIjazah: boolean
  verifikasi: (input: PutusanInput) => Promise<unknown>
  simpanIjazah: (input: IjazahInput) => Promise<unknown>
}>()
const open = defineModel<boolean>('open', { required: true })

const ijazah = reactive<IjazahInput>({ nomorIjazah: '', diserahkan: '' })
const error = ref<string | null>(null)
const busy = ref(false)
watch(() => props.p, (p) => {
  ijazah.nomorIjazah = p?.kelulusan?.nomorIjazah ?? ''
  ijazah.diserahkan = p?.kelulusan?.diserahkan ?? ''
  error.value = null
}, { immediate: true })
async function simpan() {
  busy.value = true
  error.value = null
  try {
    await props.simpanIjazah({ ...ijazah })
  }
  catch (e) {
    error.value = e instanceof Error ? e.message : 'Gagal menyimpan.'
  }
  finally {
    busy.value = false
  }
}
</script>

<template>
  <Sheet v-model:open="open">
    <SheetContent class="gap-0 p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-xl">
      <template v-if="p">
        <SheetHeader class="border-b p-5">
          <SheetTitle>{{ p.mahasiswa.nama }}</SheetTitle>
          <SheetDescription>{{ p.mahasiswa.nim }} · {{ p.mahasiswa.prodi }} · {{ p.mahasiswa.fakultas }}</SheetDescription>
        </SheetHeader>
        <div class="flex-1 space-y-6 overflow-y-auto p-5">
          <div class="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <YudisiumBadge :tahap="p.tahap" /> {{ p.periode }}
          </div>
          <Alert v-if="p.tahap === 'dikembalikan'" variant="destructive" class="border-destructive/30 bg-destructive/5">
            <CircleAlert />
            <AlertTitle>Dikembalikan ke mahasiswa</AlertTitle>
            <AlertDescription>{{ p.catatan }}</AlertDescription>
          </Alert>

          <HasilStudiCard :hasil="p.hasil" :resmi="!!p.kelulusan" />
          <p v-if="p.kelulusan" class="text-sm">
            Ditetapkan lulus {{ formatTanggal(p.kelulusan.tanggal) }} dengan SK <span class="font-medium">{{ p.kelulusan.noSk }}</span>.
          </p>

          <section>
            <p class="mb-3 text-sm font-medium">
              Data yang tercetak di ijazah
            </p>
            <BiodataIjazah :m="p.mahasiswa" />
          </section>

          <section v-if="p.syarat.length">
            <p class="mb-2 text-sm font-medium">
              Syarat lulus
            </p>
            <SyaratList :syarat="p.syarat" />
          </section>

          <section>
            <p class="mb-2 text-sm font-medium">
              Dokumen
            </p>
            <ul class="divide-y rounded-lg border">
              <li v-for="dok in p.dokumen" :key="dok.id" class="flex items-center gap-3 px-3 py-2 text-sm">
                <FileText v-if="p.berkas[dok.id]" class="size-4 shrink-0 text-primary" />
                <CircleX v-else class="size-4 shrink-0 text-muted-foreground" />
                <div class="min-w-0">
                  <p>{{ dok.nama }}</p>
                  <p class="truncate text-xs text-muted-foreground">
                    {{ p.berkas[dok.id]?.nama ?? (dok.wajib ? 'Belum diunggah' : 'Tidak diunggah (opsional)') }}
                  </p>
                </div>
              </li>
            </ul>
          </section>

          <PutusanForm v-if="p.tahap === 'diajukan'" :key="p.id" judul="Hasil pemeriksaan" label-setuju="Berkas lengkap" label-tolak="Kembalikan" :aksi="verifikasi" />
          <PutusanForm v-else-if="p.tahap === 'diverifikasi'" :key="`${p.id}-ulang`" judul="Ada yang perlu diperbaiki?" label-tolak="Kembalikan" :aksi="verifikasi" />

          <form v-if="p.kelulusan && bolehIjazah" class="space-y-4 rounded-lg border p-4" novalidate @submit.prevent="simpan">
            <p class="font-medium">
              Ijazah
            </p>
            <Alert v-if="error" variant="destructive" class="border-destructive/30 bg-destructive/5">
              <CircleAlert />
              <AlertDescription>{{ error }}</AlertDescription>
            </Alert>
            <div class="grid gap-4 sm:grid-cols-2">
              <div class="space-y-1.5">
                <Label for="ij-nomor">Nomor ijazah nasional</Label>
                <Input id="ij-nomor" v-model="ijazah.nomorIjazah" class="h-9" />
              </div>
              <div class="space-y-1.5">
                <Label for="ij-serah">Tanggal diserahkan (opsional)</Label>
                <Input id="ij-serah" v-model="ijazah.diserahkan" type="date" class="h-9" />
              </div>
            </div>
            <div class="flex justify-end">
              <Button type="submit" :disabled="busy">
                <Loader2 v-if="busy" class="animate-spin" /> Simpan data ijazah
              </Button>
            </div>
          </form>
          <p v-else-if="p.kelulusan" class="text-sm text-muted-foreground">
            Nomor ijazah: {{ p.kelulusan.nomorIjazah ?? 'belum diisi fakultas' }}
          </p>

          <section>
            <p class="mb-3 text-sm font-medium">
              Riwayat
            </p>
            <KpRiwayat :riwayat="p.riwayat" />
          </section>
        </div>
      </template>
    </SheetContent>
  </Sheet>
</template>
