<script setup lang="ts">
import type { Surat } from '@/types/layanan'
import { formatTanggal } from '@/lib/format'

/** Lembar surat siap cetak. Selalu hitam di atas putih, juga di mode gelap. */
defineProps<{ surat: Surat }>()
const panjang = (iso: string) => formatTanggal(iso, { day: 'numeric', month: 'long', year: 'numeric' })
</script>

<template>
  <article class="bg-white p-6 text-[0.9rem] leading-relaxed text-black sm:p-12 print:p-0">
    <!-- Bukan <header>: elemen itu disembunyikan saat mencetak (style.css) -->
    <div class="border-b-4 border-double border-black pb-3 text-center">
      <p class="text-lg font-bold tracking-wide uppercase">
        {{ surat.kop.nama }}
      </p>
      <p class="font-semibold uppercase">
        {{ surat.kop.unit }}
      </p>
      <p class="mt-1 text-xs">
        {{ surat.kop.alamat }}
      </p>
      <p class="text-xs">
        {{ surat.kop.kontak }}
      </p>
    </div>

    <div class="mt-6 text-center">
      <h2 class="text-base font-bold uppercase underline underline-offset-4">
        {{ surat.judul }}
      </h2>
      <p>Nomor: {{ surat.nomor || '(terisi otomatis saat terbit)' }}</p>
    </div>

    <p v-if="surat.tujuan" class="mt-6">
      Kepada Yth.<br><span class="font-semibold">{{ surat.tujuan }}</span>
    </p>

    <p class="mt-6 whitespace-pre-line">
      {{ surat.pembuka }}
    </p>
    <dl class="my-4 space-y-0.5 sm:pl-6">
      <div v-for="[label, isi] in surat.identitas" :key="label" class="grid grid-cols-[8.5rem_1fr] sm:grid-cols-[11rem_1fr]">
        <dt>{{ label }}</dt>
        <dd class="flex gap-1">
          <span>:</span><span>{{ isi }}</span>
        </dd>
      </div>
    </dl>
    <p class="whitespace-pre-line">
      {{ surat.isi }}
    </p>

    <footer class="mt-10 ml-auto w-64 break-inside-avoid">
      <p>{{ surat.kop.kota }}, {{ panjang(surat.tanggal) }}</p>
      <p>{{ surat.penandatangan.jabatan }},</p>
      <p class="mt-20 font-semibold underline underline-offset-2">
        {{ surat.penandatangan.nama }}
      </p>
      <p>{{ surat.penandatangan.nomorInduk }}</p>
    </footer>
  </article>
</template>
