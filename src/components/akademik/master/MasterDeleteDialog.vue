<script setup lang="ts">
import type { MasterEntity, MasterRecord } from '@/types/master'
import { Loader2, Trash2 } from '@lucide/vue'
import { computed, ref, watch } from 'vue'
import { toast } from 'vue-sonner'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { useMasterDataStore } from '@/stores/masterData'

const props = defineProps<{ entity: MasterEntity, record: MasterRecord | null }>()
const open = defineModel<boolean>('open', { required: true })
const emit = defineEmits<{ deleted: [] }>()

const store = useMasterDataStore()
const deleting = ref(false)
const error = ref<string | null>(null)

watch(open, (v) => {
  if (v)
    error.value = null
})

const name = computed(() => (props.record ? store.labelOf(props.entity.key, props.record.id) : ''))

async function confirm() {
  if (!props.record)
    return
  deleting.value = true
  error.value = null
  try {
    await store.remove(props.entity.key, props.record.id)
    toast.success(`${props.entity.singular} berhasil dihapus.`)
    emit('deleted')
    open.value = false
  }
  catch (e) {
    error.value = e instanceof Error ? e.message : 'Gagal menghapus data.'
  }
  finally {
    deleting.value = false
  }
}
</script>

<template>
  <AlertDialog v-model:open="open">
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>Hapus {{ entity.singular.toLowerCase() }}?</AlertDialogTitle>
        <AlertDialogDescription>
          <span class="font-medium text-foreground">{{ name }}</span> akan dihapus permanen. Tindakan ini tidak bisa dibatalkan.
        </AlertDialogDescription>
      </AlertDialogHeader>
      <p v-if="error" class="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
        {{ error }}
      </p>
      <AlertDialogFooter>
        <AlertDialogCancel :disabled="deleting">
          Batal
        </AlertDialogCancel>
        <Button variant="destructive" :disabled="deleting" @click="confirm">
          <Loader2 v-if="deleting" class="animate-spin" />
          <Trash2 v-else />
          Hapus
        </Button>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
</template>
