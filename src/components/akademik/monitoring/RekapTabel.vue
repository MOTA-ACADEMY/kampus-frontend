<script setup lang="ts" generic="K extends string">
import type { RekapBaris } from './rekap'
import { ChevronRight } from '@lucide/vue'
import MeterBar from '@/components/akademik/charts/MeterBar.vue'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'

/** Rekap per kelompok (dosen, prodi). Klik baris untuk melihat daftarnya. */
defineProps<{
  judul: string
  kolom: { key: K, label: string }[]
  baris: RekapBaris<K>[]
  /** Kolom yang dihitung sebagai selesai untuk bar progres */
  selesai: K
  labelSelesai: string
  kosong: string
}>()
defineEmits<{ pilih: [key: string] }>()
</script>

<template>
  <div class="overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10">
    <Table v-if="baris.length">
      <TableHeader>
        <TableRow class="bg-muted/40 hover:bg-muted/40">
          <TableHead class="pl-4">
            {{ judul }}
          </TableHead>
          <TableHead v-for="k in kolom" :key="k.key" class="text-right">
            {{ k.label }}
          </TableHead>
          <TableHead class="min-w-40 pl-8">
            Progres
          </TableHead>
          <TableHead class="w-10 pr-4" />
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow v-for="b in baris" :key="b.key" class="cursor-pointer" tabindex="0" @click="$emit('pilih', b.key)" @keydown.enter="$emit('pilih', b.key)">
          <TableCell class="pl-4">
            <p class="font-medium">
              {{ b.label }}
            </p>
            <p v-if="b.sub" class="text-xs text-muted-foreground">
              {{ b.sub }}
            </p>
          </TableCell>
          <TableCell v-for="k in kolom" :key="k.key" class="text-right tabular-nums" :class="!b.jumlah[k.key] && 'text-muted-foreground'">
            {{ b.jumlah[k.key] }}
          </TableCell>
          <TableCell class="pl-8">
            <div class="flex items-center gap-3">
              <MeterBar class="min-w-16 flex-1" :value="b.jumlah[selesai]" :max="b.total || 1" :label="`${labelSelesai}: ${b.label}`" />
              <span class="w-10 text-right text-xs text-muted-foreground tabular-nums">{{ b.total ? Math.floor(b.jumlah[selesai] / b.total * 100) : 0 }}%</span>
            </div>
          </TableCell>
          <TableCell class="pr-4">
            <ChevronRight class="size-4 text-muted-foreground" />
          </TableCell>
        </TableRow>
      </TableBody>
    </Table>
    <p v-else class="px-4 py-12 text-center text-sm text-muted-foreground">
      {{ kosong }}
    </p>
  </div>
</template>
