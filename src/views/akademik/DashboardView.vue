<script setup lang="ts">
import { RefreshCw } from '@lucide/vue'
import { computed, onMounted } from 'vue'
import AdminDashboard from '@/components/akademik/dashboard/AdminDashboard.vue'
import DosenDashboard from '@/components/akademik/dashboard/DosenDashboard.vue'
import MahasiswaDashboard from '@/components/akademik/dashboard/MahasiswaDashboard.vue'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useAkademikDashboardStore } from '@/stores/akademikDashboard'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const store = useAkademikDashboardStore()

/** Dashboard yang tampil mengikuti peran utama user. */
const mode = computed<'admin' | 'mahasiswa' | 'dosen'>(() => {
  const roles = auth.user?.roles ?? []
  if (roles.includes('admin'))
    return 'admin'
  if (roles.includes('dosen'))
    return 'dosen'
  return 'mahasiswa'
})

function load() {
  if (mode.value === 'admin')
    return store.loadAdmin()
  if (mode.value === 'dosen')
    return store.loadDosen()
  return store.loadMahasiswa()
}

const data = computed(() => store[mode.value])

onMounted(load)
</script>

<template>
  <div class="mx-auto max-w-7xl p-4 sm:p-6">
    <Alert v-if="store.error && !data" variant="destructive" class="max-w-lg">
      <AlertTitle>Gagal memuat dashboard</AlertTitle>
      <AlertDescription>
        {{ store.error }}
        <Button variant="outline" size="sm" class="mt-2" @click="load">
          <RefreshCw /> Coba lagi
        </Button>
      </AlertDescription>
    </Alert>

    <div v-else-if="!data" class="space-y-6">
      <div class="space-y-2">
        <Skeleton class="h-7 w-64" />
        <Skeleton class="h-4 w-80" />
      </div>
      <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Skeleton v-for="i in 4" :key="i" class="h-28 rounded-xl" />
      </div>
      <div class="grid gap-4 lg:grid-cols-5">
        <Skeleton class="h-72 rounded-xl lg:col-span-3" />
        <Skeleton class="h-72 rounded-xl lg:col-span-2" />
      </div>
    </div>

    <!-- Saat memuat ulang, tampilan lama tetap ditampilkan (redup) supaya tidak berkedip -->
    <div v-else :class="store.loading && 'opacity-60 transition-opacity'">
      <AdminDashboard v-if="mode === 'admin' && store.admin" :data="store.admin" />
      <DosenDashboard v-else-if="mode === 'dosen' && store.dosen" :data="store.dosen" />
      <MahasiswaDashboard v-else-if="store.mahasiswa" :data="store.mahasiswa" />
    </div>
  </div>
</template>
