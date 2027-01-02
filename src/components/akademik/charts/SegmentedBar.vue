<script setup lang="ts">
import { computed } from 'vue'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

/**
 * Bar tersegmen tipis (bagian dari satu keseluruhan) + daftar berisi angka.
 * Warna mengikuti entitas (`color` tetap per item), bukan urutan/peringkat.
 */
const props = withDefaults(defineProps<{
  items: { key: string, label: string, value: number, color: string, note?: string }[]
  unit: string
  /** Sembunyikan baris bernilai 0 dari daftar */
  hideZero?: boolean
  columns?: 1 | 2
}>(), { hideZero: false, columns: 1 })

const total = computed(() => props.items.reduce((s, i) => s + i.value, 0))
const pct = (v: number) => (total.value ? Math.round((v / total.value) * 1000) / 10 : 0)
const rows = computed(() => (props.hideZero ? props.items.filter(i => i.value > 0) : props.items))
</script>

<template>
  <div class="space-y-4">
    <div
      class="flex h-2 w-full gap-[2px] overflow-hidden rounded-full"
      role="img"
      :aria-label="items.map(i => `${i.label} ${i.value}`).join(', ')"
    >
      <template v-for="item in items" :key="item.key">
        <Tooltip v-if="item.value > 0">
          <TooltipTrigger as-child>
            <span
              class="h-full transition-opacity first:rounded-l-full last:rounded-r-full hover:opacity-80"
              :style="{ width: `${pct(item.value)}%`, background: item.color }"
            />
          </TooltipTrigger>
          <TooltipContent side="top">
            <p class="font-semibold">
              {{ item.value.toLocaleString('id-ID') }} {{ unit }} · {{ pct(item.value).toLocaleString('id-ID') }}%
            </p>
            <p class="opacity-80">
              {{ item.label }}
            </p>
          </TooltipContent>
        </Tooltip>
      </template>
    </div>

    <ul :class="columns === 2 ? 'grid gap-x-6 gap-y-2 sm:grid-cols-2' : 'space-y-2'">
      <li v-for="item in rows" :key="item.key" class="flex items-center gap-2.5 text-sm">
        <span class="size-2.5 shrink-0 rounded-[3px]" :style="{ background: item.color }" />
        <span class="min-w-0 flex-1 truncate">
          {{ item.label }}
          <span v-if="item.note" class="text-xs text-muted-foreground">{{ item.note }}</span>
        </span>
        <span class="font-medium tabular-nums">{{ item.value.toLocaleString('id-ID') }}</span>
        <span class="w-12 text-right text-xs text-muted-foreground tabular-nums">{{ pct(item.value).toLocaleString('id-ID') }}%</span>
      </li>
    </ul>
  </div>
</template>
