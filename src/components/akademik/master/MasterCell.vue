<script setup lang="ts">
import type { MasterField } from '@/types/master'
import { computed } from 'vue'
import { Badge } from '@/components/ui/badge'
import { formatTanggal } from '@/lib/format'
import { useMasterDataStore } from '@/stores/masterData'

/** Menampilkan satu nilai field di sel tabel sesuai tipenya. */
const props = defineProps<{ field: MasterField, value: unknown }>()
const store = useMasterDataStore()

const option = computed(() => props.field.options?.find(o => o.value === props.value))
const empty = computed(() => props.value === undefined || props.value === null || props.value === '' || (Array.isArray(props.value) && !props.value.length))
</script>

<template>
  <span v-if="empty" class="text-muted-foreground">—</span>
  <template v-else-if="field.type === 'boolean'">
    <span class="inline-flex items-center gap-1.5">
      <span class="size-1.5 rounded-full" :class="value ? 'bg-emerald-500' : 'bg-muted-foreground/40'" />
      {{ value ? (field.booleanLabels?.[0] ?? 'Ya') : (field.booleanLabels?.[1] ?? 'Tidak') }}
    </span>
  </template>
  <Badge v-else-if="field.type === 'select' && option?.badge" :variant="option.badge">
    {{ option.label }}
  </Badge>
  <template v-else-if="field.type === 'select'">
    {{ option?.label ?? value }}
  </template>
  <template v-else-if="field.type === 'relation'">
    {{ store.labelOf(field.relation!, value) }}
  </template>
  <template v-else-if="field.type === 'multirelation'">
    {{ (value as string[]).map(id => store.labelOf(field.relation!, id)).join(', ') }}
  </template>
  <template v-else-if="field.type === 'date'">
    {{ formatTanggal(String(value)) }}
  </template>
  <span v-else-if="field.type === 'number'" class="tabular-nums">{{ field.plain ? value : Number(value).toLocaleString('id-ID') }}</span>
  <span v-else-if="field.type === 'textarea'" class="line-clamp-2 max-w-md whitespace-normal">{{ value }}</span>
  <template v-else>
    {{ value }}
  </template>
</template>
