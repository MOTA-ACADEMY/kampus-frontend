<script setup lang="ts">
import { Skeleton } from '@/components/ui/skeleton'
</script>

<template>
  <div class="flex h-full flex-col gap-4 rounded-2xl bg-card p-5 ring-1 ring-foreground/10">
    <div class="flex items-start justify-between">
      <Skeleton class="size-14 rounded-2xl" />
      <Skeleton class="h-5 w-20 rounded-full" />
    </div>
    <div class="space-y-2">
      <Skeleton class="h-5 w-1/3" />
      <Skeleton class="h-3 w-1/2" />
      <Skeleton class="mt-3 h-3.5 w-full" />
      <Skeleton class="h-3.5 w-5/6" />
    </div>
    <Skeleton class="mt-auto h-5 w-full" />
  </div>
</template>
