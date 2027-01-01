<script setup lang="ts">
import type { PutusanInput } from '@/services/akademik/layanan.service'
import type { IjazahInput, PesertaView, TetapkanInput } from '@/types/yudisium'
import { GraduationCap, Info, Printer, Search } from '@lucide/vue'
import { computed, onMounted, ref, watch } from 'vue'
import { toast } from 'vue-sonner'
import PageHeader from '@/components/akademik/PageHeader.vue'
import PageState from '@/components/akademik/PageState.vue'
import PenetapanDialog from '@/components/akademik/yudisium/PenetapanDialog.vue'
import PesertaSheet from '@/components/akademik/yudisium/PesertaSheet.vue'
import YudisiumBadge from '@/components/akademik/yudisium/YudisiumBadge.vue'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { levelOf } from '@/lib/admin-scope'
import { formatAngka, formatTanggal } from '@/lib/format'
import { useAuthStore } from '@/stores/auth'
import { useYudisiumAdminStore } from '@/stores/yudisium'

const store = useYudisiumAdminStore()
const auth = useAuthStore()
onMounted(() => store.load())

/** Kelulusan ditetapkan fakultas atau universitas; prodi hanya memeriksa berkas. */
const bolehTetapkan = computed(() => levelOf(auth.user?.adminScope) !== 'prodi')

type Tab = 'periksa' | 'penetapan' | 'perbaikan' | 'lulusan'
const tahapTab = { periksa: 'diajukan', penetapan: 'diverifikasi', perbaikan: 'dikembalikan', lulusan: 'lulus' } as const
const tab = ref<Tab>('periksa')
const cari = ref('')
const jumlah = (t: Tab) => (store.peserta ?? []).filter(p => p.tahap === tahapTab[t]).length
const daftar = computed(() => {
  const q = cari.value.toLowerCase().trim()
  return (store.peserta ?? []).filter(p => p.tahap === tahapTab[tab.value] && (!q || `${p.mahasiswa.nim} ${p.mahasiswa.nama} ${p.mahasiswa.prodi} ${p.kelulusan?.noSk ?? ''}`.toLowerCase().includes(q)))
})
/** Lulusan dikelompokkan per SK, terbaru dulu. */
const perSk = computed(() => {
  const map = new Map<string, PesertaView[]>()
  for (const p of daftar.value) {
    if (p.kelulusan)
      map.set(p.kelulusan.noSk, [...(map.get(p.kelulusan.noSk) ?? []), p])
  }
  return [...map].map(([noSk, items]) => ({ noSk, items, tanggal: items[0]!.kelulusan!.tanggal, fakultas: items[0]!.mahasiswa.fakultas, periode: items[0]!.periode }))
    .sort((a, b) => b.tanggal.localeCompare(a.tanggal) || a.noSk.localeCompare(b.noSk))
})

// ----- pilih untuk ditetapkan -----
const dipilih = ref<string[]>([])
watch([tab, cari], () => (dipilih.value = []))
const bisaPilih = computed(() => tab.value === 'penetapan' && bolehTetapkan.value)
const pesertaDipilih = computed(() => daftar.value.filter(p => dipilih.value.includes(p.id)))
const semuaDipilih = computed(() => !!daftar.value.length && pesertaDipilih.value.length === daftar.value.length)
function pilih(id: string, v: boolean) {
  dipilih.value = v ? [...dipilih.value, id] : dipilih.value.filter(x => x !== id)
}
const penetapanOpen = ref(false)
async function tetapkan(input: TetapkanInput) {
  await store.tetapkan(input)
  toast.success(`${input.ids.length} mahasiswa ditetapkan lulus.`)
  tab.value = 'lulusan'
}

// ----- detail -----
const open = ref(false)
const aktifId = ref('')
const aktif = computed(() => store.peserta?.find(p => p.id === aktifId.value))
function buka(p: PesertaView) {
  aktifId.value = p.id
  open.value = true
}
async function verifikasi(input: PutusanInput) {
  await store.verifikasi(aktifId.value, input)
  toast.success(input.setuju ? 'Berkas lengkap, menunggu penetapan fakultas.' : 'Pendaftaran dikembalikan ke mahasiswa.')
}
async function simpanIjazah(input: IjazahInput) {
  await store.simpanIjazah(aktifId.value, input)
  toast.success('Data ijazah disimpan.')
}
</script>

<template>
  <div class="mx-auto max-w-6xl space-y-5 p-4 sm:p-6">
    <PageHeader title="Yudisium & Kelulusan" description="Periksa berkas calon lulusan, tetapkan kelulusan dengan SK, lalu catat ijazahnya." />

    <PageState :loading="store.loading" :error="store.error" :ready="!!store.peserta" error-title="Gagal memuat peserta yudisium" @retry="store.load()">
      <div class="space-y-4">
        <div class="flex flex-wrap items-center gap-2">
          <div class="max-w-full overflow-x-auto">
            <Tabs v-model="tab">
              <TabsList>
                <TabsTrigger value="periksa">
                  Perlu diperiksa ({{ jumlah('periksa') }})
                </TabsTrigger>
                <TabsTrigger value="penetapan">
                  Siap ditetapkan ({{ jumlah('penetapan') }})
                </TabsTrigger>
                <TabsTrigger value="perbaikan">
                  Perbaikan ({{ jumlah('perbaikan') }})
                </TabsTrigger>
                <TabsTrigger value="lulusan">
                  Lulusan ({{ jumlah('lulusan') }})
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
          <div class="relative w-full sm:ml-auto sm:w-64">
            <Search class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              v-model="cari"
              type="search"
              placeholder="Cari mahasiswa, prodi, atau SK…"
              class="h-9 w-full rounded-lg border border-input bg-card pr-3 pl-8 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            >
          </div>
        </div>

        <p v-if="tab === 'penetapan' && !bolehTetapkan" class="flex gap-2 rounded-lg border px-4 py-3 text-sm text-muted-foreground">
          <Info class="mt-0.5 size-4 shrink-0" /> Kelulusan ditetapkan di tingkat fakultas. Anda masih bisa mengembalikan berkas dari sini.
        </p>
        <div v-if="bisaPilih && daftar.length" class="flex flex-wrap items-center gap-3 rounded-lg border bg-card px-4 py-2.5 text-sm">
          <p class="min-w-0 flex-1 basis-48 text-muted-foreground">
            {{ pesertaDipilih.length ? `${pesertaDipilih.length} peserta dipilih` : 'Pilih peserta yang akan ditetapkan dalam satu SK.' }}
          </p>
          <Button size="sm" :disabled="!pesertaDipilih.length" @click="penetapanOpen = true">
            <GraduationCap /> Tetapkan kelulusan
          </Button>
        </div>

        <!-- ======== PENDAFTAR ======== -->
        <div v-if="tab !== 'lulusan'" class="overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10">
          <Table v-if="daftar.length">
            <TableHeader>
              <TableRow class="bg-muted/40 hover:bg-muted/40">
                <TableHead v-if="bisaPilih" class="w-10 pl-4">
                  <Checkbox aria-label="Pilih semua" :model-value="semuaDipilih" @update:model-value="v => (dipilih = v ? daftar.map(p => p.id) : [])" />
                </TableHead>
                <TableHead :class="bisaPilih ? '' : 'pl-4'">
                  Mahasiswa
                </TableHead>
                <TableHead class="text-right">
                  IPK
                </TableHead>
                <TableHead class="text-right">
                  SKS
                </TableHead>
                <TableHead>Perkiraan predikat</TableHead>
                <TableHead>Didaftarkan</TableHead>
                <TableHead class="pr-4">
                  Status
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow v-for="p in daftar" :key="p.id" class="cursor-pointer" tabindex="0" @click="buka(p)" @keydown.enter.self="buka(p)">
                <TableCell v-if="bisaPilih" class="pl-4" @click.stop>
                  <Checkbox :aria-label="`Pilih ${p.mahasiswa.nama}`" :model-value="dipilih.includes(p.id)" @update:model-value="v => pilih(p.id, !!v)" />
                </TableCell>
                <TableCell :class="bisaPilih ? '' : 'pl-4'">
                  <p class="font-medium">
                    {{ p.mahasiswa.nama }}
                  </p>
                  <p class="text-xs text-muted-foreground">
                    {{ p.mahasiswa.nim }} · {{ p.mahasiswa.prodi }}
                  </p>
                </TableCell>
                <TableCell class="text-right tabular-nums">
                  {{ formatAngka(p.hasil.ipk, 2) }}
                </TableCell>
                <TableCell class="text-right tabular-nums">
                  {{ p.hasil.sksLulus }}
                </TableCell>
                <TableCell>{{ p.hasil.predikat }}</TableCell>
                <TableCell class="whitespace-nowrap text-muted-foreground">
                  {{ formatTanggal(p.diajukan.slice(0, 10)) }}
                </TableCell>
                <TableCell class="pr-4">
                  <YudisiumBadge :tahap="p.tahap" />
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
          <p v-else class="px-4 py-12 text-center text-sm text-muted-foreground">
            {{ cari ? 'Tidak ada yang cocok dengan pencarian.' : tab === 'periksa' ? 'Tidak ada berkas yang perlu diperiksa.' : tab === 'penetapan' ? 'Tidak ada peserta yang menunggu penetapan.' : 'Tidak ada pendaftaran yang dikembalikan.' }}
          </p>
        </div>

        <!-- ======== LULUSAN PER SK ======== -->
        <template v-else>
          <p v-if="!perSk.length" class="rounded-xl bg-card px-4 py-12 text-center text-sm text-muted-foreground ring-1 ring-foreground/10">
            {{ cari ? 'Tidak ada yang cocok dengan pencarian.' : 'Belum ada lulusan.' }}
          </p>
          <section v-for="sk in perSk" :key="sk.noSk" class="overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10">
            <div class="flex flex-wrap items-center gap-x-4 gap-y-2 border-b px-4 py-3">
              <div class="min-w-0 flex-1 basis-60">
                <h2 class="font-medium">
                  SK {{ sk.noSk }}
                </h2>
                <p class="text-xs text-muted-foreground">
                  {{ sk.fakultas }} · {{ formatTanggal(sk.tanggal) }} · {{ sk.periode }}
                </p>
              </div>
              <Button variant="outline" size="sm" as-child>
                <RouterLink :to="{ name: 'akademik-daftar-lulusan', query: { sk: sk.noSk } }">
                  <Printer /> Daftar lulusan
                </RouterLink>
              </Button>
            </div>
            <Table>
              <TableHeader>
                <TableRow class="bg-muted/40 hover:bg-muted/40">
                  <TableHead class="pl-4">
                    Lulusan
                  </TableHead>
                  <TableHead class="text-right">
                    IPK
                  </TableHead>
                  <TableHead class="text-right">
                    Masa studi
                  </TableHead>
                  <TableHead>Predikat</TableHead>
                  <TableHead class="pr-4">
                    Ijazah
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow v-for="p in sk.items" :key="p.id" class="cursor-pointer" tabindex="0" @click="buka(p)" @keydown.enter="buka(p)">
                  <TableCell class="pl-4">
                    <p class="font-medium">
                      {{ p.mahasiswa.nama }}
                    </p>
                    <p class="text-xs text-muted-foreground">
                      {{ p.mahasiswa.nim }} · {{ p.mahasiswa.prodi }}
                    </p>
                  </TableCell>
                  <TableCell class="text-right tabular-nums">
                    {{ formatAngka(p.hasil.ipk, 2) }}
                  </TableCell>
                  <TableCell class="text-right whitespace-nowrap tabular-nums">
                    {{ p.hasil.masaStudi }} semester
                  </TableCell>
                  <TableCell>{{ p.hasil.predikat }}</TableCell>
                  <TableCell class="pr-4">
                    <p>{{ p.kelulusan?.nomorIjazah ?? 'Belum ada nomor' }}</p>
                    <p class="text-xs text-muted-foreground">
                      {{ p.kelulusan?.diserahkan ? `Diserahkan ${formatTanggal(p.kelulusan.diserahkan)}` : 'Belum diserahkan' }}
                    </p>
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </section>
        </template>
      </div>
    </PageState>

    <PesertaSheet v-model:open="open" :p="aktif" :boleh-ijazah="bolehTetapkan" :verifikasi="verifikasi" :simpan-ijazah="simpanIjazah" />
    <PenetapanDialog v-model:open="penetapanOpen" :peserta="pesertaDipilih" :aksi="tetapkan" />
  </div>
</template>
