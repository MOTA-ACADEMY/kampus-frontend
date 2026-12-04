<script setup lang="ts">
import { computed } from 'vue'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

/**
 * Bar horizontal berperingkat, satu seri (satu warna, tanpa legenda).
 * Nilai di ujung bar; detail di tooltip saat hover/fokus.
 */
const props = defineProps<{
  items: { key: string, label: string, sublabel?: string, value: number }[]
  /** Satuan di tooltip, mis. "mahasiswa aktif" */
  unit: string
}>()

const max = computed(() => Math.max(1, ...props.items.map(i => i.value)))
const total = computed(() => props.items.reduce((s, i) => s + i.value, 0))
</script>

<template>
  <ul class="space-y-1">
    <li v-for="item in items" :key="item.key">
      <Tooltip>
        <TooltipTrigger as-child>
          <div
            tabindex="0"
            class="group/bar grid grid-cols-[minmax(0,10rem)_1fr_2.5rem] items-center gap-3 rounded-md px-1 py-1.5 outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring/50 sm:grid-cols-[minmax(0,13rem)_1fr_2.5rem]"
            :aria-label="`${item.label}: ${item.value} ${unit}`"
          >
            <span class="truncate text-sm">
              {{ item.label }}
              <span v-if="item.sublabel" class="text-muted-foreground">· {{ item.sublabel }}</span>
            </span>
            <span class="relative flex h-5 items-center border-l border-border">
              <span
                class="h-3 rounded-r-[4px] bg-viz-1 transition-opacity group-hover/bar:opacity-80"
                :style="{ width: `${(item.value / max) * 100}%` }"
              />
            </span>
            <span class="text-right text-sm font-medium tabular-nums">{{ item.value.toLocaleString('id-ID') }}</span>
          </div>
        </TooltipTrigger>
        <TooltipContent side="top">
          <p class="font-semibold">
            {{ item.value.toLocaleString('id-ID') }} {{ unit }}
          </p>
          <p class="opacity-80">
            {{ item.label }}{{ item.sublabel ? ` (${item.sublabel})` : '' }} · {{ total ? Math.round((item.value / total) * 100) : 0 }}% dari total
          </p>
        </TooltipContent>
      </Tooltip>
    </li>
  </ul>
</template>
