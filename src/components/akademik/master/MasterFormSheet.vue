<script setup lang="ts">
import type { MasterEntity, MasterRecord } from '@/types/master'
import { CircleAlert, Loader2 } from '@lucide/vue'
import { ref, toRef, watch } from 'vue'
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
}>()
const open = defineModel<boolean>('open', { required: true })
const emit = defineEmits<{ saved: [record: MasterRecord] }>()

const store = useMasterDataStore()
const { form, errors, reset, validate, payload } = useMasterForm(toRef(props, 'entity'))
const saving = ref(false)
const serverError = ref<string | null>(null)

watch(open, (isOpen) => {
  if (isOpen) {
    reset(props.record)
    serverError.value = null
  }
})

async function submit() {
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
    <SheetContent class="w-full gap-0 p-0 sm:max-w-xl">
      <SheetHeader class="border-b p-5">
        <SheetTitle>{{ record ? `Ubah ${entity.singular}` : `Tambah ${entity.singular}` }}</SheetTitle>
        <SheetDescription>{{ entity.description }}</SheetDescription>
      </SheetHeader>

      <form id="master-form" class="flex-1 overflow-y-auto p-5" novalidate @submit.prevent="submit">
        <Alert v-if="serverError" variant="destructive" class="mb-4 border-destructive/30 bg-destructive/5">
          <CircleAlert />
          <AlertDescription>{{ serverError }}</AlertDescription>
        </Alert>
        <MasterFormFields v-model="form" :entity="entity" :errors="errors" :disabled="saving" />
      </form>

      <SheetFooter class="flex-row justify-end gap-2 border-t p-4">
        <Button variant="outline" type="button" :disabled="saving" @click="open = false">
          Batal
        </Button>
        <Button type="submit" form="master-form" :disabled="saving">
          <Loader2 v-if="saving" class="animate-spin" />
          {{ saving ? 'Menyimpan…' : 'Simpan' }}
        </Button>
      </SheetFooter>
    </SheetContent>
  </Sheet>
</template>
