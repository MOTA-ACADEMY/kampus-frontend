<script setup lang="ts">
import { Download, Search, X } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

/** Filter bersama tab KRS & nilai: prodi, satu pilihan tambahan, pencarian, ekspor. */
defineProps<{
  prodi: { id: string, nama: string }[]
  lain: { label: string, opsi: { id: string, nama: string }[] }
  placeholder: string
  /** Filter dosen dari rekap */
  dosen?: string
  bisaUnduh: boolean
}>()
defineEmits<{ hapusDosen: [], unduh: [] }>()
const prodiId = defineModel<string>('prodiId', { required: true })
const lainId = defineModel<string>('lainId', { required: true })
const cari = defineModel<string>('cari', { required: true })
</script>

<template>
  <div class="flex flex-wrap items-center gap-2">
    <div class="relative w-full sm:w-64">
      <Search class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
      <input
        v-model="cari"
        type="search"
        :placeholder="placeholder"
        :aria-label="placeholder"
        class="h-9 w-full rounded-lg border border-input bg-card pr-3 pl-8 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
      >
    </div>
    <Select v-if="prodi.length > 1" v-model="prodiId">
      <SelectTrigger class="h-9 bg-card" aria-label="Program studi">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="semua">
          Semua prodi
        </SelectItem>
        <SelectItem v-for="p in prodi" :key="p.id" :value="p.id">
          {{ p.nama }}
        </SelectItem>
      </SelectContent>
    </Select>
    <Select v-model="lainId">
      <SelectTrigger class="h-9 bg-card" :aria-label="lain.label">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="semua">
          Semua {{ lain.label.toLowerCase() }}
        </SelectItem>
        <SelectItem v-for="o in lain.opsi" :key="o.id" :value="o.id">
          {{ o.nama }}
        </SelectItem>
      </SelectContent>
    </Select>
    <Button v-if="dosen" variant="secondary" size="sm" class="max-w-full" :aria-label="`Hapus filter ${dosen}`" @click="$emit('hapusDosen')">
      <span class="truncate">{{ dosen }}</span> <X />
    </Button>
    <Button variant="outline" class="sm:ml-auto" :disabled="!bisaUnduh" @click="$emit('unduh')">
      <Download /> Unduh CSV
    </Button>
  </div>
</template>
