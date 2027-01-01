<script setup lang="ts">
import type { PutusanInput } from '@/services/akademik/layanan.service'
import type { MahasiswaStatusRow, PermohonanView } from '@/types/layanan'
import { computed, onMounted, ref } from 'vue'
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
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { formatAngka } from '@/lib/format'
import { useMahasiswaWaliStore } from '@/stores/layanan'

const store = useMahasiswaWaliStore()
onMounted(() => store.load())
const tab = ref('mahasiswa')
const menunggu = computed(() => (store.permohonan ?? []).filter(p => p.tahap === 'wali').length)

const permohonanOpen = ref(false)
const permohonanId = ref('')
const permohonan = computed(() => store.permohonan?.find(p => p.id === permohonanId.value))
function bukaPermohonan(p: PermohonanView) {
  permohonanId.value = p.id
  permohonanOpen.value = true
}
async function putuskan(input: PutusanInput) {
  await store.putuskan(permohonanId.value, input)
  toast.success(input.setuju ? 'Permohonan diteruskan ke admin.' : 'Permohonan ditolak.')
}

const mhsOpen = ref(false)
const mhsId = ref('')
const mhs = computed(() => store.mahasiswa?.find(m => m.id === mhsId.value))
function bukaMahasiswa(m: MahasiswaStatusRow) {
  mhsId.value = m.id
  mhsOpen.value = true
}
</script>

<template>
  <div class="mx-auto max-w-6xl space-y-5 p-4 sm:p-6">
    <PageHeader title="Mahasiswa Wali" description="Pantau kemajuan studi mahasiswa wali Anda dan tinjau permohonan perubahan statusnya." />

    <PageState :loading="store.loading" :error="store.error" :ready="!!store.mahasiswa" error-title="Gagal memuat mahasiswa wali" @retry="store.load()">
      <Tabs v-model="tab" class="gap-4">
        <TabsList>
          <TabsTrigger value="mahasiswa">
            Daftar mahasiswa
          </TabsTrigger>
          <TabsTrigger value="permohonan">
            Permohonan
            <span v-if="menunggu" class="rounded-full bg-amber-500/15 px-1.5 text-xs font-medium text-amber-700 dark:text-amber-400">{{ menunggu }}</span>
          </TabsTrigger>
        </TabsList>
        <TabsContent value="mahasiswa">
          <MahasiswaTabel :items="store.mahasiswa ?? []" @buka="bukaMahasiswa" />
        </TabsContent>
        <TabsContent value="permohonan">
          <PermohonanTabel :items="store.permohonan ?? []" :perlu-tindakan="p => p.tahap === 'wali'" @buka="bukaPermohonan" />
        </TabsContent>
      </Tabs>
    </PageState>

    <Sheet v-model:open="permohonanOpen">
      <SheetContent class="gap-0 p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-xl">
        <template v-if="permohonan">
          <SheetHeader class="border-b p-5">
            <SheetTitle>{{ permohonan.namaJenis }}</SheetTitle>
            <SheetDescription>{{ permohonan.mahasiswa.nama }} · {{ permohonan.mahasiswa.nim }}</SheetDescription>
          </SheetHeader>
          <div class="flex-1 space-y-6 overflow-y-auto p-5">
            <PermohonanBadge :p="permohonan" />
            <PermohonanDetail :p="permohonan" peninjau />
            <PutusanForm v-if="permohonan.tahap === 'wali'" :key="permohonan.id" judul="Persetujuan dosen wali" label-setuju="Setujui & teruskan" :aksi="putuskan" />
          </div>
        </template>
      </SheetContent>
    </Sheet>

    <Sheet v-model:open="mhsOpen">
      <SheetContent class="gap-0 p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-md">
        <template v-if="mhs">
          <SheetHeader class="border-b p-5">
            <SheetTitle>{{ mhs.nama }}</SheetTitle>
            <SheetDescription>{{ mhs.nim }} · {{ mhs.prodi }} · Angkatan {{ mhs.angkatan }}</SheetDescription>
          </SheetHeader>
          <div class="flex-1 space-y-6 overflow-y-auto p-5">
            <StatusMahasiswaBadge :kode="mhs.statusKode" :label="mhs.status" />
            <dl class="grid grid-cols-2 gap-4 text-sm">
              <div v-for="[label, isi] in [['Semester', `${mhs.semesterKe} dari maksimal ${mhs.batasSemester}`], ['IPK', mhs.sksLulus ? formatAngka(mhs.ipk, 2) : '—'], ['SKS lulus', String(mhs.sksLulus)], ['KRS semester ini', mhs.krs]]" :key="label">
                <dt class="text-xs text-muted-foreground">
                  {{ label }}
                </dt>
                <dd class="font-medium">
                  {{ isi }}
                </dd>
              </div>
            </dl>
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
