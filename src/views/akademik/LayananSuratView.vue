<script setup lang="ts">
import type { PutusanInput } from '@/services/akademik/layanan.service'
import type { PermohonanView } from '@/types/layanan'
import { Printer } from '@lucide/vue'
import { computed, onMounted, ref } from 'vue'
import { toast } from 'vue-sonner'
import PermohonanDetail from '@/components/akademik/layanan/PermohonanDetail.vue'
import PermohonanTabel from '@/components/akademik/layanan/PermohonanTabel.vue'
import PutusanForm from '@/components/akademik/layanan/PutusanForm.vue'
import SuratDokumen from '@/components/akademik/layanan/SuratDokumen.vue'
import PageHeader from '@/components/akademik/PageHeader.vue'
import PageState from '@/components/akademik/PageState.vue'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { useLayananAdminStore } from '@/stores/layanan'

const store = useLayananAdminStore()
onMounted(() => store.load('surat'))

const open = ref(false)
const aktifId = ref('')
const aktif = computed(() => store.permohonan?.find(p => p.id === aktifId.value))
function buka(p: PermohonanView) {
  aktifId.value = p.id
  open.value = true
}
async function putuskan(input: PutusanInput) {
  const p = await store.putuskan(aktifId.value, input)
  toast.success(input.setuju ? `Surat terbit dengan nomor ${p.surat?.nomor}.` : 'Permohonan ditolak.')
}
</script>

<template>
  <div class="mx-auto max-w-6xl space-y-5 p-4 sm:p-6">
    <PageHeader title="Layanan Surat" description="Periksa permohonan surat mahasiswa, lalu terbitkan. Nomor surat dibuat otomatis.">
      <template #actions>
        <Button variant="outline" as-child>
          <RouterLink :to="{ name: 'akademik-master-entity', params: { entity: 'jenis-surat' } }">
            Jenis & isi surat
          </RouterLink>
        </Button>
      </template>
    </PageHeader>

    <PageState :loading="store.loading" :error="store.error" :ready="!!store.permohonan" error-title="Gagal memuat permohonan" @retry="store.load('surat')">
      <PermohonanTabel :items="store.permohonan ?? []" :perlu-tindakan="p => p.tahap === 'admin'" @buka="buka" />
    </PageState>

    <Sheet v-model:open="open">
      <SheetContent class="gap-0 p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-2xl">
        <template v-if="aktif">
          <SheetHeader class="border-b p-5">
            <SheetTitle>{{ aktif.namaJenis }}</SheetTitle>
            <SheetDescription>{{ aktif.mahasiswa.nama }} · {{ aktif.mahasiswa.nim }} · {{ aktif.mahasiswa.prodi }}</SheetDescription>
          </SheetHeader>
          <div class="flex-1 space-y-6 overflow-y-auto p-5">
            <PutusanForm v-if="aktif.tahap === 'admin'" :key="aktif.id" judul="Terbitkan surat ini?" label-setuju="Terbitkan surat" :aksi="putuskan" />
            <section v-if="aktif.surat">
              <div class="mb-2 flex items-center justify-between gap-2">
                <p class="text-sm font-medium">
                  {{ aktif.surat.nomor ? 'Surat terbit' : 'Pratinjau surat' }}
                </p>
                <Button v-if="aktif.surat.nomor" variant="outline" size="sm" as-child>
                  <RouterLink :to="{ name: 'akademik-surat-cetak', params: { id: aktif.id } }">
                    <Printer /> Cetak
                  </RouterLink>
                </Button>
              </div>
              <SuratDokumen :surat="aktif.surat" class="rounded-lg text-xs ring-1 ring-foreground/10 sm:p-8" />
            </section>
            <PermohonanDetail :p="aktif" peninjau />
          </div>
        </template>
      </SheetContent>
    </Sheet>
  </div>
</template>
