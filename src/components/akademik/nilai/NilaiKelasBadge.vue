<script setup lang="ts">
import type { StatusKelasNilai } from '@/lib/nilai'
import { CircleCheck, CircleDashed, FilePen, Hourglass, UsersRound, Zap } from '@lucide/vue'
import { computed } from 'vue'

const props = defineProps<{ status: StatusKelasNilai }>()
const view = computed(() => ({
  terbit: { label: 'Terbit', icon: CircleCheck, cls: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400' },
  siap: { label: 'Siap diterbitkan', icon: Hourglass, cls: 'bg-amber-500/10 text-amber-700 dark:text-amber-400' },
  draft: { label: 'Draf', icon: FilePen, cls: 'bg-muted text-muted-foreground' },
  belum: { label: 'Belum diisi', icon: CircleDashed, cls: 'bg-muted text-muted-foreground' },
  otomatis: { label: 'Otomatis', icon: Zap, cls: 'bg-primary/10 text-primary' },
  kosong: { label: 'Tanpa peserta', icon: UsersRound, cls: 'bg-muted text-muted-foreground' },
}[props.status]))
</script>

<template>
  <span class="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap" :class="view.cls">
    <component :is="view.icon" class="size-3.5" /> {{ view.label }}
  </span>
</template>
