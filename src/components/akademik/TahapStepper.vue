<script setup lang="ts">
import { Check } from '@lucide/vue'
import { computed } from 'vue'

/**
 * Langkah berurutan (KP, Tugas Akhir). `aktif` = key langkah berjalan;
 * key di luar daftar (mis. "selesai") berarti semua langkah sudah lewat.
 */
const props = defineProps<{
  langkah: readonly { key: string, label: string }[]
  aktif: string
}>()

const posisi = computed(() => {
  const i = props.langkah.findIndex(l => l.key === props.aktif)
  return i === -1 ? props.langkah.length : i
})
</script>

<template>
  <div class="@container">
    <ol class="flex gap-2" aria-label="Tahapan">
      <li v-for="(l, i) in langkah" :key="l.key" class="flex min-w-0 flex-1 flex-col gap-2" :aria-current="i === posisi ? 'step' : undefined">
        <div class="h-1.5 rounded-full" :class="i < posisi ? 'bg-primary' : i === posisi ? 'bg-primary/50' : 'bg-muted'" />
        <div class="flex items-center gap-2">
          <span
            class="grid size-6 shrink-0 place-items-center rounded-full text-xs font-semibold"
            :class="i < posisi ? 'bg-primary text-primary-foreground' : i === posisi ? 'border-2 border-primary text-primary' : 'border text-muted-foreground'"
          >
            <Check v-if="i < posisi" class="size-3.5" />
            <template v-else>{{ i + 1 }}</template>
          </span>
          <span class="hidden truncate text-sm font-medium @2xl:inline" :class="i > posisi && 'text-muted-foreground'">{{ l.label }}</span>
        </div>
      </li>
    </ol>
    <!-- Ruang sempit: nama langkah berjalan saja -->
    <p class="mt-2 text-xs font-medium @2xl:hidden">
      {{ posisi < langkah.length ? `Langkah ${posisi + 1} dari ${langkah.length}: ${langkah[posisi]?.label}` : 'Semua langkah selesai' }}
    </p>
  </div>
</template>
