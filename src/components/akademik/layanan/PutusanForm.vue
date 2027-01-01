<script setup lang="ts">
import type { PutusanInput } from '@/services/akademik/layanan.service'
import { CircleAlert, CircleCheck, CircleX, Loader2 } from '@lucide/vue'
import { ref } from 'vue'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

/** Setujui / tolak satu permohonan. Dipakai dosen wali dan admin. */
const props = withDefaults(defineProps<{
  judul: string
  /** Kosong = hanya bisa menolak / mengembalikan */
  labelSetuju?: string
  labelTolak?: string
  /** Minta nomor SK (keputusan admin atas perubahan status) */
  perluSk?: boolean
  aksi: (input: PutusanInput) => Promise<unknown>
}>(), { labelTolak: 'Tolak' })
const catatan = ref('')
const noSk = ref('')
const busy = ref<'ya' | 'tidak' | null>(null)
const error = ref<string | null>(null)

async function kirim(setuju: boolean) {
  busy.value = setuju ? 'ya' : 'tidak'
  error.value = null
  try {
    await props.aksi({ setuju, catatan: catatan.value, noSk: noSk.value })
  }
  catch (e) {
    error.value = e instanceof Error ? e.message : 'Gagal menyimpan.'
  }
  finally {
    busy.value = null
  }
}
</script>

<template>
  <section class="space-y-4 rounded-lg border border-amber-500/40 bg-amber-500/5 p-4">
    <p class="font-medium">
      {{ judul }}
    </p>
    <Alert v-if="error" variant="destructive" class="border-destructive/30 bg-destructive/5">
      <CircleAlert />
      <AlertDescription>{{ error }}</AlertDescription>
    </Alert>
    <div v-if="perluSk" class="space-y-1.5">
      <Label for="no-sk">Nomor SK</Label>
      <Input id="no-sk" v-model="noSk" class="h-9 bg-card" />
    </div>
    <div class="space-y-1.5">
      <Label for="catatan-putusan">Catatan (wajib bila {{ labelTolak === 'Tolak' ? 'ditolak' : 'dikembalikan' }})</Label>
      <Textarea id="catatan-putusan" v-model="catatan" class="min-h-16 bg-card" />
    </div>
    <div class="flex justify-end gap-2">
      <Button variant="outline" class="text-destructive" :disabled="!!busy" @click="kirim(false)">
        <Loader2 v-if="busy === 'tidak'" class="animate-spin" /><CircleX v-else /> {{ labelTolak }}
      </Button>
      <Button v-if="labelSetuju" :disabled="!!busy || (perluSk && !noSk.trim())" @click="kirim(true)">
        <Loader2 v-if="busy === 'ya'" class="animate-spin" /><CircleCheck v-else /> {{ labelSetuju }}
      </Button>
    </div>
  </section>
</template>
