<script setup lang="ts">
import type { KpTahap } from '@/types/kp'
import { Check } from '@lucide/vue'
import { computed } from 'vue'

/** Langkah KP: pengajuan → bimbingan → seminar → dokumen final. */
const props = defineProps<{ tahap: KpTahap | null }>()

const langkah = [
  { key: 'pengajuan', label: 'Pengajuan' },
  { key: 'bimbingan', label: 'Bimbingan' },
  { key: 'seminar', label: 'Seminar' },
  { key: 'dokumen-final', label: 'Dokumen final' },
] as const

const urutan = ['pengajuan', 'bimbingan', 'seminar', 'dokumen-final', 'selesai']
const aktif = computed(() => (props.tahap ? urutan.indexOf(props.tahap) : -1))
</script>

<template>
  <ol class="grid grid-cols-4 gap-2" aria-label="Tahapan kerja praktek">
    <li v-for="(l, i) in langkah" :key="l.key" class="flex flex-col gap-2" :aria-current="i === aktif ? 'step' : undefined">
      <div class="h-1.5 rounded-full" :class="i < aktif ? 'bg-primary' : i === aktif ? 'bg-primary/50' : 'bg-muted'" />
      <div class="flex items-center gap-2">
        <span
          class="grid size-6 shrink-0 place-items-center rounded-full text-xs font-semibold"
          :class="i < aktif ? 'bg-primary text-primary-foreground' : i === aktif ? 'border-2 border-primary text-primary' : 'border text-muted-foreground'"
        >
          <Check v-if="i < aktif" class="size-3.5" />
          <template v-else>{{ i + 1 }}</template>
        </span>
        <span class="truncate text-xs font-medium sm:text-sm" :class="i > aktif && 'text-muted-foreground'">{{ l.label }}</span>
      </div>
    </li>
  </ol>
</template>
