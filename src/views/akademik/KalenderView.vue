<script setup lang="ts">
import type { KalenderItem } from '@/types/mahasiswa'
import { CalendarClock, CircleCheck, CircleDot } from '@lucide/vue'
import { computed, onMounted, ref } from 'vue'
import PageHeader from '@/components/akademik/PageHeader.vue'
import PageState from '@/components/akademik/PageState.vue'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { formatRentang, formatTanggal } from '@/lib/format'
import { useMahasiswaAkademikStore } from '@/stores/mahasiswaAkademik'

const store = useMahasiswaAkademikStore()
const periodeId = ref<string>('')
onMounted(async () => {
  await store.loadKalender()
  periodeId.value = store.kalender?.periode.id ?? ''
})
function gantiPeriode(id: unknown) {
  periodeId.value = String(id)
  store.loadKalender(periodeId.value)
}

const data = computed(() => store.kalender)

function hariLagi(iso: string) {
  const [y, m, d] = iso.split('-').map(Number)
  const target = new Date(y!, m! - 1, d!)
  const now = new Date()
  now.setHours(0, 0, 0, 0)
  return Math.round((target.getTime() - now.getTime()) / 86400000)
}

/** Kegiatan berikutnya / yang sedang berlangsung paling awal */
const sorotan = computed(() => {
  const items = data.value?.items ?? []
  return items.find(i => i.waktu === 'berlangsung') ?? items.find(i => i.waktu === 'akan-datang') ?? null
})

const perBulan = computed(() => {
  const map = new Map<string, KalenderItem[]>()
  for (const i of data.value?.items ?? []) {
    const key = i.mulai.slice(0, 7)
    map.set(key, [...(map.get(key) ?? []), i])
  }
  return [...map.entries()].map(([key, items]) => ({
    key,
    label: formatTanggal(`${key}-01`, { month: 'long', year: 'numeric' }),
    items,
  }))
})
</script>

<template>
  <div class="mx-auto max-w-4xl space-y-5 p-4 sm:p-6">
    <PageHeader title="Kalender Akademik" :description="data ? `${data.periode.nama} · ${formatRentang(data.periode.mulai, data.periode.selesai)}` : 'Jadwal kegiatan akademik.'">
      <template v-if="data && data.periodeLain.length > 1" #actions>
        <Select :model-value="periodeId" @update:model-value="gantiPeriode">
          <SelectTrigger class="h-9 min-w-56">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem v-for="p in data.periodeLain" :key="p.id" :value="p.id">
              {{ p.nama }}
            </SelectItem>
          </SelectContent>
        </Select>
      </template>
    </PageHeader>

    <PageState :loading="store.loading" :error="store.error" :ready="!!data" error-title="Gagal memuat kalender" @retry="store.loadKalender(periodeId || undefined)">
      <template v-if="data">
        <!-- Sorotan -->
        <Card v-if="sorotan" class="border-primary/30 bg-primary/5">
          <CardContent class="flex items-center gap-4">
            <div class="grid size-11 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground">
              <CalendarClock class="size-5" />
            </div>
            <div class="min-w-0">
              <p class="text-xs font-medium text-primary">
                {{ sorotan.waktu === 'berlangsung' ? 'Sedang berlangsung' : hariLagi(sorotan.mulai) === 1 ? 'Besok' : `${hariLagi(sorotan.mulai)} hari lagi` }}
              </p>
              <p class="font-semibold">
                {{ sorotan.kegiatan }}
              </p>
              <p class="text-sm text-muted-foreground">
                {{ formatRentang(sorotan.mulai, sorotan.selesai) }}<template v-if="sorotan.keterangan">
                  · {{ sorotan.keterangan }}
                </template>
              </p>
            </div>
          </CardContent>
        </Card>

        <p v-if="!data.items.length" class="mt-5 rounded-xl border border-dashed px-6 py-14 text-center text-sm text-muted-foreground">
          Belum ada kegiatan untuk periode ini.
        </p>

        <!-- Linimasa per bulan -->
        <div v-for="bulan in perBulan" :key="bulan.key" class="mt-6">
          <h2 class="mb-3 text-sm font-semibold tracking-wide text-muted-foreground uppercase">
            {{ bulan.label }}
          </h2>
          <ol class="relative space-y-3 border-l pl-6">
            <li v-for="i in bulan.items" :key="i.id" class="relative">
              <span
                class="absolute top-4 -left-[31px] grid size-4 place-items-center rounded-full border-2 border-background"
                :class="i.waktu === 'selesai' ? 'bg-muted-foreground/40' : i.waktu === 'berlangsung' ? 'bg-primary' : 'bg-card ring-2 ring-primary/40'"
              />
              <div class="flex gap-4 rounded-xl bg-card p-4 ring-1" :class="i.waktu === 'berlangsung' ? 'ring-primary/40' : 'ring-foreground/10'">
                <div class="grid w-12 shrink-0 place-items-center self-start rounded-lg border bg-muted/40 py-1.5 text-center leading-none">
                  <span class="text-[10px] font-medium text-muted-foreground uppercase">{{ formatTanggal(i.mulai, { weekday: 'short' }) }}</span>
                  <span class="text-lg font-semibold">{{ formatTanggal(i.mulai, { day: 'numeric' }) }}</span>
                </div>
                <div class="min-w-0 flex-1">
                  <div class="flex flex-wrap items-center gap-2">
                    <p class="font-medium" :class="i.waktu === 'selesai' && 'text-muted-foreground'">
                      {{ i.kegiatan }}
                    </p>
                    <Badge v-if="i.waktu === 'berlangsung'" class="gap-1">
                      <CircleDot class="size-3" /> Berlangsung
                    </Badge>
                    <Badge v-else-if="i.waktu === 'selesai'" variant="secondary" class="gap-1 text-muted-foreground">
                      <CircleCheck class="size-3" /> Selesai
                    </Badge>
                    <Badge v-else variant="outline">
                      {{ hariLagi(i.mulai) === 1 ? 'Besok' : `${hariLagi(i.mulai)} hari lagi` }}
                    </Badge>
                  </div>
                  <p class="text-sm text-muted-foreground">
                    {{ formatRentang(i.mulai, i.selesai) }}
                  </p>
                  <p v-if="i.keterangan" class="mt-1 text-sm text-muted-foreground">
                    {{ i.keterangan }}
                  </p>
                </div>
              </div>
            </li>
          </ol>
        </div>
      </template>
    </PageState>
  </div>
</template>
