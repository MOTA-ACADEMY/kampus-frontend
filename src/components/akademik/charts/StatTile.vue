<script setup lang="ts">
import type { Component } from 'vue'

/** Stat tile: label · nilai · keterangan. Satu angka = bukan chart. */
defineProps<{
  label: string
  value: string | number
  hint?: string
  icon?: Component
}>()
</script>

<template>
  <div class="flex flex-col gap-2 rounded-xl bg-card p-4 ring-1 ring-foreground/10">
    <div class="flex items-center justify-between gap-2 text-sm text-muted-foreground">
      <span>{{ label }}</span>
      <component :is="icon" v-if="icon" class="size-4" />
    </div>
    <p class="text-3xl font-semibold tracking-tight">
      {{ typeof value === 'number' ? value.toLocaleString('id-ID') : value }}
    </p>
    <p v-if="hint || $slots.hint" class="text-xs text-muted-foreground">
      <slot name="hint">
        {{ hint }}
      </slot>
    </p>
  </div>
</template>
