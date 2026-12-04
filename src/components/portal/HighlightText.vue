<script setup lang="ts">
import { computed } from 'vue'

/** Menebalkan bagian teks yang cocok dengan kata kunci pencarian. */
const props = defineProps<{ text: string, query: string }>()

const parts = computed(() => {
  const terms = props.query.trim().split(/\s+/).filter(Boolean)
  if (!terms.length)
    return [{ text: props.text, match: false }]
  const escaped = terms.map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  const re = new RegExp(`(${escaped.join('|')})`, 'gi')
  return props.text
    .split(re)
    .filter(Boolean)
    .map(text => ({ text, match: terms.some(t => t.toLowerCase() === text.toLowerCase()) }))
})
</script>

<template>
  <template v-for="(part, i) in parts" :key="i">
    <mark v-if="part.match" class="rounded-sm bg-yellow-200/70 px-0.5 text-inherit dark:bg-yellow-500/30">{{ part.text }}</mark>
    <template v-else>{{ part.text }}</template>
  </template>
</template>
