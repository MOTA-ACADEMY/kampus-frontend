<script setup lang="ts">
import type { MasterEntity } from '@/types/master'
import { Label } from '@/components/ui/label'
import MasterFieldInput from './MasterFieldInput.vue'
import { useRelationOptions } from './useRelationOptions'

/** Grid field form master data (2 kolom, field `span: 2` selebar penuh). */
const props = defineProps<{
  entity: MasterEntity
  errors: Record<string, string>
  disabled?: boolean
  /** Field yang dikunci (mis. prodi untuk Admin Prodi) */
  locked?: string[]
}>()
const form = defineModel<Record<string, unknown>>({ required: true })
const { relationOptions } = useRelationOptions()

function update(key: string, value: unknown) {
  const next: Record<string, unknown> = { ...form.value, [key]: value }
  // Ganti prodi -> buang pilihan yang tidak lagi sesuai prodi (dosen, kurikulum, MK, ...)
  if (key === 'prodiId' || key === 'kurikulumId') {
    for (const f of props.entity.fields) {
      if (f.key === key || !f.relation || !['kurikulum', 'dosen', 'mata-kuliah', 'peminatan'].includes(f.relation))
        continue
      const allowed = relationOptions(f, next, props.entity.key).map(o => o.value)
      const cur = next[f.key]
      if (Array.isArray(cur))
        next[f.key] = cur.filter(id => allowed.includes(id))
      else if (cur && !allowed.includes(String(cur)))
        next[f.key] = undefined
    }
  }
  form.value = next
}
</script>

<template>
  <div class="grid gap-x-4 gap-y-4 sm:grid-cols-2">
    <div
      v-for="field in entity.fields"
      :key="field.key"
      class="space-y-1.5"
      :class="field.span === 2 || field.type === 'textarea' || field.type === 'multirelation' ? 'sm:col-span-2' : ''"
    >
      <Label :for="`f-${field.key}`" class="gap-1">
        {{ field.label }}
        <span v-if="field.required" class="text-destructive" aria-hidden="true">*</span>
      </Label>
      <MasterFieldInput
        :id="`f-${field.key}`"
        :model-value="form[field.key]"
        :field="field"
        :relation-options="field.relation ? relationOptions(field, form, entity.key) : undefined"
        :invalid="!!errors[field.key]"
        :disabled="disabled || locked?.includes(field.key) || (field.createOnly && !!form.id)"
        @update:model-value="v => update(field.key, v)"
      />
      <p v-if="errors[field.key]" class="text-xs text-destructive">
        {{ errors[field.key] }}
      </p>
      <p v-else-if="field.help" class="text-xs text-muted-foreground">
        {{ field.help }}
      </p>
    </div>
  </div>
</template>
