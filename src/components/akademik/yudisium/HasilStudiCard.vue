<script setup lang="ts">
import type { HasilStudi } from '@/types/yudisium'
import { formatAngka } from '@/lib/format'

/** Ringkasan hasil studi; `resmi` = sudah ditetapkan lewat yudisium. */
defineProps<{ hasil: HasilStudi, resmi?: boolean }>()
</script>

<template>
  <dl class="grid grid-cols-3 gap-x-4 gap-y-4 rounded-xl bg-card p-4 text-sm ring-1 ring-foreground/10">
    <div class="col-span-3">
      <dt class="text-xs text-muted-foreground">
        {{ resmi ? 'Predikat kelulusan' : 'Perkiraan predikat' }}
      </dt>
      <dd class="text-lg font-semibold">
        {{ hasil.predikat }}
      </dd>
    </div>
    <div v-for="[label, isi] in [['IPK', formatAngka(hasil.ipk, 2)], ['SKS lulus', String(hasil.sksLulus)], ['Masa studi', `${hasil.masaStudi} semester`]]" :key="label">
      <dt class="text-xs text-muted-foreground">
        {{ label }}
      </dt>
      <dd class="font-medium tabular-nums">
        {{ isi }}
      </dd>
    </div>
    <div v-if="hasil.judulTa" class="col-span-3">
      <dt class="text-xs text-muted-foreground">
        Judul tugas akhir
      </dt>
      <dd>{{ hasil.judulTa }}</dd>
    </div>
  </dl>
</template>
