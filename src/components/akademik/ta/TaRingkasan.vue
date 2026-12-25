<script setup lang="ts">
import type { TaHasilUjian, TaUjian, TaView } from '@/types/ta'
import { Award, CalendarDays, CircleCheck, CircleX, FileText, Hourglass } from '@lucide/vue'
import { formatTanggal } from '@/lib/format'

/** Isi satu tugas akhir: penelitian, pembimbing, semua ujian, dokumen final (dipakai ketiga peran). */
defineProps<{ ta: TaView }>()

const statusUjian: Record<TaUjian['status'], { label: string, cls: string }> = {
  'belum': { label: 'Belum didaftarkan', cls: 'bg-muted text-muted-foreground' },
  'menunggu-pembimbing': { label: 'Menunggu pembimbing', cls: 'bg-amber-500/10 text-amber-700 dark:text-amber-400' },
  'dikembalikan': { label: 'Dikembalikan', cls: 'bg-destructive/10 text-destructive' },
  'menunggu-jadwal': { label: 'Menunggu jadwal', cls: 'bg-amber-500/10 text-amber-700 dark:text-amber-400' },
  'dijadwalkan': { label: 'Dijadwalkan', cls: 'bg-primary/10 text-primary' },
  'mengulang': { label: 'Tidak lulus, mengulang', cls: 'bg-destructive/10 text-destructive' },
  'lulus': { label: 'Lulus', cls: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400' },
}
const hasilUjian: Record<TaHasilUjian, string> = { 'lulus': 'Lulus', 'lulus-revisi': 'Lulus dengan revisi', 'tidak-lulus': 'Tidak lulus' }
const ikonSetuju = {
  menunggu: { icon: Hourglass, cls: 'text-amber-600', label: 'menunggu' },
  disetujui: { icon: CircleCheck, cls: 'text-emerald-600', label: 'menyetujui' },
  dikembalikan: { icon: CircleX, cls: 'text-destructive', label: 'mengembalikan' },
} as const
</script>

<template>
  <div class="space-y-4 text-sm">
    <section class="space-y-3">
      <p class="text-base leading-snug font-semibold">
        {{ ta.pengajuan.judul || '(Judul belum diisi)' }}
      </p>
      <div>
        <p class="text-xs text-muted-foreground">
          Latar belakang
        </p>
        <p class="whitespace-pre-line">
          {{ ta.pengajuan.latarBelakang || '—' }}
        </p>
      </div>
      <div>
        <p class="text-xs text-muted-foreground">
          Deskripsi penelitian
        </p>
        <p class="whitespace-pre-line">
          {{ ta.pengajuan.deskripsi || '—' }}
        </p>
      </div>
      <div>
        <p class="text-xs text-muted-foreground">
          Dosen pembimbing{{ ta.tahap === 'pengajuan' ? ' (usulan)' : '' }}
        </p>
        <ol v-if="ta.pembimbing.length">
          <li v-for="(p, i) in ta.pembimbing" :key="p.id">
            <span class="text-muted-foreground">{{ i + 1 }}.</span> {{ p.nama }}
          </li>
        </ol>
        <p v-else>
          —
        </p>
      </div>
    </section>

    <section v-for="u in ta.ujian.filter(x => x.status !== 'belum')" :key="u.jenis" class="space-y-2 rounded-lg border p-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <p class="font-medium">
          {{ u.label }}
        </p>
        <span class="rounded-full px-2 py-0.5 text-xs font-medium" :class="statusUjian[u.status].cls">{{ statusUjian[u.status].label }}</span>
      </div>
      <p v-if="u.naskah" class="flex items-center gap-1.5 text-xs text-muted-foreground">
        <FileText class="size-3.5 shrink-0" /> <span class="truncate">{{ u.naskah.nama }}</span>
      </p>
      <ul v-if="u.status === 'menunggu-pembimbing' || u.status === 'dikembalikan'" class="space-y-1">
        <li v-for="p in u.namaPersetujuan" :key="p.dosenId">
          <span class="flex items-center gap-1.5">
            <component :is="ikonSetuju[p.status].icon" class="size-3.5 shrink-0" :class="ikonSetuju[p.status].cls" />
            {{ p.nama }} <span class="text-xs text-muted-foreground">{{ ikonSetuju[p.status].label }}</span>
          </span>
          <span v-if="p.catatan" class="block pl-5 text-muted-foreground">“{{ p.catatan }}”</span>
        </li>
      </ul>
      <template v-if="u.jadwal">
        <p class="flex items-start gap-1.5">
          <CalendarDays class="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
          <span>{{ formatTanggal(u.jadwal.tanggal, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) }}, {{ u.jadwal.mulai }}–{{ u.jadwal.selesai }} · Ruang {{ u.ruang }}</span>
        </p>
        <p class="text-muted-foreground">
          Penguji: {{ u.penguji.join('; ') }}
        </p>
      </template>
      <p v-if="u.hasil">
        {{ hasilUjian[u.hasil] }} · nilai <span class="font-semibold">{{ u.nilai }}</span>
      </p>
      <p v-if="u.catatan" class="rounded-md bg-muted/60 px-2.5 py-1.5">
        “{{ u.catatan }}”
      </p>
    </section>

    <section v-if="Object.keys(ta.dokumenFinal.berkas).length" class="rounded-lg border p-3">
      <p class="mb-1.5 font-medium">
        Dokumen final
      </p>
      <ul class="space-y-1">
        <li v-for="d in ta.dokumenWajib.filter(x => ta.dokumenFinal.berkas[x.id])" :key="d.id" class="flex items-start gap-1.5">
          <FileText class="mt-0.5 size-3.5 shrink-0 text-primary" />
          <span class="min-w-0 break-words"><span class="text-muted-foreground">{{ d.nama }}:</span> {{ ta.dokumenFinal.berkas[d.id]?.nama }}</span>
        </li>
      </ul>
    </section>

    <section v-if="ta.nilaiAkhir" class="flex items-center gap-3 rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3">
      <Award class="size-5 text-emerald-600" />
      <p>
        {{ ta.karya }} selesai · Nilai akhir <span class="font-semibold">{{ ta.nilaiAkhir.huruf }} ({{ ta.nilaiAkhir.angka }})</span>
      </p>
    </section>
  </div>
</template>
