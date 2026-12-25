<script setup lang="ts">
import type { KpView } from '@/types/kp'
import { Check, CircleCheck, CircleX, Loader2, MessageSquareWarning, Search, UsersRound } from '@lucide/vue'
import { computed, onMounted, ref } from 'vue'
import { toast } from 'vue-sonner'
import KpRingkasan from '@/components/akademik/kp/KpRingkasan.vue'
import KpRiwayat from '@/components/akademik/kp/KpRiwayat.vue'
import KpStatusBadge from '@/components/akademik/kp/KpStatusBadge.vue'
import KpStepper from '@/components/akademik/kp/KpStepper.vue'
import LogbookList from '@/components/akademik/kp/LogbookList.vue'
import PageHeader from '@/components/akademik/PageHeader.vue'
import PageState from '@/components/akademik/PageState.vue'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { useKpBimbinganStore } from '@/stores/kp'

const store = useKpBimbinganStore()
onMounted(() => store.load())

const tab = ref<'tindakan' | 'semua'>('tindakan')
const cari = ref('')
const perluTindakan = computed(() => (store.items ?? []).filter(k => k.menunggu === 'pembimbing'))
const daftar = computed(() => {
  const q = cari.value.toLowerCase().trim()
  return (tab.value === 'tindakan' ? perluTindakan.value : store.items ?? [])
    .filter(k => !q || `${k.mahasiswa.nim} ${k.mahasiswa.nama} ${k.instansi.nama}`.toLowerCase().includes(q))
})
function jumlahMenunggu(k: KpView) {
  return k.logbook.filter(l => l.status === 'menunggu').length + (k.seminar.status === 'menunggu-pembimbing' ? 1 : 0)
}

// ----- detail -----
const open = ref(false)
const aktifId = ref<string | null>(null)
const aktif = computed(() => store.items?.find(k => k.id === aktifId.value) ?? null)
function buka(k: KpView) {
  aktifId.value = k.id
  revisiId.value = null
  catatanSeminar.value = ''
  open.value = true
}

const busy = ref<string | null>(null)
const revisiId = ref<string | null>(null)
const catatanRevisi = ref('')
async function review(logId: string, status: 'disetujui' | 'revisi') {
  if (!aktif.value)
    return
  busy.value = logId + status
  try {
    await store.reviewLogbook(aktif.value.id, logId, status, status === 'revisi' ? catatanRevisi.value : undefined)
    toast.success(status === 'disetujui' ? 'Logbook disetujui.' : 'Permintaan revisi terkirim.')
    revisiId.value = null
    catatanRevisi.value = ''
  }
  catch (e) {
    toast.error(e instanceof Error ? e.message : 'Gagal menyimpan.')
  }
  finally {
    busy.value = null
  }
}

const catatanSeminar = ref('')
async function putuskanSeminar(setuju: boolean) {
  if (!aktif.value)
    return
  busy.value = setuju ? 'sem-ok' : 'sem-no'
  try {
    await store.putuskanSeminar(aktif.value.id, setuju, catatanSeminar.value)
    toast.success(setuju ? 'Pendaftaran seminar disetujui. Admin prodi akan menjadwalkan.' : 'Pendaftaran seminar dikembalikan.')
    catatanSeminar.value = ''
  }
  catch (e) {
    toast.error(e instanceof Error ? e.message : 'Gagal menyimpan.')
  }
  finally {
    busy.value = null
  }
}
</script>

<template>
  <div class="mx-auto max-w-7xl space-y-5 p-4 sm:p-6">
    <PageHeader title="Bimbingan KP" description="Periksa logbook bimbingan dan pendaftaran seminar mahasiswa yang Anda bimbing." />

    <PageState :loading="store.loading" :error="store.error" :ready="!!store.items" error-title="Gagal memuat bimbingan KP" @retry="store.load()">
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
            placeholder="Cari mahasiswa atau instansi…"
            class="h-9 w-full rounded-lg border border-input bg-card pr-3 pl-8 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          >
        </div>
      </div>

      <div v-if="!daftar.length" class="mt-4 flex flex-col items-center rounded-xl border border-dashed px-6 py-14 text-center">
        <UsersRound class="size-6 text-muted-foreground" />
        <p class="mt-3 font-medium">
          {{ tab === 'tindakan' ? 'Tidak ada yang perlu ditindaklanjuti' : 'Belum ada mahasiswa bimbingan' }}
        </p>
      </div>
      <ul v-else class="mt-4 grid gap-3 lg:grid-cols-2">
        <li v-for="k in daftar" :key="k.id">
          <button
            type="button"
            class="flex w-full flex-col gap-3 rounded-xl bg-card p-4 text-left ring-1 ring-foreground/10 transition-shadow outline-none hover:shadow-md hover:ring-primary/40 focus-visible:ring-3 focus-visible:ring-ring/50"
            @click="buka(k)"
          >
            <div class="flex items-start justify-between gap-3">
              <div class="min-w-0">
                <p class="font-semibold">
                  {{ k.mahasiswa.nama }}
                </p>
                <p class="text-xs text-muted-foreground">
                  {{ k.mahasiswa.nim }} · {{ k.mahasiswa.prodi }}
                </p>
              </div>
              <span v-if="jumlahMenunggu(k)" class="shrink-0 rounded-full bg-amber-500/15 px-2 py-0.5 text-xs font-medium text-amber-700">
                {{ jumlahMenunggu(k) }} menunggu
              </span>
            </div>
            <p class="truncate text-sm">
              {{ k.instansi.nama }} · <span class="text-muted-foreground">{{ k.pengajuan.topik }}</span>
            </p>
            <KpStepper :tahap="k.tahap" />
            <KpStatusBadge :kp="k" untuk="pembimbing" />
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
            <KpStepper :tahap="aktif.tahap" />

            <!-- Persetujuan seminar -->
            <section v-if="aktif.seminar.status === 'menunggu-pembimbing'" class="space-y-3 rounded-lg border border-amber-500/40 bg-amber-500/5 p-4">
              <p class="font-medium">
                Pendaftaran seminar menunggu persetujuan Anda
              </p>
              <p class="text-sm">
                {{ aktif.seminar.judulLaporan }} <span class="text-muted-foreground">· {{ aktif.seminar.draftLaporan?.nama }}</span>
              </p>
              <div class="space-y-1.5">
                <Label for="cat-sem">Catatan (wajib bila dikembalikan)</Label>
                <Textarea id="cat-sem" v-model="catatanSeminar" class="min-h-16 bg-card" />
              </div>
              <div class="flex justify-end gap-2">
                <Button variant="outline" class="text-destructive" :disabled="!!busy" @click="putuskanSeminar(false)">
                  <Loader2 v-if="busy === 'sem-no'" class="animate-spin" /><CircleX v-else /> Kembalikan
                </Button>
                <Button :disabled="!!busy" @click="putuskanSeminar(true)">
                  <Loader2 v-if="busy === 'sem-ok'" class="animate-spin" /><CircleCheck v-else /> Setujui seminar
                </Button>
              </div>
            </section>

            <section>
              <p class="mb-2 text-sm font-medium">
                Logbook bimbingan · {{ aktif.logbookDisetujui }}/{{ aktif.minimalBimbingan }} disetujui
              </p>
              <LogbookList :items="aktif.logbook">
                <template #aksi="{ entry }">
                  <div v-if="entry.status === 'menunggu'" class="flex flex-col items-end gap-2">
                    <div class="flex gap-2">
                      <Button variant="outline" size="sm" :disabled="!!busy" @click="revisiId = revisiId === entry.id ? null : entry.id">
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
              </LogbookList>
            </section>

            <section>
              <p class="mb-2 text-sm font-medium">
                Ringkasan KP
              </p>
              <KpRingkasan :kp="aktif" />
            </section>

            <section>
              <p class="mb-3 text-sm font-medium">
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
