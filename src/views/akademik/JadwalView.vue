<script setup lang="ts">
import type { ScheduleItem } from '@/components/akademik/jadwal/WeeklySchedule.vue'
import { ClipboardList, Printer } from '@lucide/vue'
import { computed, onMounted } from 'vue'
import WeeklySchedule from '@/components/akademik/jadwal/WeeklySchedule.vue'
import KrsStatusBadge from '@/components/akademik/krs/KrsStatusBadge.vue'
import PageHeader from '@/components/akademik/PageHeader.vue'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useKrsStore } from '@/stores/krs'

/** Jadwal kuliah mingguan dari KRS yang sudah disetujui dosen wali. */
const store = useKrsStore()
onMounted(() => store.load())

const disetujui = computed(() => store.status === 'disetujui')
const kelas = computed(() => store.detail?.kelasDipilih ?? [])

// Warna mengikuti mata kuliah (urut kode, tetap), teks tetap warna teks biasa
const warna = computed(() => {
  const kode = [...new Set(kelas.value.map(k => k.kodeMk))].sort()
  return new Map(kode.map((k, i) => [k, `var(--viz-${(i % 7) + 1})`]))
})
const items = computed<ScheduleItem[]>(() => kelas.value.filter(k => k.hari).map(k => ({
  id: k.id,
  hari: k.hari!,
  mulai: k.mulai!,
  selesai: k.selesai!,
  title: k.namaMk,
  subtitle: `${k.ruang} · Kelas ${k.nama}`,
  meta: k.dosen.join(', '),
  color: warna.value.get(k.kodeMk),
})))
const tanpaJadwal = computed(() => kelas.value.filter(k => !k.hari))
const cetak = () => window.print()
</script>

<template>
  <div class="mx-auto max-w-7xl space-y-5 p-4 sm:p-6">
    <PageHeader title="Jadwal Kuliah" :description="store.detail ? `${store.detail.periode.nama} · ${kelas.length} mata kuliah` : ''">
      <template v-if="disetujui" #actions>
        <Button variant="outline" class="print:hidden" @click="cetak">
          <Printer /> Cetak
        </Button>
      </template>
    </PageHeader>

    <Skeleton v-if="store.loading && !store.detail" class="h-[480px] rounded-xl" />

    <Card v-else-if="!disetujui" class="items-center px-6 py-14 text-center">
      <ClipboardList class="size-6 text-muted-foreground" />
      <div>
        <p class="font-medium">
          Jadwal belum tersedia
        </p>
        <p class="mt-1 text-sm text-muted-foreground">
          Jadwal kuliah muncul setelah KRS Anda disetujui dosen wali.
        </p>
        <div class="mt-3 flex justify-center">
          <KrsStatusBadge :status="store.status" />
        </div>
      </div>
      <Button as-child>
        <RouterLink :to="{ name: 'akademik-krs' }">
          Buka KRS
        </RouterLink>
      </Button>
    </Card>

    <template v-else>
      <Card>
        <CardContent>
          <WeeklySchedule :items="items" />
        </CardContent>
      </Card>
      <Card v-if="tanpaJadwal.length">
        <CardContent>
          <p class="mb-2 text-sm font-medium">
            Tanpa jadwal tatap muka
          </p>
          <ul class="divide-y text-sm">
            <li v-for="k in tanpaJadwal" :key="k.id" class="flex justify-between gap-3 py-2">
              <span>{{ k.namaMk }} <span class="text-muted-foreground">· {{ k.kodeMk }}</span></span>
              <span class="text-muted-foreground">{{ k.dosen.join(', ') }}</span>
            </li>
          </ul>
        </CardContent>
      </Card>
    </template>
  </div>
</template>
