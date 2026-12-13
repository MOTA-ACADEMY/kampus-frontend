<script setup lang="ts">
import { RefreshCw } from '@lucide/vue'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'

/**
 * Pembungkus status halaman: skeleton saat pertama memuat, pesan error + coba lagi,
 * lalu isi halaman. Saat memuat ulang, isi lama tetap tampil (redup) supaya tidak berkedip.
 */
defineProps<{
  loading: boolean
  error: string | null
  ready: boolean
  /** Judul pesan error, mis. "Gagal memuat profil" */
  errorTitle?: string
}>()
const emit = defineEmits<{ retry: [] }>()
</script>

<template>
  <Alert v-if="error && !ready" variant="destructive" class="max-w-lg">
    <AlertTitle>{{ errorTitle ?? 'Gagal memuat data' }}</AlertTitle>
    <AlertDescription>
      {{ error }}
      <Button variant="outline" size="sm" class="mt-2" @click="emit('retry')">
        <RefreshCw /> Coba lagi
      </Button>
    </AlertDescription>
  </Alert>
  <div v-else-if="!ready" class="space-y-4">
    <slot name="skeleton">
      <Skeleton class="h-8 w-64" />
      <div class="grid gap-3 sm:grid-cols-3">
        <Skeleton v-for="i in 3" :key="i" class="h-24 rounded-xl" />
      </div>
      <Skeleton class="h-80 rounded-xl" />
    </slot>
  </div>
  <div v-else :class="loading && 'opacity-60 transition-opacity'">
    <slot />
  </div>
</template>
