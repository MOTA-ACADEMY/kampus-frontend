<script setup lang="ts">
import type { Syarat } from '@/types/layanan'
import { CircleCheck, CircleX } from '@lucide/vue'

defineProps<{ syarat: Syarat[] }>()
</script>

<template>
  <ul class="divide-y rounded-lg border bg-card">
    <li v-for="s in syarat" :key="s.nama" class="flex items-start gap-3 px-3 py-2">
      <CircleCheck v-if="s.terpenuhi" class="mt-0.5 size-4 shrink-0 text-emerald-600" aria-label="Terpenuhi" />
      <CircleX v-else class="mt-0.5 size-4 shrink-0 text-destructive" aria-label="Belum terpenuhi" />
      <div class="min-w-0">
        <p class="text-sm">
          {{ s.nama }}
        </p>
        <p class="text-xs text-muted-foreground">
          {{ s.keterangan }}
        </p>
      </div>
    </li>
  </ul>
</template>
