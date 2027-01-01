<script setup lang="ts">
import type { Surat } from '@/types/layanan'

defineProps<{ kop: Surat['kop'] }>()
</script>

<template>
  <!-- Bukan <header>: elemen itu disembunyikan saat mencetak (style.css) -->
  <div class="border-b-4 border-double border-black pb-3 text-center">
    <p class="text-lg font-bold tracking-wide uppercase">
      {{ kop.nama }}
    </p>
    <p class="font-semibold uppercase">
      {{ kop.unit }}
    </p>
    <p class="mt-1 text-xs">
      {{ kop.alamat }}
    </p>
    <p class="text-xs">
      {{ kop.kontak }}
    </p>
  </div>
</template>
