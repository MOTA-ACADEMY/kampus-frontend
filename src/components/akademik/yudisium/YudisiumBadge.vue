<script setup lang="ts">
import type { TahapYudisium } from '@/types/yudisium'
import { CircleCheck, Clock, GraduationCap, Undo2 } from '@lucide/vue'
import { computed } from 'vue'

const props = defineProps<{ tahap: TahapYudisium }>()
const view = computed(() => ({
  diajukan: { label: 'Menunggu pemeriksaan', icon: Clock, cls: 'bg-amber-500/10 text-amber-700 dark:text-amber-400' },
  dikembalikan: { label: 'Perlu perbaikan', icon: Undo2, cls: 'bg-destructive/10 text-destructive' },
  diverifikasi: { label: 'Menunggu penetapan', icon: CircleCheck, cls: 'bg-sky-500/10 text-sky-700 dark:text-sky-400' },
  lulus: { label: 'Lulus', icon: GraduationCap, cls: 'bg-violet-500/10 text-violet-700 dark:text-violet-400' },
}[props.tahap]))
</script>

<template>
  <span class="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap" :class="view.cls">
    <component :is="view.icon" class="size-3.5" /> {{ view.label }}
  </span>
</template>
