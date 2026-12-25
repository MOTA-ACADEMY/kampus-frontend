<script setup lang="ts">
import { Plus, X } from '@lucide/vue'
import { watchEffect } from 'vue'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

/**
 * Pilih beberapa dosen berurutan (Pembimbing 1, Pembimbing 2, ...).
 * Jumlah baris minimal = `min`; dosen yang sudah dipilih tidak bisa dipilih lagi.
 */
const props = defineProps<{ min: number, dosen: { id: string, nama: string }[], label: string, disabled?: boolean }>()
const model = defineModel<string[]>({ required: true })

watchEffect(() => {
  if (model.value.length < props.min)
    model.value = [...model.value, ...Array.from({ length: props.min - model.value.length }, () => '')]
})
function ubah(i: number, id: unknown) {
  model.value = model.value.map((x, n) => (n === i ? String(id) : x))
}
function hapus(i: number) {
  model.value = model.value.filter((_, n) => n !== i)
}
</script>

<template>
  <div class="space-y-3">
    <div v-for="(id, i) in model" :key="i" class="space-y-1.5">
      <Label :for="`dsn-${label}-${i}`">{{ label }} {{ i + 1 }}</Label>
      <div class="flex items-center gap-2">
        <Select :model-value="id || undefined" :disabled="disabled" @update:model-value="v => ubah(i, v)">
          <SelectTrigger :id="`dsn-${label}-${i}`" class="h-9 min-w-0 flex-1 bg-card">
            <SelectValue placeholder="Pilih dosen" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem v-for="d in dosen" :key="d.id" :value="d.id" :disabled="d.id !== id && model.includes(d.id)">
              {{ d.nama }}
            </SelectItem>
          </SelectContent>
        </Select>
        <Button v-if="model.length > min" type="button" variant="ghost" size="icon" :disabled="disabled" :aria-label="`Hapus ${label} ${i + 1}`" @click="hapus(i)">
          <X />
        </Button>
      </div>
    </div>
    <Button v-if="model.length < 5 && model.length < dosen.length" type="button" variant="outline" size="sm" :disabled="disabled" @click="model = [...model, '']">
      <Plus /> Tambah {{ label.toLowerCase() }}
    </Button>
  </div>
</template>
