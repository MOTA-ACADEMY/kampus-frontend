<script setup lang="ts">
import type { BiodataLulusan } from '@/types/yudisium'

/** Data diri yang akan tercetak di ijazah. */
defineProps<{ m: BiodataLulusan }>()
</script>

<template>
  <dl class="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
    <div v-for="[label, isi] in [['Nama', m.nama], ['NIM', m.nim], ['Tempat, tanggal lahir', m.lahir], ['Program studi', `${m.prodi} (${m.jenjang})`]]" :key="label">
      <dt class="text-xs text-muted-foreground">
        {{ label }}
      </dt>
      <dd class="font-medium">
        {{ isi }}
      </dd>
    </div>
  </dl>
</template>
