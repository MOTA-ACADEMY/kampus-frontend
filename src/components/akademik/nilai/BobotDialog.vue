<script setup lang="ts">
import type { KomponenKelas } from '@/types/nilai'
import { computed, ref, watch } from 'vue'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { totalBobot } from '@/lib/nilai'

/** Atur bobot komponen satu kelas. Total harus 100%; bobot 0 = komponen tidak dipakai. */
const props = defineProps<{ komponen: KomponenKelas[] }>()
const open = defineModel<boolean>('open', { required: true })
const emit = defineEmits<{ simpan: [komponen: KomponenKelas[]] }>()

const isi = ref<KomponenKelas[]>([])
watch(open, (o) => {
  if (o)
    isi.value = props.komponen.map(k => ({ ...k }))
})
const angka = computed(() => isi.value.map(k => ({ ...k, bobot: Number(k.bobot) })))
const total = computed(() => totalBobot(angka.value))
const valid = computed(() => total.value === 100 && angka.value.every(k => Number.isInteger(k.bobot) && k.bobot >= 0))
function simpan() {
  if (!valid.value)
    return
  emit('simpan', angka.value)
  open.value = false
}
</script>

<template>
  <Dialog v-model:open="open">
    <DialogContent class="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>Bobot penilaian</DialogTitle>
        <DialogDescription>Hanya untuk kelas ini. Isi 0 bila komponen tidak dipakai.</DialogDescription>
      </DialogHeader>
      <form id="bobot-form" class="space-y-2.5" @submit.prevent="simpan">
        <div v-for="k in isi" :key="k.id" class="flex items-center gap-3">
          <Label :for="`bobot-${k.id}`" class="flex-1">{{ k.nama }}</Label>
          <Input :id="`bobot-${k.id}`" v-model="k.bobot" type="number" min="0" max="100" class="h-9 w-24 text-right" />
          <span class="text-sm text-muted-foreground">%</span>
        </div>
        <p class="flex justify-between border-t pt-3 text-sm font-medium" :class="total !== 100 && 'text-destructive'" aria-live="polite">
          <span>Total{{ total !== 100 ? ' (harus 100%)' : '' }}</span><span>{{ total }}%</span>
        </p>
      </form>
      <DialogFooter>
        <Button variant="outline" @click="open = false">
          Batal
        </Button>
        <Button type="submit" form="bobot-form" :disabled="!valid">
          Terapkan
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
