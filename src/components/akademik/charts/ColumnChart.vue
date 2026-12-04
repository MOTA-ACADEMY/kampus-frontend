<script setup lang="ts">
import { computed } from 'vue'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

/**
 * Kolom vertikal satu seri. Nilai di atas kolom, label di bawah,
 * tooltip saat hover/fokus. `highlight` = kolom yang ditekankan (aksen),
 * kolom lain memakai warna yang lebih lembut.
 */
const props = withDefaults(defineProps<{
  items: { key: string, label: string, value: number | null, detail?: string }[]
  unit: string
  /** Batas atas skala (mis. 4 untuk IPS). Default: nilai terbesar. */
  max?: number
  height?: number
  highlight?: string
  format?: (v: number) => string
}>(), { height: 160 })

const top = computed(() => props.max ?? Math.max(1, ...props.items.map(i => i.value ?? 0)))
const fmt = (v: number) => (props.format ? props.format(v) : v.toLocaleString('id-ID'))
</script>

<template>
  <div>
    <div class="relative flex items-end gap-1 border-b border-border" :style="{ height: `${height + 24}px` }">
      <Tooltip v-for="item in items" :key="item.key">
        <TooltipTrigger as-child>
          <div
            tabindex="0"
            class="group/col flex h-full min-w-0 flex-1 flex-col items-center justify-end rounded-t-md outline-none hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring/50"
            :aria-label="`${item.label}: ${item.value === null ? 'tidak ada data' : `${fmt(item.value)} ${unit}`}`"
          >
            <span class="mb-1 text-xs font-medium tabular-nums">
              {{ item.value === null ? '—' : fmt(item.value) }}
            </span>
            <span
              class="w-full max-w-6 rounded-t-[4px] transition-opacity group-hover/col:opacity-80"
              :class="highlight && item.key !== highlight ? 'bg-viz-1/45' : 'bg-viz-1'"
              :style="{ height: `${((item.value ?? 0) / top) * height}px` }"
            />
          </div>
        </TooltipTrigger>
        <TooltipContent side="top">
          <p class="font-semibold">
            {{ item.value === null ? 'Tidak ada data' : `${fmt(item.value)} ${unit}` }}
          </p>
          <p class="opacity-80">
            {{ item.detail ?? item.label }}
          </p>
        </TooltipContent>
      </Tooltip>
    </div>
    <div class="mt-1.5 flex gap-1">
      <span v-for="item in items" :key="item.key" class="min-w-0 flex-1 truncate text-center text-xs text-muted-foreground">
        {{ item.label }}
      </span>
    </div>
  </div>
</template>
