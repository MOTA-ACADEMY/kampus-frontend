<script setup lang="ts">
import BrandMark from '@/components/brand/BrandMark.vue'
import UserMenu from '@/components/portal/UserMenu.vue'
import { siteConfig } from '@/config/site'
</script>

<template>
  <div class="flex min-h-svh flex-col bg-background">
    <header class="sticky top-0 z-30 border-b bg-background/80 backdrop-blur-md">
      <div class="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <RouterLink :to="{ name: 'portal' }" class="rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
          <BrandMark />
        </RouterLink>
        <UserMenu />
      </div>
    </header>

    <main class="flex-1">
      <RouterView />
    </main>

    <footer class="border-t">
      <div class="mx-auto flex max-w-6xl flex-col items-center justify-between gap-1 px-4 py-5 text-xs text-muted-foreground sm:flex-row sm:px-6">
        <p>© {{ new Date().getFullYear() }} {{ siteConfig.institution }}</p>
        <p>
          Bantuan: <a :href="`mailto:${siteConfig.supportEmail}`" class="font-medium text-foreground hover:underline">{{ siteConfig.supportEmail }}</a>
        </p>
      </div>
    </footer>
  </div>
</template>
