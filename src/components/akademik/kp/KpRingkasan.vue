<script setup lang="ts">
import type { KpView } from '@/types/kp'
import { Award, Building2, CalendarDays, FileText, UserRound } from '@lucide/vue'
import { Badge } from '@/components/ui/badge'
import { formatRentang, formatTanggal } from '@/lib/format'
import { DOKUMEN_FINAL } from '@/types/kp'

/** Ringkasan isi satu KP (dipakai mahasiswa, dosen pembimbing, admin). */
defineProps<{ kp: KpView }>()
</script>

<template>
  <div class="space-y-4 text-sm">
    <section class="grid gap-x-6 gap-y-3 sm:grid-cols-2">
      <div>
        <p class="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Building2 class="size-3.5" /> Instansi
        </p>
        <p class="font-medium">
          {{ kp.instansi.nama }}
          <Badge v-if="!kp.instansi.mitra" variant="outline" class="ml-1 h-4 px-1.5 text-[10px]">
            Usulan baru
          </Badge>
        </p>
        <p class="text-muted-foreground">
          {{ kp.pengajuan.bagian }}<template v-if="kp.instansi.kota">
            · {{ kp.instansi.kota }}
          </template>
        </p>
      </div>
      <div>
        <p class="flex items-center gap-1.5 text-xs text-muted-foreground">
          <CalendarDays class="size-3.5" /> Pelaksanaan
        </p>
        <p class="font-medium">
          {{ kp.pengajuan.mulai ? formatRentang(kp.pengajuan.mulai, kp.pengajuan.selesai) : '—' }}
        </p>
      </div>
      <div class="sm:col-span-2">
        <p class="text-xs text-muted-foreground">
          Topik / rencana kegiatan
        </p>
        <p class="font-medium">
          {{ kp.pengajuan.topik || '—' }}
        </p>
        <p v-if="kp.pengajuan.deskripsi" class="text-muted-foreground">
          {{ kp.pengajuan.deskripsi }}
        </p>
      </div>
      <div>
        <p class="flex items-center gap-1.5 text-xs text-muted-foreground">
          <UserRound class="size-3.5" /> Dosen pembimbing
        </p>
        <p class="font-medium">
          {{ kp.pembimbing ?? '—' }}
        </p>
        <p v-if="!kp.pembimbing && kp.usulanPembimbing" class="text-xs text-muted-foreground">
          Usulan: {{ kp.usulanPembimbing }}
        </p>
      </div>
      <div>
        <p class="text-xs text-muted-foreground">
          Pembimbing lapangan
        </p>
        <p class="font-medium">
          {{ kp.pengajuan.pembimbingLapangan.nama || '—' }}
        </p>
        <p class="text-xs text-muted-foreground">
          {{ [kp.pengajuan.pembimbingLapangan.jabatan, kp.pengajuan.pembimbingLapangan.kontak].filter(Boolean).join(' · ') }}
        </p>
      </div>
    </section>

    <section v-if="kp.seminar.status !== 'belum'" class="rounded-lg border p-3">
      <p class="mb-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
        Seminar
      </p>
      <p class="font-medium">
        {{ kp.seminar.judulLaporan }}
      </p>
      <p v-if="kp.seminar.draftLaporan" class="flex items-center gap-1.5 text-xs text-muted-foreground">
        <FileText class="size-3.5" /> {{ kp.seminar.draftLaporan.nama }}
      </p>
      <p v-if="kp.seminar.jadwal" class="mt-2">
        {{ formatTanggal(kp.seminar.jadwal.tanggal, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) }},
        {{ kp.seminar.jadwal.mulai }}–{{ kp.seminar.jadwal.selesai }} · Ruang {{ kp.ruangSeminar }}
      </p>
      <p v-if="kp.penguji.length" class="text-muted-foreground">
        Penguji: {{ kp.penguji.join(', ') }}
      </p>
      <p v-if="kp.seminar.nilai !== undefined" class="mt-2">
        Nilai seminar: <span class="font-semibold">{{ kp.seminar.nilai }}</span>
      </p>
      <p v-if="kp.seminar.catatanSeminar" class="mt-1 rounded-md bg-muted/60 px-2.5 py-1.5">
        “{{ kp.seminar.catatanSeminar }}”
      </p>
    </section>

    <section v-if="Object.keys(kp.dokumenFinal.berkas).length" class="rounded-lg border p-3">
      <p class="mb-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
        Dokumen final
      </p>
      <ul class="space-y-1">
        <li v-for="d in DOKUMEN_FINAL.filter(x => kp.dokumenFinal.berkas[x.id])" :key="d.id" class="flex items-center gap-1.5">
          <FileText class="size-3.5 text-primary" />
          <span class="text-muted-foreground">{{ d.nama }}:</span> {{ kp.dokumenFinal.berkas[d.id]?.nama }}
        </li>
      </ul>
    </section>

    <section v-if="kp.nilaiAkhir" class="flex items-center gap-3 rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3">
      <Award class="size-5 text-emerald-600" />
      <p>
        KP selesai · Nilai akhir <span class="font-semibold">{{ kp.nilaiAkhir.huruf }}</span>
        <span class="text-muted-foreground">({{ kp.nilaiAkhir.angka }})</span>
      </p>
    </section>
  </div>
</template>
