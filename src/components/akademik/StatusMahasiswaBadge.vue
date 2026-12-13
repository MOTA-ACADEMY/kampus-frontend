<script setup lang="ts">
import { CircleCheck, CircleDot, CircleMinus, CirclePause, CircleX, GraduationCap, Plane } from '@lucide/vue'
import { computed } from 'vue'

/**
 * Status mahasiswa (kode PDDikti) dengan ikon + teks, warna tidak berdiri sendiri.
 * A Aktif · C Cuti · N Non-aktif · M Kampus Merdeka · L Lulus · D Drop-out · K Mengundurkan diri
 */
const props = defineProps<{ kode?: string, label: string }>()

const view = computed(() => {
  switch (props.kode ?? props.label) {
    case 'A': case 'Aktif': return { icon: CircleCheck, cls: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400' }
    case 'C': case 'Cuti': return { icon: CirclePause, cls: 'bg-amber-500/10 text-amber-700 dark:text-amber-400' }
    case 'M': case 'Kampus Merdeka': return { icon: Plane, cls: 'bg-sky-500/10 text-sky-700 dark:text-sky-400' }
    case 'L': case 'Lulus': return { icon: GraduationCap, cls: 'bg-violet-500/10 text-violet-700 dark:text-violet-400' }
    case 'D': case 'Drop-out': return { icon: CircleX, cls: 'bg-destructive/10 text-destructive' }
    case 'K': case 'Mengundurkan diri': return { icon: CircleMinus, cls: 'bg-muted text-muted-foreground' }
    default: return { icon: CircleDot, cls: 'bg-muted text-muted-foreground' }
  }
})
</script>

<template>
  <span class="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap" :class="view.cls">
    <component :is="view.icon" class="size-3.5" />
    {{ label }}
  </span>
</template>
