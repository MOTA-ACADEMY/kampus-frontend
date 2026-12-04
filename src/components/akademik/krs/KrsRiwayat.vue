<script setup lang="ts">
import type { KrsLog } from '@/types/perkuliahan'
import KrsStatusBadge from './KrsStatusBadge.vue'

defineProps<{ riwayat: KrsLog[] }>()

function waktu(iso: string) {
  const d = new Date(iso)
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}
</script>

<template>
  <ol class="relative space-y-4 border-l pl-5">
    <li v-for="(r, i) in [...riwayat].reverse()" :key="i" class="relative">
      <span class="absolute top-1.5 -left-[25px] size-2.5 rounded-full border-2 border-background" :class="i === 0 ? 'bg-primary' : 'bg-muted-foreground/40'" />
      <div class="flex flex-wrap items-center gap-2">
        <KrsStatusBadge :status="r.status" />
        <span class="text-xs text-muted-foreground">{{ waktu(r.waktu) }}</span>
      </div>
      <p class="mt-1 text-xs text-muted-foreground">
        oleh {{ r.oleh }}
      </p>
      <p v-if="r.catatan" class="mt-1 rounded-md bg-muted/60 px-2.5 py-1.5 text-sm">
        “{{ r.catatan }}”
      </p>
    </li>
  </ol>
</template>
