<script setup lang="ts">
import type { PortalApp } from '@/types/app'
import { ArrowLeft, Construction, Lock } from '@lucide/vue'
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import AppLogo from '@/components/portal/AppLogo.vue'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { fetchAppBySlug } from '@/services/app.service'
import { useAuthStore } from '@/stores/auth'

/**
 * Halaman sementara untuk isi aplikasi. Nanti tiap aplikasi
 * (Admisi, Akademik, dst.) punya modul/rute sendiri.
 */
const route = useRoute()
const auth = useAuthStore()

const app = ref<PortalApp | null>(null)
const loading = ref(true)

const hasAccess = computed(() => !!app.value && app.value.roles.some(r => auth.user?.roles.includes(r)))

watch(() => route.params.slug, async (slug) => {
  loading.value = true
  app.value = await fetchAppBySlug(String(slug))
  loading.value = false
  if (app.value)
    document.title = `${app.value.name} · Portal Kampus`
}, { immediate: true })
</script>

<template>
  <div class="mx-auto max-w-3xl px-4 py-10 sm:px-6">
    <Button variant="ghost" size="sm" as-child class="-ml-2 text-muted-foreground">
      <RouterLink :to="{ name: 'portal' }">
        <ArrowLeft /> Kembali ke portal
      </RouterLink>
    </Button>

    <div v-if="loading" class="mt-8 flex items-center gap-4">
      <Skeleton class="size-20 rounded-3xl" />
      <div class="space-y-2">
        <Skeleton class="h-6 w-40" />
        <Skeleton class="h-4 w-64" />
      </div>
    </div>

    <div v-else-if="!app" class="mt-8 rounded-2xl border border-dashed p-10 text-center">
      <h1 class="text-lg font-semibold">
        Aplikasi tidak ditemukan
      </h1>
      <p class="mt-1 text-sm text-muted-foreground">
        Alamat yang Anda buka tidak terdaftar di portal.
      </p>
    </div>

    <template v-else>
      <div class="mt-6 flex items-center gap-5">
        <AppLogo :logo="app.logo" size="xl" />
        <div>
          <p class="text-sm text-muted-foreground">
            {{ app.category }}
          </p>
          <h1 class="text-2xl font-semibold tracking-tight">
            {{ app.name }}
          </h1>
          <p v-if="app.fullName" class="text-muted-foreground">
            {{ app.fullName }}
          </p>
        </div>
      </div>
      <p class="mt-5 text-muted-foreground">
        {{ app.description }}
      </p>

      <div class="mt-8 flex flex-col items-center rounded-2xl border border-dashed bg-card p-10 text-center">
        <div class="grid size-12 place-items-center rounded-full bg-muted text-muted-foreground">
          <Construction v-if="hasAccess" class="size-6" />
          <Lock v-else class="size-6" />
        </div>
        <h2 class="mt-4 font-semibold">
          {{ hasAccess ? 'Halaman aplikasi sedang dirancang' : 'Anda tidak memiliki akses' }}
        </h2>
        <p class="mt-1 max-w-sm text-sm text-muted-foreground">
          {{ hasAccess
            ? `Tampilan dalam aplikasi ${app.name} akan dibuat pada tahap berikutnya.`
            : `Akun Anda tidak terdaftar sebagai pengguna aplikasi ${app.name}.` }}
        </p>
      </div>
    </template>
  </div>
</template>
