<script setup lang="ts">
import type { MasterEntity } from '@/types/master'
import { Loader2, Lock, Save } from '@lucide/vue'
import { computed, onMounted, ref, toRef } from 'vue'
import { toast } from 'vue-sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardFooter } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useMasterDataStore } from '@/stores/masterData'
import MasterFormFields from './MasterFormFields.vue'
import { useMasterForm } from './useMasterForm'

/** Form untuk master data yang hanya berisi satu data (mis. profil perguruan tinggi). */
const props = defineProps<{ entity: MasterEntity }>()
const store = useMasterDataStore()
const { form, errors, reset, validate, payload } = useMasterForm(toRef(props, 'entity'))
const loading = ref(true)
const saving = ref(false)
const readOnly = computed(() => !store.permission(props.entity.key)?.canEdit)

onMounted(async () => {
  const rows = await store.ensure(props.entity.key, true)
  reset(rows[0] ?? null)
  loading.value = false
})

async function save() {
  if (!validate())
    return
  saving.value = true
  try {
    const data = payload()
    const saved = form.value.id
      ? await store.update(props.entity.key, { ...data, id: String(form.value.id) })
      : await store.create(props.entity.key, data)
    reset(saved)
    toast.success(`${props.entity.label} berhasil disimpan.`)
  }
  catch (e) {
    toast.error(e instanceof Error ? e.message : 'Gagal menyimpan data.')
  }
  finally {
    saving.value = false
  }
}
</script>

<template>
  <Card class="max-w-3xl">
    <CardContent>
      <div v-if="loading" class="grid gap-4 sm:grid-cols-2">
        <Skeleton v-for="i in 8" :key="i" class="h-14" />
      </div>
      <form v-else id="singleton-form" novalidate @submit.prevent="save">
        <MasterFormFields v-model="form" :entity="entity" :errors="errors" :disabled="saving || readOnly" />
      </form>
    </CardContent>
    <CardFooter class="justify-end border-t pt-4">
      <p v-if="readOnly" class="mr-auto flex items-center gap-2 text-xs text-muted-foreground">
        <Lock class="size-3.5" /> Hanya lihat. Dikelola {{ store.permission(entity.key)?.managedBy }}.
      </p>
      <Button v-else type="submit" form="singleton-form" :disabled="saving || loading">
        <Loader2 v-if="saving" class="animate-spin" />
        <Save v-else />
        Simpan perubahan
      </Button>
    </CardFooter>
  </Card>
</template>
