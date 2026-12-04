<script setup lang="ts">
import { onKeyStroke, useMediaQuery } from '@vueuse/core'
import { RefreshCw, Search, SearchX, X } from '@lucide/vue'
import { cn } from 'cn'
import { computed, onMounted, ref, useTemplateRef } from 'vue'
import AppCard from '@/components/portal/AppCard.vue'
import AppCardSkeleton from '@/components/portal/AppCardSkeleton.vue'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Kbd } from '@/components/ui/kbd'
import { useAppSearch } from '@/composables/useAppSearch'
import { useAppsStore } from '@/stores/apps'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const appsStore = useAppsStore()

const query = ref('')
const category = ref<string | null>(null)
const searchInput = useTemplateRef<HTMLInputElement>('searchInput')
const isDesktop = useMediaQuery('(min-width: 640px)')
const searchPlaceholder = computed(() => isDesktop.value ? 'Cari aplikasi, mis. KRS, ujian, tagihan UKT…' : 'Cari aplikasi…')

const { results, categories } = useAppSearch(() => appsStore.apps, query, category)

const greeting = computed(() => {
  const h = new Date().getHours()
  if (h < 11)
    return 'Selamat pagi'
  if (h < 15)
    return 'Selamat siang'
  if (h < 19)
    return 'Selamat sore'
  return 'Selamat malam'
})
const firstName = computed(() => auth.user?.name.replace(/^(Dr|Prof|Ir)\.?\s+/i, '').split(/[\s,]+/)[0] ?? '')
const today = new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

const isFiltering = computed(() => query.value.trim() !== '' || category.value !== null)

function clearFilters() {
  query.value = ''
  category.value = null
  searchInput.value?.focus()
}

// Tekan "/" untuk langsung fokus ke kolom pencarian, "Esc" untuk mengosongkan.
onKeyStroke('/', (e) => {
  const target = e.target as HTMLElement
  if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')
    return
  e.preventDefault()
  searchInput.value?.focus()
})

onMounted(() => {
  if (!appsStore.apps.length)
    appsStore.load()
})
</script>

<template>
  <div class="relative">
    <!-- Latar hero -->
    <div class="pointer-events-none absolute inset-x-0 top-0 -z-0 h-72 overflow-hidden">
      <div class="absolute inset-0 bg-[radial-gradient(60%_80%_at_50%_0%,color-mix(in_oklch,var(--primary)_14%,transparent),transparent)]" />
      <div class="absolute inset-0 bg-[linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] bg-[size:32px_32px] opacity-40 [mask-image:radial-gradient(60%_70%_at_50%_0%,black,transparent)]" />
    </div>

    <div class="relative mx-auto max-w-6xl px-4 pt-10 pb-16 sm:px-6 sm:pt-14">
      <!-- Sapaan + pencarian -->
      <section class="mx-auto max-w-2xl text-center">
        <p class="text-sm text-muted-foreground first-letter:uppercase">
          {{ today }}
        </p>
        <h1 class="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
          {{ greeting }}, {{ firstName }}
        </h1>
        <p class="mt-2 text-muted-foreground">
          Pilih aplikasi yang ingin Anda buka. Cukup satu kali masuk untuk semua layanan.
        </p>

        <div class="relative mt-7">
          <Search class="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground" />
          <input
            ref="searchInput"
            v-model="query"
            type="search"
            :placeholder="searchPlaceholder"
            aria-label="Cari aplikasi"
            class="h-13 w-full rounded-2xl border border-input bg-card pr-24 pl-12 text-base shadow-sm shadow-foreground/5 transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-4 focus-visible:ring-ring/25 [&::-webkit-search-cancel-button]:hidden"
            @keydown.esc="query = ''"
          >
          <div class="absolute top-1/2 right-3 flex -translate-y-1/2 items-center gap-1.5">
            <Button
              v-if="query"
              variant="ghost"
              size="icon-sm"
              aria-label="Hapus pencarian"
              @click="clearFilters"
            >
              <X />
            </Button>
            <Kbd v-else class="hidden sm:inline-flex">
              /
            </Kbd>
          </div>
        </div>
      </section>

      <!-- Filter kategori -->
      <div class="mt-8 flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-wrap gap-2" role="group" aria-label="Filter kategori">
          <button
            type="button"
            :class="cn(
              'inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
              category === null ? 'border-primary bg-primary text-primary-foreground' : 'bg-card text-muted-foreground hover:text-foreground',
            )"
            :aria-pressed="category === null"
            @click="category = null"
          >
            Semua
            <span class="text-xs opacity-70">{{ appsStore.apps.length }}</span>
          </button>
          <button
            v-for="cat in categories"
            :key="cat.name"
            type="button"
            :class="cn(
              'inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
              category === cat.name ? 'border-primary bg-primary text-primary-foreground' : 'bg-card text-muted-foreground hover:text-foreground',
            )"
            :aria-pressed="category === cat.name"
            @click="category = category === cat.name ? null : cat.name"
          >
            {{ cat.name }}
            <span class="text-xs opacity-70">{{ cat.count }}</span>
          </button>
        </div>
        <p v-if="!appsStore.loading && !appsStore.error" class="text-sm text-muted-foreground" aria-live="polite">
          <template v-if="isFiltering">
            Menampilkan <span class="font-medium text-foreground">{{ results.length }}</span> dari {{ appsStore.apps.length }} aplikasi
          </template>
          <template v-else>
            <span class="font-medium text-foreground">{{ appsStore.apps.length }}</span> aplikasi tersedia untuk Anda
          </template>
        </p>
      </div>

      <!-- Daftar aplikasi -->
      <section class="mt-4" aria-label="Daftar aplikasi">
        <Alert v-if="appsStore.error" variant="destructive" class="mx-auto max-w-lg">
          <AlertTitle>Gagal memuat aplikasi</AlertTitle>
          <AlertDescription>
            {{ appsStore.error }}
            <Button variant="outline" size="sm" class="mt-2" @click="appsStore.load()">
              <RefreshCw /> Coba lagi
            </Button>
          </AlertDescription>
        </Alert>

        <div v-else-if="appsStore.loading" class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <AppCardSkeleton v-for="i in 6" :key="i" />
        </div>

        <div
          v-else-if="results.length === 0"
          class="flex flex-col items-center rounded-2xl border border-dashed bg-card/50 px-6 py-16 text-center"
        >
          <div class="grid size-12 place-items-center rounded-full bg-muted text-muted-foreground">
            <SearchX class="size-6" />
          </div>
          <h2 class="mt-4 font-semibold">
            Aplikasi tidak ditemukan
          </h2>
          <p class="mt-1 max-w-sm text-sm text-muted-foreground">
            <template v-if="query">
              Tidak ada aplikasi yang cocok dengan “{{ query }}”. Coba kata kunci lain.
            </template>
            <template v-else>
              Belum ada aplikasi yang tersedia untuk akun Anda.
            </template>
          </p>
          <Button v-if="isFiltering" variant="outline" class="mt-4" @click="clearFilters">
            Reset pencarian
          </Button>
        </div>

        <TransitionGroup
          v-else
          tag="div"
          class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
          enter-active-class="transition duration-200 ease-out"
          enter-from-class="opacity-0 translate-y-1"
          leave-active-class="hidden"
        >
          <AppCard v-for="app in results" :key="app.id" :app="app" :query="query" />
        </TransitionGroup>
      </section>
    </div>
  </div>
</template>
