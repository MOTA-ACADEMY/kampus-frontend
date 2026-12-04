<script setup lang="ts">
import { computed } from 'vue'
import { hariLabel, toMinutes } from '@/lib/jadwal'

/**
 * Jadwal mingguan (Senin–Sabtu). Kartu yang jamnya beririsan di hari yang sama
 * ditata berdampingan. Di layar kecil berubah menjadi daftar per hari.
 */
export interface ScheduleItem {
  id: string
  hari: number
  mulai: string
  selesai: string
  title: string
  subtitle?: string
  meta?: string
  /** Warna penanda (CSS color / var). Teks tetap memakai warna teks biasa. */
  color?: string
  /** Tandai merah (mis. bentrok) */
  conflict?: boolean
}

const props = withDefaults(defineProps<{
  items: ScheduleItem[]
  hourHeight?: number
}>(), { hourHeight: 60 })
const emit = defineEmits<{ select: [id: string] }>()

const days = computed(() => {
  const adaSabtu = props.items.some(i => i.hari === 6)
  return adaSabtu ? [1, 2, 3, 4, 5, 6] : [1, 2, 3, 4, 5]
})
const startHour = computed(() => Math.min(7, ...props.items.map(i => Math.floor(toMinutes(i.mulai) / 60))))
const endHour = computed(() => Math.max(16, ...props.items.map(i => Math.ceil(toMinutes(i.selesai) / 60))))
const hours = computed(() => Array.from({ length: endHour.value - startHour.value }, (_, i) => startHour.value + i))

/** Bagi kartu yang beririsan ke beberapa jalur supaya tidak saling tumpuk. */
function layout(day: number) {
  const list = props.items.filter(i => i.hari === day).sort((a, b) => a.mulai.localeCompare(b.mulai))
  const out: (ScheduleItem & { lane: number, lanes: number })[] = []
  let cluster: (ScheduleItem & { lane: number, lanes: number })[] = []
  let clusterEnd = -1
  const flush = () => {
    const lanes = Math.max(1, ...cluster.map(c => c.lane + 1))
    cluster.forEach(c => (c.lanes = lanes))
    out.push(...cluster)
    cluster = []
  }
  for (const item of list) {
    const s = toMinutes(item.mulai)
    if (s >= clusterEnd && cluster.length)
      flush()
    const used = new Set(cluster.filter(c => toMinutes(c.selesai) > s).map(c => c.lane))
    let lane = 0
    while (used.has(lane)) lane++
    cluster.push({ ...item, lane, lanes: 1 })
    clusterEnd = Math.max(clusterEnd, toMinutes(item.selesai))
  }
  flush()
  return out
}

const style = (i: ScheduleItem & { lane: number, lanes: number }) => {
  const top = ((toMinutes(i.mulai) - startHour.value * 60) / 60) * props.hourHeight
  const height = ((toMinutes(i.selesai) - toMinutes(i.mulai)) / 60) * props.hourHeight
  return {
    top: `${top}px`,
    height: `${Math.max(height, 28)}px`,
    left: `calc(${(i.lane / i.lanes) * 100}% + 2px)`,
    width: `calc(${100 / i.lanes}% - 4px)`,
    '--accent': i.color ?? 'var(--viz-1)',
  }
}
</script>

<template>
  <!-- Desktop: grid -->
  <div class="hidden overflow-x-auto md:block">
    <div class="min-w-[720px]">
      <div class="grid border-b pb-2 text-xs font-medium text-muted-foreground" :style="{ gridTemplateColumns: `3.25rem repeat(${days.length}, minmax(0, 1fr))` }">
        <span />
        <span v-for="d in days" :key="d" class="px-1 text-center">{{ hariLabel[d] }}</span>
      </div>
      <div class="grid" :style="{ gridTemplateColumns: `3.25rem repeat(${days.length}, minmax(0, 1fr))` }">
        <div class="relative" :style="{ height: `${hours.length * hourHeight}px` }">
          <span
            v-for="(h, idx) in hours"
            :key="h"
            class="absolute right-2 -translate-y-1/2 text-[11px] text-muted-foreground tabular-nums"
            :style="{ top: `${idx * hourHeight}px` }"
          >{{ String(h).padStart(2, '0') }}:00</span>
        </div>
        <div
          v-for="d in days"
          :key="d"
          class="relative border-l"
          :style="{ height: `${hours.length * hourHeight}px`, backgroundImage: `linear-gradient(to bottom, var(--border) 1px, transparent 1px)`, backgroundSize: `100% ${hourHeight}px` }"
        >
          <button
            v-for="item in layout(d)"
            :key="item.id"
            type="button"
            class="absolute overflow-hidden rounded-md border border-l-[3px] bg-card px-2 py-1 text-left shadow-xs transition-shadow outline-none hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring/50"
            :class="item.conflict ? 'border-destructive/60 border-l-destructive bg-destructive/5' : 'border-[color-mix(in_oklch,var(--accent)_35%,transparent)] border-l-(--accent) bg-[color-mix(in_oklch,var(--accent)_8%,var(--card))]'"
            :style="style(item)"
            :title="`${item.title}\n${item.mulai}–${item.selesai}${item.subtitle ? `\n${item.subtitle}` : ''}${item.meta ? `\n${item.meta}` : ''}`"
            @click="emit('select', item.id)"
          >
            <p class="truncate text-xs leading-tight font-semibold">
              {{ item.title }}
            </p>
            <p class="truncate text-[11px] leading-tight text-muted-foreground">
              {{ item.mulai }}–{{ item.selesai }}<template v-if="item.subtitle">
                · {{ item.subtitle }}
              </template>
            </p>
            <p v-if="item.meta" class="truncate text-[11px] leading-tight text-muted-foreground">
              {{ item.meta }}
            </p>
          </button>
        </div>
      </div>
    </div>
  </div>

  <!-- Mobile: daftar per hari -->
  <div class="space-y-4 md:hidden">
    <template v-for="d in days" :key="d">
      <div v-if="items.some(i => i.hari === d)">
        <p class="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
          {{ hariLabel[d] }}
        </p>
        <ul class="space-y-2">
          <li v-for="item in layout(d)" :key="item.id">
            <button
              type="button"
              class="flex w-full gap-3 rounded-lg border border-l-[3px] bg-card p-3 text-left"
              :class="item.conflict ? 'border-l-destructive bg-destructive/5' : 'border-l-(--accent)'"
              :style="{ '--accent': item.color ?? 'var(--viz-1)' }"
              @click="emit('select', item.id)"
            >
              <span class="w-12 shrink-0 text-xs text-muted-foreground tabular-nums">{{ item.mulai }}<br>{{ item.selesai }}</span>
              <span class="min-w-0">
                <span class="block truncate text-sm font-medium">{{ item.title }}</span>
                <span v-if="item.subtitle" class="block truncate text-xs text-muted-foreground">{{ item.subtitle }}</span>
                <span v-if="item.meta" class="block truncate text-xs text-muted-foreground">{{ item.meta }}</span>
              </span>
            </button>
          </li>
        </ul>
      </div>
    </template>
    <p v-if="!items.length" class="py-6 text-center text-sm text-muted-foreground">
      Belum ada jadwal.
    </p>
  </div>
</template>
