<script setup lang="ts">
import type { KrsStatus } from '@/types/perkuliahan'
import { CircleCheck, CircleDashed, CircleX, FilePen, Hourglass } from '@lucide/vue'
import { computed } from 'vue'

/** Status KRS dengan ikon + teks (warna tidak berdiri sendiri). */
const props = defineProps<{ status: KrsStatus | 'belum' | null }>()

const view = computed(() => {
  switch (props.status) {
    case 'disetujui': return { label: 'Disetujui', icon: CircleCheck, cls: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400' }
    case 'diajukan': return { label: 'Menunggu persetujuan', icon: Hourglass, cls: 'bg-amber-500/10 text-amber-700 dark:text-amber-400' }
    case 'ditolak': return { label: 'Ditolak', icon: CircleX, cls: 'bg-destructive/10 text-destructive' }
    case 'draft': return { label: 'Draf', icon: FilePen, cls: 'bg-muted text-muted-foreground' }
    default: return { label: 'Belum diisi', icon: CircleDashed, cls: 'bg-muted text-muted-foreground' }
  }
})
</script>

<template>
  <span class="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap" :class="view.cls">
    <component :is="view.icon" class="size-3.5" />
    {{ view.label }}
  </span>
</template>
