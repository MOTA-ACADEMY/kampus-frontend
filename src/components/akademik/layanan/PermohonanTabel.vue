<script setup lang="ts">
import type { PermohonanView } from '@/types/layanan'
import { Search } from '@lucide/vue'
import { computed, ref } from 'vue'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { formatTanggal } from '@/lib/format'
import PermohonanBadge from './PermohonanBadge.vue'

/** Daftar permohonan untuk peninjau: yang perlu tindakan dulu, sisanya lewat tab "Semua". */
const props = defineProps<{ items: PermohonanView[], perluTindakan: (p: PermohonanView) => boolean }>()
const emit = defineEmits<{ buka: [p: PermohonanView] }>()

const tab = ref<'tindakan' | 'semua'>('tindakan')
const cari = ref('')
const tindakan = computed(() => props.items.filter(props.perluTindakan))
const daftar = computed(() => {
  const q = cari.value.toLowerCase().trim()
  return (tab.value === 'tindakan' ? tindakan.value : props.items)
    .filter(p => !q || `${p.mahasiswa.nim} ${p.mahasiswa.nama} ${p.namaJenis}`.toLowerCase().includes(q))
})
</script>

<template>
  <div class="overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10">
    <div class="flex flex-wrap items-center gap-2 border-b p-3">
      <Tabs v-model="tab">
        <TabsList>
          <TabsTrigger value="tindakan">
            Perlu tindakan ({{ tindakan.length }})
          </TabsTrigger>
          <TabsTrigger value="semua">
            Semua ({{ items.length }})
          </TabsTrigger>
        </TabsList>
      </Tabs>
      <div class="relative w-full sm:ml-auto sm:w-64">
        <Search class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <input
          v-model="cari"
          type="search"
          placeholder="Cari mahasiswa atau jenis…"
          class="h-9 w-full rounded-lg border border-input bg-transparent pr-3 pl-8 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        >
      </div>
    </div>
    <Table>
      <TableHeader>
        <TableRow class="bg-muted/40 hover:bg-muted/40">
          <TableHead class="pl-4">
            Mahasiswa
          </TableHead>
          <TableHead>Permohonan</TableHead>
          <TableHead>Diajukan</TableHead>
          <TableHead class="pr-4">
            Status
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow v-for="p in daftar" :key="p.id" class="cursor-pointer" tabindex="0" @click="emit('buka', p)" @keydown.enter="emit('buka', p)">
          <TableCell class="pl-4">
            <p class="font-medium">
              {{ p.mahasiswa.nama }}
            </p>
            <p class="text-xs text-muted-foreground">
              {{ p.mahasiswa.nim }} · {{ p.mahasiswa.prodi }}
            </p>
          </TableCell>
          <TableCell class="max-w-72">
            <p>{{ p.namaJenis }}</p>
            <p class="truncate text-xs text-muted-foreground">
              {{ p.keperluan }}
            </p>
          </TableCell>
          <TableCell class="whitespace-nowrap text-muted-foreground">
            {{ formatTanggal(p.diajukan.slice(0, 10)) }}
          </TableCell>
          <TableCell class="pr-4">
            <PermohonanBadge :p="p" />
          </TableCell>
        </TableRow>
      </TableBody>
    </Table>
    <p v-if="!daftar.length" class="px-4 py-12 text-center text-sm text-muted-foreground">
      {{ cari ? 'Tidak ada yang cocok dengan pencarian.' : tab === 'tindakan' ? 'Tidak ada permohonan yang menunggu Anda.' : 'Belum ada permohonan.' }}
    </p>
  </div>
</template>
