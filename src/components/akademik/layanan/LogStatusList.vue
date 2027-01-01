<script setup lang="ts">
import type { LogStatus } from '@/types/layanan'
import { formatTanggal } from '@/lib/format'

defineProps<{ riwayat: LogStatus[] }>()
</script>

<template>
  <p v-if="!riwayat.length" class="text-sm text-muted-foreground">
    Belum ada perubahan status yang tercatat.
  </p>
  <ul v-else class="divide-y rounded-lg border">
    <li v-for="l in [...riwayat].reverse()" :key="l.id" class="px-3 py-2.5 text-sm">
      <p class="font-medium">
        {{ l.dari }} → {{ l.ke }}
      </p>
      <p class="text-xs text-muted-foreground">
        {{ formatTanggal(l.waktu.slice(0, 10)) }} · {{ l.periode }} · {{ l.oleh }}<template v-if="l.noSk">
          · SK {{ l.noSk }}
        </template>
      </p>
      <p class="mt-1">
        {{ l.alasan }}
      </p>
    </li>
  </ul>
</template>
