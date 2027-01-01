<script setup lang="ts">
import type { PesertaView, TetapkanInput } from '@/types/yudisium'
import { CircleAlert, GraduationCap, Loader2 } from '@lucide/vue'
import { reactive, ref, watch } from 'vue'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { formatAngka, tanggalLokal } from '@/lib/format'

const props = defineProps<{ peserta: PesertaView[], aksi: (input: TetapkanInput) => Promise<unknown> }>()
const open = defineModel<boolean>('open', { required: true })
const form = reactive({ tanggal: '', noSk: '' })
const error = ref<string | null>(null)
const busy = ref(false)
watch(open, (v) => {
  if (!v)
    return
  Object.assign(form, { tanggal: tanggalLokal(), noSk: '' })
  error.value = null
})
async function simpan() {
  busy.value = true
  error.value = null
  try {
    await props.aksi({ ids: props.peserta.map(p => p.id), ...form })
    open.value = false
  }
  catch (e) {
    error.value = e instanceof Error ? e.message : 'Gagal menetapkan kelulusan.'
  }
  finally {
    busy.value = false
  }
}
</script>

<template>
  <Dialog v-model:open="open">
    <DialogContent class="sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>Tetapkan kelulusan</DialogTitle>
        <DialogDescription>Status {{ peserta.length }} mahasiswa berikut menjadi Lulus dan tidak bisa dikembalikan dari sini.</DialogDescription>
      </DialogHeader>
      <form id="penetapan-form" class="space-y-4" novalidate @submit.prevent="simpan">
        <Alert v-if="error" variant="destructive" class="border-destructive/30 bg-destructive/5">
          <CircleAlert />
          <AlertDescription>{{ error }}</AlertDescription>
        </Alert>
        <ul class="max-h-52 divide-y overflow-y-auto rounded-lg border text-sm">
          <li v-for="p in peserta" :key="p.id" class="flex items-center gap-3 px-3 py-2">
            <span class="min-w-0 flex-1">
              <span class="block truncate font-medium">{{ p.mahasiswa.nama }}</span>
              <span class="block truncate text-xs text-muted-foreground">{{ p.mahasiswa.nim }} · {{ p.mahasiswa.prodi }}</span>
            </span>
            <span class="text-right text-xs">
              <span class="block font-medium tabular-nums">IPK {{ formatAngka(p.hasil.ipk, 2) }}</span>
              <span class="text-muted-foreground">{{ p.hasil.predikat }}</span>
            </span>
          </li>
        </ul>
        <div class="grid gap-4 sm:grid-cols-[1fr_11rem]">
          <div class="space-y-1.5">
            <Label for="yd-sk">Nomor SK yudisium</Label>
            <Input id="yd-sk" v-model="form.noSk" class="h-9" placeholder="mis. 004/UNUS/FTI/SK-YUD/I/2027" />
          </div>
          <div class="space-y-1.5">
            <Label for="yd-tanggal">Tanggal yudisium</Label>
            <Input id="yd-tanggal" v-model="form.tanggal" type="date" class="h-9" />
          </div>
        </div>
      </form>
      <DialogFooter>
        <Button variant="outline" :disabled="busy" @click="open = false">
          Batal
        </Button>
        <Button type="submit" form="penetapan-form" :disabled="busy">
          <Loader2 v-if="busy" class="animate-spin" /><GraduationCap v-else /> Tetapkan lulus
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
