<script setup lang="ts">
import type { PermohonanView } from '@/types/layanan'
import { CircleAlert, FileText, TriangleAlert } from '@lucide/vue'
import KpRiwayat from '@/components/akademik/kp/KpRiwayat.vue'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { formatAngka } from '@/lib/format'
import SyaratList from './SyaratList.vue'

/** Isi satu permohonan. `peninjau` = tampilkan data mahasiswa, syarat, dan dampaknya. */
defineProps<{ p: PermohonanView, peninjau?: boolean }>()
</script>

<template>
  <div class="space-y-6">
    <Alert v-if="p.tahap === 'ditolak' && p.catatan" variant="destructive" class="border-destructive/30 bg-destructive/5">
      <CircleAlert />
      <AlertTitle>Alasan penolakan</AlertTitle>
      <AlertDescription>{{ p.catatan }}</AlertDescription>
    </Alert>

    <dl class="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
      <template v-if="peninjau">
        <div>
          <dt class="text-xs text-muted-foreground">
            Semester · IPK · SKS lulus
          </dt>
          <dd class="font-medium">
            {{ p.mahasiswa.semesterKe }} · {{ formatAngka(p.mahasiswa.ipk, 2) }} · {{ p.mahasiswa.sksLulus }}
          </dd>
        </div>
        <div>
          <dt class="text-xs text-muted-foreground">
            Dosen wali
          </dt>
          <dd class="font-medium">
            {{ p.mahasiswa.dosenWali }}
          </dd>
        </div>
      </template>
      <div class="sm:col-span-2">
        <dt class="text-xs text-muted-foreground">
          {{ p.kategori === 'status' ? 'Alasan' : 'Keperluan' }}
        </dt>
        <dd class="whitespace-pre-line">
          {{ p.keperluan }}
        </dd>
      </div>
      <div v-if="p.tujuan" class="sm:col-span-2">
        <dt class="text-xs text-muted-foreground">
          Penerima surat
        </dt>
        <dd>{{ p.tujuan }}</dd>
      </div>
      <div v-if="p.berkas" class="sm:col-span-2">
        <dt class="text-xs text-muted-foreground">
          Berkas
        </dt>
        <dd class="flex items-center gap-1.5">
          <FileText class="size-4 text-muted-foreground" /> {{ p.berkas.nama }}
        </dd>
      </div>
      <div v-if="p.noSk || p.surat?.nomor">
        <dt class="text-xs text-muted-foreground">
          {{ p.noSk ? 'Nomor SK' : 'Nomor surat' }}
        </dt>
        <dd class="font-medium">
          {{ p.noSk ?? p.surat?.nomor }}
        </dd>
      </div>
    </dl>

    <template v-if="peninjau">
      <section v-if="p.syarat.length">
        <p class="mb-2 text-sm font-medium">
          Syarat
        </p>
        <SyaratList :syarat="p.syarat" />
      </section>
      <Alert v-if="p.dampak.length" class="border-amber-500/30 bg-amber-500/5">
        <TriangleAlert class="text-amber-600" />
        <AlertTitle>Bila disetujui</AlertTitle>
        <AlertDescription>
          <p v-for="x in p.dampak" :key="x">
            {{ x }}
          </p>
        </AlertDescription>
      </Alert>
    </template>

    <section>
      <p class="mb-3 text-sm font-medium">
        Riwayat
      </p>
      <KpRiwayat :riwayat="p.riwayat" />
    </section>
  </div>
</template>
