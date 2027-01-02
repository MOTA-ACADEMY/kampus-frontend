<script setup lang="ts">
import type { KrsDetail, KrsIssue } from '@/types/perkuliahan'
import { CircleAlert } from '@lucide/vue'
import { formatAngka } from '@/lib/format'
import { formatSlot } from '@/lib/jadwal'
import { totalSks } from '@/lib/krs-rules'
import KrsRiwayat from './KrsRiwayat.vue'

/** Isi KRS satu mahasiswa untuk dosen wali & admin. Slot bawaan: form keputusan. */
defineProps<{ detail: KrsDetail & { issues: KrsIssue[] } }>()
</script>

<template>
  <div class="space-y-5">
    <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
      <div v-for="(s, i) in [
        { label: 'IPK', value: detail.ringkasan.ipsLalu !== null ? formatAngka(detail.ringkasan.ipk, 2) : '—' },
        { label: 'IPS lalu', value: detail.ringkasan.ipsLalu !== null ? formatAngka(detail.ringkasan.ipsLalu, 2) : '—' },
        { label: 'SKS lulus', value: String(detail.ringkasan.sksLulus) },
        { label: 'SKS diambil', value: `${totalSks(detail.kelasDipilih)} / ${detail.ringkasan.maksSks}` },
      ]" :key="i" class="rounded-lg border p-3"
      >
        <p class="text-xs text-muted-foreground">
          {{ s.label }}
        </p>
        <p class="mt-0.5 text-lg font-semibold">
          {{ s.value }}
        </p>
      </div>
    </div>

    <ul v-if="detail.issues.length" class="space-y-1.5 rounded-lg border border-destructive/30 bg-destructive/5 p-3">
      <li v-for="(i, idx) in detail.issues" :key="idx" class="flex gap-1.5 text-sm" :class="i.level === 'error' ? 'text-destructive' : 'text-amber-700'">
        <CircleAlert class="mt-0.5 size-4 shrink-0" /> {{ i.pesan }}
      </li>
    </ul>

    <div>
      <p class="mb-2 text-sm font-medium">
        Mata kuliah diambil ({{ detail.kelasDipilih.length }})
      </p>
      <ul v-if="detail.kelasDipilih.length" class="divide-y rounded-lg border">
        <li v-for="k in detail.kelasDipilih" :key="k.id" class="flex items-start justify-between gap-3 p-3">
          <div class="min-w-0">
            <p class="text-sm font-medium">
              {{ k.namaMk }} <span class="font-normal text-muted-foreground">· Kelas {{ k.nama }}</span>
            </p>
            <p class="text-xs text-muted-foreground">
              {{ k.kodeMk }} · Smt {{ k.semester }} · {{ k.hari ? formatSlot(k) : 'Tanpa tatap muka' }}
            </p>
          </div>
          <span class="shrink-0 text-sm tabular-nums">{{ k.sks }} SKS</span>
        </li>
      </ul>
      <p v-else class="rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">
        Mahasiswa belum memilih mata kuliah.
      </p>
    </div>

    <slot />

    <div v-if="detail.krs?.riwayat.length">
      <p class="mb-3 text-sm font-medium">
        Riwayat
      </p>
      <KrsRiwayat :riwayat="detail.krs.riwayat" />
    </div>
  </div>
</template>
