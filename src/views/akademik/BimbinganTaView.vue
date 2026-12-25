<script setup lang="ts">
import type { TaView } from '@/types/ta'
import { Check, CircleCheck, CircleX, FileText, Loader2, MessageSquareWarning, Search, UsersRound } from '@lucide/vue'
import { computed, onMounted, ref } from 'vue'
import { toast } from 'vue-sonner'
import KpRiwayat from '@/components/akademik/kp/KpRiwayat.vue'
import KpStatusBadge from '@/components/akademik/kp/KpStatusBadge.vue'
import PageHeader from '@/components/akademik/PageHeader.vue'
import PageState from '@/components/akademik/PageState.vue'
import TaLogbook from '@/components/akademik/ta/TaLogbook.vue'
import TaRingkasan from '@/components/akademik/ta/TaRingkasan.vue'
import TahapStepper from '@/components/akademik/TahapStepper.vue'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { useTaBimbinganStore } from '@/stores/ta'

const store = useTaBimbinganStore()
onMounted(() => store.load())

// ----- tugas milik dosen ini saja (bukan pembimbing lain) -----
/** Pendaftaran ujian yang menunggu persetujuan dosen ini */
const ujianMenunggu = (t: TaView) => t.ujian.find(u => u.status === 'menunggu-pembimbing' && u.persetujuan.some(p => p.dosenId === store.dosenId && p.status === 'menunggu'))
const jumlahMenunggu = (t: TaView) => t.logbook.filter(l => l.status === 'menunggu' && l.pembimbingId === store.dosenId).length + (ujianMenunggu(t) ? 1 : 0)
const posisi = (t: TaView) => t.pembimbing.findIndex(p => p.id === store.dosenId) + 1

const tab = ref<'tindakan' | 'semua'>('tindakan')
const cari = ref('')
const perluTindakan = computed(() => (store.items ?? []).filter(jumlahMenunggu))
const daftar = computed(() => {
  const q = cari.value.toLowerCase().trim()
  return (tab.value === 'tindakan' ? perluTindakan.value : store.items ?? [])
    .filter(t => !q || `${t.mahasiswa.nim} ${t.mahasiswa.nama} ${t.pengajuan.judul}`.toLowerCase().includes(q))
})

// ----- detail -----
const open = ref(false)
const aktifId = ref<string | null>(null)
const aktif = computed(() => store.items?.find(t => t.id === aktifId.value) ?? null)
const ujianAktif = computed(() => aktif.value && ujianMenunggu(aktif.value))
const busy = ref<string | null>(null)
const revisiId = ref<string | null>(null)
const catatanRevisi = ref('')
const catatanUjian = ref('')
function buka(t: TaView) {
  aktifId.value = t.id
  revisiId.value = null
  catatanRevisi.value = ''
  catatanUjian.value = ''
  open.value = true
}
function bukaRevisi(id: string) {
  revisiId.value = revisiId.value === id ? null : id
  catatanRevisi.value = ''
}

async function aksi(key: string, fn: () => Promise<void>, sukses: string) {
  busy.value = key
  try {
    await fn()
    toast.success(sukses)
    revisiId.value = null
    catatanUjian.value = ''
  }
  catch (e) {
    toast.error(e instanceof Error ? e.message : 'Gagal menyimpan.')
  }
  finally {
    busy.value = null
  }
}
const review = (logId: string, status: 'disetujui' | 'revisi') => aksi(logId + status, () => store.reviewLogbook(aktifId.value!, logId, status, status === 'revisi' ? catatanRevisi.value : undefined), status === 'disetujui' ? 'Bimbingan disetujui.' : 'Permintaan revisi terkirim.')
const putuskan = (setuju: boolean) => aksi(setuju ? 'uji-ok' : 'uji-no', () => store.putuskanUjian(aktifId.value!, setuju, catatanUjian.value), setuju ? 'Pendaftaran ujian disetujui.' : 'Pendaftaran ujian dikembalikan.')
</script>

<template>
  <div class="mx-auto max-w-7xl space-y-5 p-4 sm:p-6">
    <PageHeader title="Bimbingan Tugas Akhir" description="Periksa catatan bimbingan dan pendaftaran ujian mahasiswa yang Anda bimbing." />

    <PageState :loading="store.loading" :error="store.error" :ready="!!store.items" error-title="Gagal memuat bimbingan tugas akhir" @retry="store.load()">
      <div class="flex flex-wrap items-center gap-2">
        <Tabs v-model="tab">
          <TabsList>
            <TabsTrigger value="tindakan">
              Perlu tindakan <span class="ml-1 rounded-full bg-amber-500/15 px-1.5 text-[11px] text-amber-700">{{ perluTindakan.length }}</span>
            </TabsTrigger>
            <TabsTrigger value="semua">
              Semua ({{ store.items?.length ?? 0 }})
            </TabsTrigger>
          </TabsList>
        </Tabs>
        <div class="relative ml-auto w-full sm:w-64">
          <Search class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            v-model="cari"
            type="search"
            placeholder="Cari mahasiswa atau judul…"
            class="h-9 w-full rounded-lg border border-input bg-card pr-3 pl-8 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          >
        </div>
      </div>

      <div v-if="!daftar.length" class="mt-4 flex flex-col items-center rounded-xl border border-dashed px-6 py-14 text-center">
        <UsersRound class="size-6 text-muted-foreground" />
        <p class="mt-3 font-medium">
          {{ cari ? 'Tidak ditemukan' : tab === 'tindakan' ? 'Tidak ada yang perlu ditindaklanjuti' : 'Belum ada mahasiswa bimbingan' }}
        </p>
      </div>
      <ul v-else class="mt-4 grid gap-3 lg:grid-cols-2">
        <li v-for="t in daftar" :key="t.id" class="min-w-0">
          <button
            type="button"
            class="flex h-full w-full flex-col gap-3 rounded-xl bg-card p-4 text-left ring-1 ring-foreground/10 transition-shadow outline-none hover:shadow-md hover:ring-primary/40 focus-visible:ring-3 focus-visible:ring-ring/50"
            @click="buka(t)"
          >
            <div class="flex items-start justify-between gap-3">
              <div class="min-w-0">
                <p class="font-semibold">
                  {{ t.mahasiswa.nama }}
                </p>
                <p class="text-xs text-muted-foreground">
                  {{ t.mahasiswa.nim }} · {{ t.mahasiswa.prodi }} · Anda Pembimbing {{ posisi(t) }}
                </p>
              </div>
              <span v-if="jumlahMenunggu(t)" class="shrink-0 rounded-full bg-amber-500/15 px-2 py-0.5 text-xs font-medium text-amber-700">
                {{ jumlahMenunggu(t) }} menunggu
              </span>
            </div>
            <p class="line-clamp-2 text-sm">
              {{ t.pengajuan.judul }}
            </p>
            <div class="mt-auto w-full space-y-3">
              <TahapStepper :langkah="t.langkah" :aktif="t.tahap" />
              <KpStatusBadge :kp="t" :untuk="jumlahMenunggu(t) ? 'pembimbing' : undefined" />
            </div>
          </button>
        </li>
      </ul>
    </PageState>

    <Sheet v-model:open="open">
      <SheetContent class="gap-0 p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-2xl">
        <template v-if="aktif">
          <SheetHeader class="border-b p-5">
            <SheetTitle>{{ aktif.mahasiswa.nama }}</SheetTitle>
            <SheetDescription>{{ aktif.mahasiswa.nim }} · {{ aktif.mahasiswa.prodi }} · {{ aktif.ringkasStatus }}</SheetDescription>
          </SheetHeader>
          <div class="flex-1 space-y-6 overflow-y-auto p-5">
            <TahapStepper :langkah="aktif.langkah" :aktif="aktif.tahap" />

            <!-- Persetujuan pendaftaran ujian -->
            <section v-if="ujianAktif" class="space-y-3 rounded-lg border border-amber-500/40 bg-amber-500/5 p-4">
              <p class="font-medium">
                Pendaftaran {{ ujianAktif.label }} menunggu persetujuan Anda
              </p>
              <p class="flex items-center gap-1.5 text-sm text-muted-foreground">
                <FileText class="size-4 shrink-0" /> <span class="truncate">{{ ujianAktif.naskah?.nama }}</span>
              </p>
              <div class="space-y-1.5">
                <Label for="cat-uji">Catatan (wajib bila dikembalikan)</Label>
                <Textarea id="cat-uji" v-model="catatanUjian" class="min-h-16 bg-card" />
              </div>
              <div class="flex justify-end gap-2">
                <Button variant="outline" class="text-destructive" :disabled="!!busy" @click="putuskan(false)">
                  <Loader2 v-if="busy === 'uji-no'" class="animate-spin" /><CircleX v-else /> Kembalikan
                </Button>
                <Button :disabled="!!busy" @click="putuskan(true)">
                  <Loader2 v-if="busy === 'uji-ok'" class="animate-spin" /><CircleCheck v-else /> Setujui ujian
                </Button>
              </div>
            </section>

            <section>
              <p class="mb-3 font-medium">
                Bimbingan
              </p>
              <TaLogbook :ta="aktif">
                <template #aksi="{ entry }">
                  <div v-if="entry.status === 'menunggu' && entry.pembimbingId === store.dosenId" class="flex flex-col items-end gap-2">
                    <div class="flex gap-2">
                      <Button variant="outline" size="sm" :disabled="!!busy" @click="bukaRevisi(entry.id)">
                        <MessageSquareWarning /> Revisi
                      </Button>
                      <Button size="sm" :disabled="!!busy" @click="review(entry.id, 'disetujui')">
                        <Loader2 v-if="busy === `${entry.id}disetujui`" class="animate-spin" /><Check v-else /> Setujui
                      </Button>
                    </div>
                    <div v-if="revisiId === entry.id" class="w-64 space-y-2">
                      <Textarea v-model="catatanRevisi" placeholder="Apa yang perlu diperbaiki?" class="min-h-16" />
                      <Button size="sm" variant="destructive" class="w-full" :disabled="!!busy || !catatanRevisi.trim()" @click="review(entry.id, 'revisi')">
                        Kirim permintaan revisi
                      </Button>
                    </div>
                  </div>
                </template>
              </TaLogbook>
            </section>

            <section>
              <p class="mb-3 font-medium">
                Rincian penelitian
              </p>
              <TaRingkasan :ta="aktif" />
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
