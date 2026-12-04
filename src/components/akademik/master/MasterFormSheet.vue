<script setup lang="ts">
import type { MasterEntity, MasterRecord } from '@/types/master'
import { CircleAlert, Loader2, Lock } from '@lucide/vue'
import { computed, ref, toRef, watch } from 'vue'
import { toast } from 'vue-sonner'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { useMasterDataStore } from '@/stores/masterData'
import MasterFormFields from './MasterFormFields.vue'
import { useMasterForm } from './useMasterForm'

/** Panel samping untuk tambah / ubah satu data master. */
const props = defineProps<{
  entity: MasterEntity
  /** null = tambah data baru */
  record: MasterRecord | null
  /** Hanya lihat (admin tidak berwenang mengubah) */
  readOnly?: boolean
}>()
const open = defineModel<boolean>('open', { required: true })
const emit = defineEmits<{ saved: [record: MasterRecord] }>()

const store = useMasterDataStore()
const { form, errors, reset, validate, payload } = useMasterForm(toRef(props, 'entity'))
const saving = ref(false)
const serverError = ref<string | null>(null)

/** Field prodi/fakultas dikunci bila wilayah admin hanya satu unit. */
const locked = computed(() => {
  const keys: string[] = []
  if (store.allowedProdi?.size === 1)
    keys.push('prodiId')
  if (store.allowedFakultas?.size === 1)
    keys.push('fakultasId')
  return keys
})

watch(open, (isOpen) => {
  if (isOpen) {
    const defaults: Record<string, unknown> = {}
    if (store.allowedProdi?.size === 1 && props.entity.fields.some(f => f.key === 'prodiId'))
      defaults.prodiId = [...store.allowedProdi][0]
    reset(props.record, defaults)
    serverError.value = null
  }
})

async function submit() {
  if (props.readOnly)
    return
  serverError.value = null
  if (!validate())
    return
  saving.value = true
  try {
    const data = payload()
    const saved = props.record
      ? await store.update(props.entity.key, { ...data, id: props.record.id })
      : await store.create(props.entity.key, data)
    toast.success(props.record ? `${props.entity.singular} berhasil diperbarui.` : `${props.entity.singular} berhasil ditambahkan.`)
    emit('saved', saved)
    open.value = false
  }
  catch (e) {
    serverError.value = e instanceof Error ? e.message : 'Gagal menyimpan data.'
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
        <SheetTitle>{{ readOnly ? `Detail ${entity.singular}` : record ? `Ubah ${entity.singular}` : `Tambah ${entity.singular}` }}</SheetTitle>
        <SheetDescription>{{ entity.description }}</SheetDescription>
      </SheetHeader>

      <form id="master-form" class="flex-1 overflow-y-auto p-5" novalidate @submit.prevent="submit">
        <Alert v-if="serverError" variant="destructive" class="mb-4 border-destructive/30 bg-destructive/5">
          <CircleAlert />
          <AlertDescription>{{ serverError }}</AlertDescription>
        </Alert>
        <p v-if="readOnly" class="mb-4 flex items-center gap-2 rounded-lg border bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
          <Lock class="size-3.5 shrink-0" />
          Hanya lihat. Data ini dikelola {{ store.permission(entity.key)?.managedBy }}.
        </p>
        <MasterFormFields v-model="form" :entity="entity" :errors="errors" :disabled="saving || readOnly" :locked="locked" />
      </form>

      <SheetFooter class="flex-row justify-end gap-2 border-t p-4">
        <Button variant="outline" type="button" :disabled="saving" @click="open = false">
          {{ readOnly ? 'Tutup' : 'Batal' }}
        </Button>
        <Button v-if="!readOnly" type="submit" form="master-form" :disabled="saving">
          <Loader2 v-if="saving" class="animate-spin" />
          {{ saving ? 'Menyimpan…' : 'Simpan' }}
        </Button>
      </SheetFooter>
    </SheetContent>
  </Sheet>
</template>
