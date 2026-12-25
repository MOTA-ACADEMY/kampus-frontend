<script setup lang="ts">
import type { KpLog } from '@/types/kp'
import { computed, ref } from 'vue'
import { Button } from '@/components/ui/button'

/** Riwayat terbaru di atas; yang lama dilipat supaya halaman tidak memanjang. */
const props = defineProps<{ riwayat: KpLog[] }>()
const BATAS = 8
const semua = ref(false)
const tampil = computed(() => [...props.riwayat].reverse().slice(0, semua.value ? undefined : BATAS))

function waktu(iso: string) {
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}
</script>

<template>
  <div>
    <ol class="relative space-y-3 border-l pl-5">
      <li v-for="(r, i) in tampil" :key="i" class="relative">
        <span class="absolute top-1.5 -left-[25px] size-2.5 rounded-full border-2 border-background" :class="i === 0 ? 'bg-primary' : 'bg-muted-foreground/40'" />
        <p class="text-sm">
          {{ r.aksi }}
        </p>
        <p class="text-xs text-muted-foreground">
          {{ r.oleh }} · {{ waktu(r.waktu) }}
        </p>
        <p v-if="r.catatan" class="mt-1 rounded-md bg-muted/60 px-2.5 py-1.5 text-sm">
          “{{ r.catatan }}”
        </p>
      </li>
    </ol>
    <Button v-if="riwayat.length > BATAS" variant="ghost" size="sm" class="mt-3" @click="semua = !semua">
      {{ semua ? 'Ringkas' : `Tampilkan semua (${riwayat.length})` }}
    </Button>
  </div>
</template>
