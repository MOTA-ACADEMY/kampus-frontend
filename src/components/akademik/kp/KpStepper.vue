<script setup lang="ts">
import type { KpTahap } from '@/types/kp'
import TahapStepper from '@/components/akademik/TahapStepper.vue'

/** Langkah KP: pengajuan → bimbingan → seminar → dokumen final. */
defineProps<{ tahap: KpTahap }>()

const langkah = [
  { key: 'pengajuan', label: 'Pengajuan' },
  { key: 'bimbingan', label: 'Bimbingan' },
  { key: 'seminar', label: 'Seminar' },
  { key: 'dokumen-final', label: 'Dokumen final' },
]
</script>

<template>
  <TahapStepper :langkah="langkah" :aktif="tahap" />
</template>
