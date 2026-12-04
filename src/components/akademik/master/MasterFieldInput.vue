<script setup lang="ts">
import type { MasterField, MasterOption } from '@/types/master'
import { Search, X } from '@lucide/vue'
import { computed, ref } from 'vue'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'

/** Satu input form master data, jenis input mengikuti `field.type`. */
const props = defineProps<{
  field: MasterField
  /** Pilihan untuk relation / multirelation (sudah dihitung induk) */
  relationOptions?: MasterOption[]
  invalid?: boolean
  disabled?: boolean
  id: string
}>()

const model = defineModel<unknown>()
const NONE = '__none'

const options = computed(() => props.field.options ?? props.relationOptions ?? [])

const selectValue = computed({
  get: () => (model.value === undefined || model.value === null || model.value === '' ? undefined : String(model.value)),
  set: (v) => { model.value = v === NONE ? undefined : v },
})

const textValue = computed({
  get: () => (model.value === undefined || model.value === null ? '' : String(model.value)),
  set: (v: string | number) => { model.value = v },
})

// --- multirelation ---
const multiSearch = ref('')
const selected = computed<string[]>(() => (Array.isArray(model.value) ? model.value as string[] : []))
const multiFiltered = computed(() => {
  const q = multiSearch.value.toLowerCase().trim()
  return q ? options.value.filter(o => o.label.toLowerCase().includes(q)) : options.value
})
function toggle(id: string, on: boolean | 'indeterminate') {
  model.value = on === true ? [...selected.value, id] : selected.value.filter(x => x !== id)
}
const labelOf = (id: string) => options.value.find(o => o.value === id)?.label ?? id
</script>

<template>
  <Textarea
    v-if="field.type === 'textarea'"
    :id="id"
    v-model="textValue"
    :placeholder="field.placeholder"
    :aria-invalid="invalid || undefined"
    :disabled="disabled"
    class="min-h-20"
  />

  <div v-else-if="field.type === 'boolean'" class="flex h-9 items-center gap-3">
    <Switch :id="id" :model-value="!!model" :disabled="disabled" @update:model-value="v => (model = v)" />
    <span class="text-sm text-muted-foreground">
      {{ model ? (field.booleanLabels?.[0] ?? 'Ya') : (field.booleanLabels?.[1] ?? 'Tidak') }}
    </span>
  </div>

  <Select v-else-if="field.type === 'select' || field.type === 'relation'" v-model="selectValue" :disabled="disabled">
    <SelectTrigger :id="id" class="h-9 w-full" :aria-invalid="invalid || undefined">
      <SelectValue :placeholder="`Pilih ${field.label.toLowerCase()}`" />
    </SelectTrigger>
    <SelectContent class="max-h-72">
      <SelectItem v-if="!field.required && selectValue" :value="NONE" class="text-muted-foreground">
        — Kosongkan —
      </SelectItem>
      <SelectItem v-for="o in options" :key="o.value" :value="o.value">
        {{ o.label }}
      </SelectItem>
      <p v-if="!options.length" class="px-2 py-3 text-center text-xs text-muted-foreground">
        Tidak ada pilihan.
      </p>
    </SelectContent>
  </Select>

  <div v-else-if="field.type === 'multirelation'" class="rounded-lg border" :class="invalid && 'border-destructive'">
    <div v-if="selected.length" class="flex flex-wrap gap-1.5 border-b p-2">
      <span v-for="sid in selected" :key="sid" class="inline-flex items-center gap-1 rounded-md bg-secondary py-0.5 pr-1 pl-2 text-xs">
        {{ labelOf(sid) }}
        <button type="button" class="rounded p-0.5 hover:bg-background" :aria-label="`Hapus ${labelOf(sid)}`" :disabled="disabled" @click="toggle(sid, false)">
          <X class="size-3" />
        </button>
      </span>
    </div>
    <div class="relative border-b">
      <Search class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
      <input
        v-model="multiSearch"
        type="search"
        placeholder="Cari…"
        class="h-9 w-full bg-transparent pr-2 pl-8 text-sm outline-none"
        :disabled="disabled"
      >
    </div>
    <ul class="max-h-44 overflow-y-auto p-1">
      <li v-for="o in multiFiltered" :key="o.value">
        <label class="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-muted">
          <Checkbox :model-value="selected.includes(o.value)" :disabled="disabled" @update:model-value="v => toggle(o.value, v)" />
          <span class="truncate">{{ o.label }}</span>
        </label>
      </li>
      <li v-if="!multiFiltered.length" class="px-2 py-3 text-center text-xs text-muted-foreground">
        Tidak ada pilihan.
      </li>
    </ul>
  </div>

  <Input
    v-else
    :id="id"
    v-model="textValue"
    :type="field.type === 'number' ? 'number' : field.type === 'email' ? 'email' : field.type === 'date' ? 'date' : field.type === 'time' ? 'time' : 'text'"
    :placeholder="field.placeholder"
    :min="field.min"
    :max="field.max"
    :step="field.step"
    :aria-invalid="invalid || undefined"
    :disabled="disabled"
    class="h-9"
  />
</template>
