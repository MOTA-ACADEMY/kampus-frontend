<script setup lang="ts">
import { ArrowLeft, Construction } from '@lucide/vue'
import { computed, watchEffect } from 'vue'
import { useRoute } from 'vue-router'
import { Button } from '@/components/ui/button'
import { akademikIcon } from '@/config/akademik/icons'
import { findNavItem } from '@/config/akademik/navigation'

/** Halaman sementara untuk menu yang belum dibangun. */
const route = useRoute()
const item = computed(() => findNavItem(String(route.params.feature)))

watchEffect(() => {
  if (item.value)
    document.title = `${item.value.label} · Akademik · Portal Kampus`
})
</script>

<template>
  <div class="mx-auto flex max-w-xl flex-col items-center px-4 py-16 text-center sm:py-24">
    <div class="relative">
      <div class="grid size-16 place-items-center rounded-2xl bg-primary/10 text-primary">
        <component :is="akademikIcon(item?.icon ?? '')" class="size-7" />
      </div>
      <span class="absolute -right-2 -bottom-2 grid size-7 place-items-center rounded-full border-2 border-background bg-amber-400 text-amber-950">
        <Construction class="size-3.5" />
      </span>
    </div>
    <h1 class="mt-6 text-xl font-semibold tracking-tight">
      {{ item?.label ?? 'Fitur' }} segera hadir
    </h1>
    <p class="mt-2 text-sm text-muted-foreground">
      {{ item?.description }}
    </p>
    <p class="mt-1 text-sm text-muted-foreground">
      Halaman ini akan dirancang pada tahap berikutnya.
    </p>
    <Button variant="outline" class="mt-6" as-child>
      <RouterLink :to="{ name: 'akademik-dashboard' }">
        <ArrowLeft /> Kembali ke dashboard
      </RouterLink>
    </Button>
  </div>
</template>
