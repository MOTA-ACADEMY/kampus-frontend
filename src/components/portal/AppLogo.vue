<script setup lang="ts">
import type { HTMLAttributes } from 'vue'
import type { AppColor, AppLogo } from '@/types/app'
import { cn } from 'cn'
import { computed } from 'vue'
import { appIcons, fallbackAppIcon } from '@/config/app-icons'

const props = withDefaults(defineProps<{
  logo: AppLogo
  size?: 'sm' | 'md' | 'lg' | 'xl'
  class?: HTMLAttributes['class']
}>(), {
  size: 'md',
})

const colorClasses: Record<AppColor, string> = {
  emerald: 'from-emerald-400 to-emerald-600 shadow-emerald-600/25',
  blue: 'from-blue-500 to-blue-700 shadow-blue-700/25',
  violet: 'from-violet-400 to-violet-600 shadow-violet-600/25',
  orange: 'from-orange-400 to-orange-600 shadow-orange-600/25',
  cyan: 'from-cyan-400 to-cyan-600 shadow-cyan-600/25',
  amber: 'from-amber-400 to-amber-600 shadow-amber-600/25',
  rose: 'from-rose-400 to-rose-600 shadow-rose-600/25',
  slate: 'from-slate-500 to-slate-700 shadow-slate-700/25',
}

const sizeClasses = {
  sm: 'size-8 rounded-lg [&_svg]:size-4',
  md: 'size-11 rounded-xl [&_svg]:size-5',
  lg: 'size-14 rounded-2xl [&_svg]:size-7',
  xl: 'size-20 rounded-3xl [&_svg]:size-10',
}

const icon = computed(() => appIcons[props.logo.icon] ?? fallbackAppIcon)
</script>

<template>
  <div
    :class="cn(
      'relative grid shrink-0 place-items-center overflow-hidden bg-gradient-to-br text-white shadow-lg ring-1 ring-white/20 ring-inset',
      colorClasses[logo.color],
      sizeClasses[size],
      props.class,
    )"
    aria-hidden="true"
  >
    <img v-if="logo.imageUrl" :src="logo.imageUrl" alt="" class="size-full object-cover">
    <component :is="icon" v-else :stroke-width="2" />
    <span class="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/25 to-transparent" />
  </div>
</template>
