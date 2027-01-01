<script setup lang="ts">
import type { MahasiswaStatusRow } from '@/types/layanan'
import { Search } from '@lucide/vue'
import { computed, ref, watch } from 'vue'
import StatusMahasiswaBadge from '@/components/akademik/StatusMahasiswaBadge.vue'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatAngka } from '@/lib/format'

/** Daftar mahasiswa beserta status dan kemajuan studinya (admin & dosen wali). */
const props = defineProps<{ items: MahasiswaStatusRow[] }>()
const emit = defineEmits<{ buka: [m: MahasiswaStatusRow] }>()

const PER_MUAT = 25
const cari = ref('')
const status = ref('semua')
const batas = ref(PER_MUAT)
watch([cari, status], () => (batas.value = PER_MUAT))

const pilihanStatus = computed(() => [...new Map(props.items.map(m => [m.statusKode, m.status]))]
  .map(([kode, nama]) => ({ kode, nama, jumlah: props.items.filter(m => m.statusKode === kode).length }))
  .sort((a, b) => b.jumlah - a.jumlah))
const daftar = computed(() => {
  const q = cari.value.toLowerCase().trim()
  return props.items.filter(m => (status.value === 'semua' || m.statusKode === status.value) && (!q || `${m.nim} ${m.nama} ${m.prodi}`.toLowerCase().includes(q)))
})
/** Masa studi dianggap mendekati batas bila tersisa 2 semester atau kurang. */
const hampirHabis = (m: MahasiswaStatusRow) => !['L', 'D', 'K'].includes(m.statusKode) && m.batasSemester - m.semesterKe <= 2
</script>

<template>
  <div class="overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10">
    <div class="flex flex-wrap items-center gap-2 border-b p-3">
      <div class="relative min-w-48 flex-1 sm:max-w-72">
        <Search class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <input
          v-model="cari"
          type="search"
          placeholder="Cari NIM, nama, atau prodi…"
          class="h-9 w-full rounded-lg border border-input bg-transparent pr-3 pl-8 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        >
      </div>
      <Select v-model="status">
        <SelectTrigger class="h-9 w-52" aria-label="Filter status">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="semua">
            Semua status ({{ items.length }})
          </SelectItem>
          <SelectItem v-for="s in pilihanStatus" :key="s.kode" :value="s.kode">
            {{ s.nama }} ({{ s.jumlah }})
          </SelectItem>
        </SelectContent>
      </Select>
    </div>
    <Table>
      <TableHeader>
        <TableRow class="bg-muted/40 hover:bg-muted/40">
          <TableHead class="pl-4">
            Mahasiswa
          </TableHead>
          <TableHead>Status</TableHead>
          <TableHead class="text-right">
            Semester
          </TableHead>
          <TableHead class="text-right">
            IPK
          </TableHead>
          <TableHead class="text-right">
            SKS lulus
          </TableHead>
          <TableHead class="pr-4">
            KRS semester ini
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow v-for="m in daftar.slice(0, batas)" :key="m.id" class="cursor-pointer" tabindex="0" @click="emit('buka', m)" @keydown.enter="emit('buka', m)">
          <TableCell class="pl-4">
            <p class="font-medium">
              {{ m.nama }}
            </p>
            <p class="text-xs text-muted-foreground">
              {{ m.nim }} · {{ m.prodi }}
            </p>
          </TableCell>
          <TableCell>
            <StatusMahasiswaBadge :kode="m.statusKode" :label="m.status" />
            <p v-if="m.adaPermohonan" class="mt-1 text-xs text-amber-700 dark:text-amber-400">
              Ada permohonan
            </p>
          </TableCell>
          <TableCell class="text-right tabular-nums">
            {{ m.semesterKe }} <span class="text-muted-foreground">/ {{ m.batasSemester }}</span>
            <p v-if="hampirHabis(m)" class="text-xs text-amber-700 dark:text-amber-400">
              Mendekati batas
            </p>
          </TableCell>
          <TableCell class="text-right tabular-nums">
            {{ m.sksLulus ? formatAngka(m.ipk, 2) : '—' }}
          </TableCell>
          <TableCell class="text-right tabular-nums">
            {{ m.sksLulus }}
          </TableCell>
          <TableCell class="pr-4 text-muted-foreground">
            {{ m.krs }}
          </TableCell>
        </TableRow>
      </TableBody>
    </Table>
    <p v-if="!daftar.length" class="px-4 py-12 text-center text-sm text-muted-foreground">
      Tidak ada mahasiswa yang cocok.
    </p>
    <div v-else-if="daftar.length > batas" class="flex items-center justify-center gap-3 border-t p-3 text-sm text-muted-foreground">
      {{ batas }} dari {{ daftar.length }} mahasiswa
      <Button variant="outline" size="sm" @click="batas += PER_MUAT">
        Tampilkan lagi
      </Button>
    </div>
  </div>
</template>
