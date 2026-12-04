<script setup lang="ts">
/** Meter: satu rasio terhadap batas. Track = tingkat lebih terang dari hue yang sama. */
defineProps<{
  value: number
  max: number
  label: string
}>()
</script>

<template>
  <div
    class="h-2 w-full overflow-hidden rounded-full bg-viz-track"
    role="meter"
    :aria-valuenow="value"
    :aria-valuemin="0"
    :aria-valuemax="max"
    :aria-label="label"
  >
    <div class="h-full rounded-full bg-viz-1" :style="{ width: `${Math.min(100, (value / max) * 100)}%` }" />
  </div>
</template>
