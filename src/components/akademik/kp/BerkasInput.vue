<script setup lang="ts">
import type { BerkasKp } from '@/types/kp'
import { FileText, Upload, X } from '@lucide/vue'
import { useTemplateRef } from 'vue'
import { Button } from '@/components/ui/button'
import { waktuLokal } from '@/lib/format'

/**
 * Pilih berkas (tiruan): hanya nama & ukuran yang disimpan.
 * Saat backend siap, berkas diunggah ke endpoint unggah lalu metadatanya disimpan.
 */
const props = withDefaults(defineProps<{
  label: string
  accept?: string
  disabled?: boolean
  wajib?: boolean
  /** Ukuran maksimal (byte) */
  maks?: number
}>(), { accept: '.pdf', maks: 10 * 1024 * 1024 })
const model = defineModel<BerkasKp | undefined>()
const emit = defineEmits<{ error: [pesan: string] }>()
const input = useTemplateRef<HTMLInputElement>('input')

function ukuran(n: number) {
  return n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1).replace('.', ',')} MB` : `${Math.max(1, Math.round(n / 1024))} KB`
}

function pilih(e: Event) {
  const f = (e.target as HTMLInputElement).files?.[0]
  if (!f)
    return
  if (f.size > props.maks) {
    emit('error', `${f.name} melebihi batas ${ukuran(props.maks)}.`)
  }
  else {
    model.value = { nama: f.name, ukuran: f.size, diunggah: waktuLokal() }
  }
  ;(e.target as HTMLInputElement).value = ''
}
</script>

<template>
  <div class="flex items-center gap-3 rounded-lg border px-3 py-2.5" :class="!model && wajib ? 'border-dashed' : ''">
    <FileText class="size-5 shrink-0" :class="model ? 'text-primary' : 'text-muted-foreground'" />
    <div class="min-w-0 flex-1">
      <p class="text-sm font-medium">
        {{ label }}<span v-if="wajib" class="text-destructive"> *</span>
      </p>
      <p class="truncate text-xs text-muted-foreground">
        {{ model ? `${model.nama} · ${ukuran(model.ukuran)}` : `Belum ada berkas (${accept.replaceAll('.', '').toUpperCase()}, maks. ${ukuran(maks)})` }}
      </p>
    </div>
    <input ref="input" type="file" class="hidden" :accept="accept" :disabled="disabled" :aria-label="label" @change="pilih">
    <Button v-if="model && !disabled" variant="ghost" size="icon-sm" :aria-label="`Hapus ${label}`" @click="model = undefined">
      <X />
    </Button>
    <Button v-if="!disabled" type="button" variant="outline" size="sm" @click="input?.click()">
      <Upload /> {{ model ? 'Ganti' : 'Pilih berkas' }}
    </Button>
  </div>
</template>
