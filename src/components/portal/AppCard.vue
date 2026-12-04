<script setup lang="ts">
import type { PortalApp } from '@/types/app'
import { ArrowUpRight, ChevronRight, Wrench } from '@lucide/vue'
import { Badge } from '@/components/ui/badge'
import AppLogo from './AppLogo.vue'
import HighlightText from './HighlightText.vue'

defineProps<{
  app: PortalApp
  query?: string
}>()
</script>

<template>
  <!-- Mobile: baris ringkas (logo kiri). sm ke atas: kartu penuh. -->
  <RouterLink
    :to="{ name: 'app', params: { slug: app.slug } }"
    class="group/app relative flex h-full items-center gap-4 rounded-2xl bg-card p-4 ring-1 ring-foreground/10 transition-all outline-none hover:shadow-xl hover:shadow-foreground/5 hover:ring-primary/40 focus-visible:ring-3 focus-visible:ring-ring/60 sm:flex-col sm:items-stretch sm:p-5 sm:hover:-translate-y-0.5"
    :aria-label="`Buka aplikasi ${app.name}`"
  >
    <div class="flex items-start justify-between gap-3">
      <AppLogo :logo="app.logo" size="lg" />
      <Badge v-if="app.status === 'maintenance'" variant="destructive" class="hidden sm:inline-flex">
        <Wrench data-icon="inline-start" />
        Pemeliharaan
      </Badge>
      <Badge v-else variant="secondary" class="hidden text-muted-foreground sm:inline-flex">
        {{ app.category }}
      </Badge>
    </div>

    <div class="flex min-w-0 flex-1 flex-col gap-1 sm:gap-1.5">
      <div>
        <h3 class="text-base font-semibold tracking-tight">
          <HighlightText :text="app.name" :query="query ?? ''" />
        </h3>
        <p v-if="app.fullName" class="truncate text-xs text-muted-foreground">
          <HighlightText :text="app.fullName" :query="query ?? ''" />
        </p>
      </div>
      <p class="line-clamp-2 text-sm leading-relaxed text-muted-foreground sm:line-clamp-3">
        <HighlightText :text="app.description" :query="query ?? ''" />
      </p>
    </div>

    <ChevronRight class="size-5 shrink-0 text-muted-foreground sm:hidden" />

    <div class="hidden items-center justify-between border-t border-dashed pt-3 text-sm font-medium text-primary sm:flex">
      <span>Buka aplikasi</span>
      <ArrowUpRight class="size-4 transition-transform group-hover/app:translate-x-0.5 group-hover/app:-translate-y-0.5" />
    </div>
  </RouterLink>
</template>
