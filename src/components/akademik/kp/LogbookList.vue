<script setup lang="ts" generic="T extends LogbookEntry">
import type { LogbookEntry } from '@/types/kp'
import { CircleCheck, Hourglass, MessageSquareWarning } from '@lucide/vue'
import { formatTanggal } from '@/lib/format'

/** Daftar logbook bimbingan. Slot `aksi` untuk tombol per entri (review dosen / perbaiki mahasiswa). */
defineProps<{ items: T[] }>()

const view = {
  menunggu: { label: 'Menunggu pembimbing', icon: Hourglass, cls: 'bg-amber-500/10 text-amber-700 dark:text-amber-400' },
  disetujui: { label: 'Disetujui', icon: CircleCheck, cls: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400' },
  revisi: { label: 'Perlu revisi', icon: MessageSquareWarning, cls: 'bg-destructive/10 text-destructive' },
} as const
</script>

<template>
  <ol v-if="items.length" class="divide-y rounded-lg border">
    <li v-for="(l, i) in items" :key="l.id" class="flex flex-col gap-2 p-3 sm:flex-row sm:items-start">
      <div class="flex shrink-0 items-center gap-2 whitespace-nowrap sm:w-24 sm:flex-col sm:items-start sm:gap-0">
        <span class="text-xs font-medium text-muted-foreground">Ke-{{ i + 1 }}</span>
        <span class="text-sm">{{ formatTanggal(l.tanggal) }}</span>
      </div>
      <div class="min-w-0 flex-1">
        <div class="flex flex-wrap items-center gap-2">
          <p class="font-medium">
            {{ l.topik }}
          </p>
          <span class="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium" :class="view[l.status].cls">
            <component :is="view[l.status].icon" class="size-3.5" /> {{ view[l.status].label }}
          </span>
        </div>
        <p class="mt-0.5 text-sm text-muted-foreground">
          {{ l.uraian }}
        </p>
        <p v-if="l.pembimbing" class="mt-1 text-xs text-muted-foreground">
          Pembimbing: {{ l.pembimbing }}
        </p>
        <p v-if="l.catatanDosen" class="mt-1.5 rounded-md bg-muted/60 px-2.5 py-1.5 text-sm">
          <span class="text-xs text-muted-foreground">Catatan pembimbing:</span> {{ l.catatanDosen }}
        </p>
      </div>
      <div v-if="$slots.aksi" class="flex shrink-0 gap-2">
        <slot name="aksi" :entry="l" />
      </div>
    </li>
  </ol>
  <p v-else class="rounded-lg border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">
    Belum ada catatan bimbingan.
  </p>
</template>
