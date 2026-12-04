<script setup lang="ts">
import type { MasterEntity } from '@/types/master'
import type { KelasKuliahView } from '@/types/perkuliahan'
import { CircleAlert, Clock, Loader2 } from '@lucide/vue'
import { computed, ref, watch } from 'vue'
import { toast } from 'vue-sonner'
import MasterFormFields from '@/components/akademik/master/MasterFormFields.vue'
import { useMasterForm } from '@/components/akademik/master/useMasterForm'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { hariLabel } from '@/lib/jadwal'
import { useKelasKuliahStore } from '@/stores/kelasKuliah'
import { useMasterDataStore } from '@/stores/masterData'

/** Tambah / ubah kelas kuliah. Memakai mesin form master data dengan definisi field khusus. */
const props = defineProps<{ kelas: KelasKuliahView | null }>()
const open = defineModel<boolean>('open', { required: true })
const emit = defineEmits<{ saved: [] }>()

const store = useKelasKuliahStore()
const master = useMasterDataStore()

const entity = ref<MasterEntity>({
  key: 'kelas-kuliah',
  group: 'perkuliahan',
  label: 'Kelas Kuliah',
  singular: 'Kelas',
  description: '',
  icon: 'calendar-clock',
  displayField: 'nama',
  searchFields: [],
  fields: [
    { key: 'prodiId', label: 'Program studi', type: 'relation', relation: 'prodi', required: true, span: 2 },
    { key: 'mataKuliahId', label: 'Mata kuliah', type: 'relation', relation: 'mata-kuliah', required: true, span: 2 },
    { key: 'nama', label: 'Nama kelas', type: 'text', required: true, placeholder: 'A' },
    { key: 'kuota', label: 'Kuota', type: 'number', required: true, min: 1, max: 400, defaultValue: 40 },
    { key: 'dosenIds', label: 'Dosen pengampu', type: 'multirelation', relation: 'dosen', required: true, span: 2 },
    { key: 'kelasProgramId', label: 'Kelas program', type: 'relation', relation: 'kelas-program', defaultValue: 'kp-pagi' },
    { key: 'hari', label: 'Hari', type: 'select', options: [1, 2, 3, 4, 5, 6].map(h => ({ value: String(h), label: hariLabel[h]! })) },
    { key: 'mulai', label: 'Jam mulai', type: 'time' },
    { key: 'selesai', label: 'Jam selesai', type: 'time' },
    { key: 'ruangId', label: 'Ruang', type: 'relation', relation: 'ruang', span: 2, help: 'Kosongkan hari, jam, dan ruang untuk MK tanpa tatap muka (KP, KKN, Tugas Akhir).' },
  ],
})

const { form, errors, reset, validate, payload } = useMasterForm(entity)
const saving = ref(false)
const serverError = ref<string | null>(null)

const locked = computed(() => (master.allowedProdi?.size === 1 ? ['prodiId'] : []))
const sesi = computed(() => (master.cache['sesi-kuliah'] ?? []).filter(s => !form.value.kelasProgramId || s.kelasProgramId === form.value.kelasProgramId))

watch(open, async (isOpen) => {
  if (!isOpen)
    return
  serverError.value = null
  await Promise.all(['prodi', 'mata-kuliah', 'dosen', 'kelas-program', 'ruang', 'sesi-kuliah', 'kurikulum'].map(e => master.ensure(e)))
  if (props.kelas) {
    const k = props.kelas
    reset({ id: k.id, prodiId: k.prodiId, mataKuliahId: k.mataKuliahId, nama: k.nama, kuota: k.kuota, dosenIds: k.dosenIds, kelasProgramId: k.kelasProgramId, hari: k.hari ? String(k.hari) : undefined, mulai: k.mulai, selesai: k.selesai, ruangId: k.ruangId })
  }
  else {
    const defaults: Record<string, unknown> = {}
    if (master.allowedProdi?.size === 1)
      defaults.prodiId = [...master.allowedProdi][0]
    reset(null, defaults)
  }
})

function isiSesi(mulai: unknown, selesai: unknown) {
  form.value = { ...form.value, mulai: String(mulai), selesai: String(selesai) }
}

async function submit() {
  serverError.value = null
  if (!validate())
    return
  saving.value = true
  try {
    const data = payload() as Record<string, never>
    if (props.kelas)
      await store.update(props.kelas.id, data)
    else
      await store.create(data)
    toast.success(props.kelas ? 'Kelas berhasil diperbarui.' : 'Kelas berhasil ditambahkan.')
    emit('saved')
    open.value = false
  }
  catch (e) {
    serverError.value = e instanceof Error ? e.message : 'Gagal menyimpan kelas.'
  }
  finally {
    saving.value = false
  }
}
</script>

<template>
  <Sheet v-model:open="open">
    <SheetContent class="w-full gap-0 p-0 data-[side=right]:sm:max-w-xl">
      <SheetHeader class="border-b p-5">
        <SheetTitle>{{ kelas ? `Ubah kelas ${kelas.kodeMk} ${kelas.nama}` : 'Tambah kelas kuliah' }}</SheetTitle>
        <SheetDescription>Kelas yang ditawarkan di periode aktif. Sistem menolak jadwal yang bentrok ruang atau dosen.</SheetDescription>
      </SheetHeader>
      <form id="kelas-form" class="flex-1 space-y-4 overflow-y-auto p-5" novalidate @submit.prevent="submit">
        <Alert v-if="serverError" variant="destructive" class="border-destructive/30 bg-destructive/5">
          <CircleAlert />
          <AlertDescription>{{ serverError }}</AlertDescription>
        </Alert>
        <MasterFormFields v-model="form" :entity="entity" :errors="errors" :disabled="saving" :locked="locked" />
        <div v-if="sesi.length" class="rounded-lg border bg-muted/40 p-3">
          <p class="mb-2 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <Clock class="size-3.5" /> Isi jam dari sesi kuliah
          </p>
          <div class="flex flex-wrap gap-1.5">
            <Button
              v-for="s in sesi"
              :key="s.id"
              type="button"
              size="xs"
              :variant="form.mulai === s.mulai && form.selesai === s.selesai ? 'default' : 'outline'"
              @click="isiSesi(s.mulai, s.selesai)"
            >
              {{ s.nama }} · {{ s.mulai }}–{{ s.selesai }}
            </Button>
          </div>
        </div>
      </form>
      <SheetFooter class="flex-row justify-end gap-2 border-t p-4">
        <Button variant="outline" type="button" :disabled="saving" @click="open = false">
          Batal
        </Button>
        <Button type="submit" form="kelas-form" :disabled="saving">
          <Loader2 v-if="saving" class="animate-spin" />
          {{ saving ? 'Menyimpan…' : 'Simpan' }}
        </Button>
      </SheetFooter>
    </SheetContent>
  </Sheet>
</template>
