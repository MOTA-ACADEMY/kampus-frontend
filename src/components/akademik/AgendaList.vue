<script setup lang="ts">
import type { AgendaItem } from '@/types/akademik'
import { CalendarX } from '@lucide/vue'
import { Badge } from '@/components/ui/badge'
import { formatRentang, formatTanggal } from '@/lib/format'

defineProps<{ items: AgendaItem[] }>()
</script>

<template>
  <ul v-if="items.length" class="divide-y">
    <li v-for="item in items" :key="item.id" class="flex gap-3 py-3 first:pt-0 last:pb-0">
      <div class="grid w-12 shrink-0 place-items-center rounded-lg border bg-muted/40 py-1.5 text-center leading-none">
        <span class="text-[10px] font-medium text-muted-foreground uppercase">{{ formatTanggal(item.mulai, { month: 'short' }) }}</span>
        <span class="text-lg font-semibold">{{ formatTanggal(item.mulai, { day: 'numeric' }) }}</span>
      </div>
      <div class="min-w-0 flex-1">
        <div class="flex flex-wrap items-center gap-2">
          <p class="text-sm font-medium">
            {{ item.kegiatan }}
          </p>
          <Badge v-if="item.waktu === 'berlangsung'" variant="secondary" class="bg-primary/10 text-primary">
            Berlangsung
          </Badge>
        </div>
        <p class="text-xs text-muted-foreground">
          {{ formatRentang(item.mulai, item.selesai) }}
        </p>
        <p v-if="item.keterangan" class="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
          {{ item.keterangan }}
        </p>
      </div>
    </li>
  </ul>
  <div v-else class="flex flex-col items-center py-6 text-center text-sm text-muted-foreground">
    <CalendarX class="mb-2 size-5" />
    Tidak ada agenda akademik terdekat.
  </div>
</template>
