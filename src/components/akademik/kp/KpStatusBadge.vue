<script setup lang="ts">
import { CircleCheck, Hourglass, UserRound } from '@lucide/vue'
import { computed } from 'vue'

/** Status ringkas KP / Tugas Akhir + siapa yang sedang ditunggu (ikon + teks). */
const props = defineProps<{ kp: { tahap: string, menunggu: string | null, ringkasStatus: string }, untuk?: 'mahasiswa' | 'pembimbing' | 'admin' }>()

const cls = computed(() => {
  if (props.kp.tahap === 'selesai')
    return { icon: CircleCheck, c: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400' }
  if (props.untuk && props.kp.menunggu === props.untuk)
    return { icon: Hourglass, c: 'bg-amber-500/10 text-amber-700 dark:text-amber-400' }
  return { icon: UserRound, c: 'bg-muted text-muted-foreground' }
})
</script>

<template>
  <span class="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium" :class="cls.c">
    <component :is="cls.icon" class="size-3.5" /> {{ kp.ringkasStatus }}
  </span>
</template>
