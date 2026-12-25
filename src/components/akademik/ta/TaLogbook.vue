<script setup lang="ts">
import type { TaLogbook, TaView } from '@/types/ta'
import { computed } from 'vue'
import LogbookList from '@/components/akademik/kp/LogbookList.vue'

/** Logbook bimbingan dikelompokkan per ujian, ujian berjalan paling atas. */
const props = defineProps<{ ta: TaView }>()
defineSlots<{ aksi?: (p: { entry: TaLogbook }) => unknown }>()

const kelompok = computed(() => props.ta.ujian
  .map(u => ({ ...u, items: props.ta.logbook.filter(l => l.ujian === u.jenis) }))
  .filter(u => u.items.length || u.jenis === props.ta.tahap)
  .reverse())
</script>

<template>
  <div class="space-y-5">
    <section v-for="u in kelompok" :key="u.jenis">
      <p class="mb-2 text-sm">
        <span class="font-medium">Menuju {{ u.label }}</span>
        <span class="text-muted-foreground"> · {{ u.bimbinganDisetujui }} disetujui (minimal {{ u.minimalBimbingan }})</span>
      </p>
      <LogbookList :items="u.items">
        <template v-if="$slots.aksi" #aksi="{ entry }">
          <slot name="aksi" :entry="entry" />
        </template>
      </LogbookList>
    </section>
  </div>
</template>
