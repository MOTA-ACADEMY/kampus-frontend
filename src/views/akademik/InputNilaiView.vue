<script setup lang="ts">
import type { KelasNilaiRow } from '@/types/nilai'
import { CalendarClock, ChevronRight, CircleCheck, FlaskConical, Lock } from '@lucide/vue'
import { computed, onMounted } from 'vue'
import MeterBar from '@/components/akademik/charts/MeterBar.vue'
import NilaiKelasBadge from '@/components/akademik/nilai/NilaiKelasBadge.vue'
import PageHeader from '@/components/akademik/PageHeader.vue'
import PageState from '@/components/akademik/PageState.vue'
import { Switch } from '@/components/ui/switch'
import { USE_MOCK } from '@/config/site'
import { formatRentang } from '@/lib/format'
import { statusKelasNilai } from '@/lib/nilai'
import { useNilaiStore } from '@/stores/nilai'

const store = useNilaiStore()
onMounted(() => store.load())

/** Kelas yang masih perlu dikerjakan di atas; kelas tanpa peserta paling bawah. */
const daftar = computed(() => {
  const urutan = (r: KelasNilaiRow) => (!r.peserta ? 3 : r.sumber !== 'dosen' ? 2 : r.status === 'terbit' ? 1 : 0)
  return [...store.items ?? []].sort((a, b) => urutan(a) - urutan(b) || a.kelas.semester - b.kelas.semester || a.kelas.kodeMk.localeCompare(b.kelas.kodeMk))
})
const dinilai = computed(() => (store.items ?? []).filter(r => r.sumber === 'dosen' && r.peserta))
</script>

<template>
  <div class="mx-auto max-w-5xl space-y-5 p-4 sm:p-6">
    <PageHeader title="Input Nilai" description="Isi nilai komponen kelas yang Anda ampu, lalu terbitkan ke KHS mahasiswa." />

    <PageState :loading="store.loading && !store.items" :error="store.error" :ready="!!store.items" error-title="Gagal memuat kelas" @retry="store.load()">
      <div v-if="store.jendela" class="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-xl bg-card px-4 py-3 text-sm ring-1 ring-foreground/10">
        <p class="flex items-center gap-2">
          <CalendarClock class="size-4 text-muted-foreground" />
          Masa input nilai:
          <span class="font-medium">{{ store.jendela.mulai ? formatRentang(store.jendela.mulai, store.jendela.selesai) : 'belum dijadwalkan' }}</span>
        </p>
        <p class="flex items-center gap-1.5" :class="store.jendela.buka ? 'text-emerald-700 dark:text-emerald-400' : 'text-muted-foreground'">
          <CircleCheck v-if="store.jendela.buka" class="size-4" /><Lock v-else class="size-4" />
          {{ store.jendela.buka ? (store.jendela.demoDibuka ? 'Dibuka (mode demo)' : 'Sedang dibuka') : 'Belum dibuka: nilai bisa disimpan sebagai draf, belum bisa diterbitkan' }}
        </p>
        <p class="text-muted-foreground sm:ml-auto">
          {{ dinilai.filter(r => r.status === 'terbit').length }} dari {{ dinilai.length }} kelas terbit
        </p>
      </div>

      <div
        v-if="USE_MOCK && store.jendela && (!store.jendela.buka || store.jendela.demoDibuka)"
        class="mt-3 flex flex-wrap items-center gap-3 rounded-lg border border-dashed border-amber-500/50 bg-amber-500/5 px-4 py-3 text-sm"
      >
        <FlaskConical class="size-4 shrink-0 text-amber-600" />
        <p class="min-w-0 flex-1 basis-60 text-muted-foreground">
          <span class="font-medium text-foreground">Mode demo.</span> Aktifkan untuk mencoba menerbitkan nilai di luar jadwal saat presentasi.
        </p>
        <label class="flex items-center gap-2 font-medium">
          <Switch :model-value="store.jendela.demoDibuka" @update:model-value="v => store.setDemoBuka(!!v)" />
          Buka masa input nilai
        </label>
      </div>

      <p v-if="!daftar.length" class="mt-4 rounded-xl border border-dashed px-6 py-14 text-center text-sm text-muted-foreground">
        Anda tidak mengampu kelas pada periode ini.
      </p>
      <ul v-else class="mt-4 divide-y overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10">
        <li v-for="r in daftar" :key="r.kelas.id">
          <RouterLink
            :to="{ name: 'akademik-lembar-nilai', params: { kelasId: r.kelas.id } }"
            class="flex flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3.5 outline-none hover:bg-muted/50 focus-visible:bg-muted"
          >
            <div class="min-w-0 flex-1 basis-60">
              <p class="font-medium">
                {{ r.kelas.namaMk }} <span class="text-muted-foreground">· Kelas {{ r.kelas.nama }}</span>
              </p>
              <p class="text-xs text-muted-foreground">
                {{ r.kelas.kodeMk }} · {{ r.kelas.sks }} SKS · Semester {{ r.kelas.semester }}
              </p>
            </div>
            <div class="w-40">
              <template v-if="r.peserta">
                <p class="mb-1.5 text-xs text-muted-foreground">
                  {{ r.lengkap }} dari {{ r.peserta }} mahasiswa lengkap
                </p>
                <MeterBar :value="r.lengkap" :max="r.peserta" label="Mahasiswa dengan nilai lengkap" />
              </template>
            </div>
            <span class="inline-flex w-36 items-center">
              <NilaiKelasBadge :status="statusKelasNilai(r)" />
            </span>
            <ChevronRight class="hidden size-4 text-muted-foreground sm:block" />
          </RouterLink>
        </li>
      </ul>
    </PageState>
  </div>
</template>
