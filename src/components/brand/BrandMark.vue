<script setup lang="ts">
import type { HTMLAttributes } from 'vue'
import { School } from '@lucide/vue'
import { cn } from 'cn'
import { siteConfig } from '@/config/site'

const props = withDefaults(defineProps<{
  /** "inverse" untuk latar berwarna gelap/primary */
  tone?: 'default' | 'inverse'
  class?: HTMLAttributes['class']
}>(), {
  tone: 'default',
})
</script>

<template>
  <div :class="cn('flex items-center gap-2.5', props.class)">
    <div
      :class="cn(
        'grid size-9 place-items-center rounded-xl',
        tone === 'inverse' ? 'bg-white/15 text-white ring-1 ring-white/25' : 'bg-primary text-primary-foreground',
      )"
    >
      <School class="size-5" />
    </div>
    <div class="leading-tight">
      <p :class="cn('text-sm font-semibold', tone === 'inverse' ? 'text-white' : 'text-foreground')">
        {{ siteConfig.name }}
      </p>
      <p :class="cn('text-xs', tone === 'inverse' ? 'text-white/70' : 'text-muted-foreground')">
        {{ siteConfig.institution }}
      </p>
    </div>
  </div>
</template>
