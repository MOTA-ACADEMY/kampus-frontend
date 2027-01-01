<script setup lang="ts">
import type { PermohonanView } from '@/types/layanan'
import { Ban, CircleCheck, CircleX, Clock } from '@lucide/vue'
import { computed } from 'vue'

const props = defineProps<{ p: PermohonanView }>()
const view = computed(() => {
  switch (props.p.tahap) {
    case 'wali': return { label: 'Menunggu dosen wali', icon: Clock, cls: 'bg-amber-500/10 text-amber-700 dark:text-amber-400' }
    case 'admin': return { label: props.p.khususUniversitas ? 'Menunggu Admin Universitas' : 'Menunggu admin', icon: Clock, cls: 'bg-amber-500/10 text-amber-700 dark:text-amber-400' }
    case 'selesai': return { label: props.p.kategori === 'surat' ? 'Terbit' : 'Disetujui', icon: CircleCheck, cls: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400' }
    case 'ditolak': return { label: 'Ditolak', icon: CircleX, cls: 'bg-destructive/10 text-destructive' }
    default: return { label: 'Dibatalkan', icon: Ban, cls: 'bg-muted text-muted-foreground' }
  }
})
</script>

<template>
  <span class="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap" :class="view.cls">
    <component :is="view.icon" class="size-3.5" /> {{ view.label }}
  </span>
</template>
