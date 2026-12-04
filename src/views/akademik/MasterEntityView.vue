<script setup lang="ts">
import type { MasterField, MasterOption, MasterRecord } from '@/types/master'
import { refDebounced } from '@vueuse/core'
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Ellipsis,
  Eye,
  FilterX,
  Info,
  Pencil,
  Plus,
  Search,
  SearchX,
  Trash2,
} from '@lucide/vue'
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import MasterCell from '@/components/akademik/master/MasterCell.vue'
import MasterDeleteDialog from '@/components/akademik/master/MasterDeleteDialog.vue'
import MasterFormSheet from '@/components/akademik/master/MasterFormSheet.vue'
import MasterSingletonForm from '@/components/akademik/master/MasterSingletonForm.vue'
import { useRelationOptions } from '@/components/akademik/master/useRelationOptions'
import PageHeader from '@/components/akademik/PageHeader.vue'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { akademikIcon } from '@/config/akademik/icons'
import { getMasterEntity, masterGroups } from '@/config/akademik/master-entities'
import { useMasterDataStore } from '@/stores/masterData'

const route = useRoute()
const store = useMasterDataStore()
const { relationOptions } = useRelationOptions()

const entity = computed(() => getMasterEntity(String(route.params.entity)))
const group = computed(() => masterGroups.find(g => g.key === entity.value?.group))
const columns = computed(() => entity.value?.fields.filter(f => f.table) ?? [])
const filterFields = computed(() => entity.value?.fields.filter(f => f.filter) ?? [])
const perm = computed(() => (entity.value ? store.permission(entity.value.key) : null))
/** Data dibatasi ke wilayah admin? (untuk keterangan di atas tabel) */
const scoped = computed(() => !!entity.value?.access?.rowScope && !!store.scope && store.scope.level !== 'universitas')

// ---------- state tabel ----------
const search = ref('')
const searchDebounced = refDebounced(search, 250)
const filters = ref<Record<string, string | undefined>>({})
const sort = ref<{ key: string, dir: 'asc' | 'desc' } | undefined>()
const page = ref(1)
const pageSize = ref(10)

const rows = ref<MasterRecord[]>([])
const total = ref(0)
const loading = ref(false)
const loadedOnce = ref(false)
const error = ref<string | null>(null)

const isFiltering = computed(() => !!search.value || Object.values(filters.value).some(v => v !== undefined))
const pageCount = computed(() => Math.max(1, Math.ceil(total.value / pageSize.value)))
const rangeText = computed(() => {
  if (!loadedOnce.value)
    return 'Memuat…'
  if (!total.value)
    return '0 data'
  const from = (page.value - 1) * pageSize.value + 1
  return `${from}–${Math.min(total.value, page.value * pageSize.value)} dari ${total.value.toLocaleString('id-ID')}`
})

let requestId = 0
async function load() {
  if (!entity.value || entity.value.singleton)
    return
  const id = ++requestId
  loading.value = true
  error.value = null
  try {
    const result = await store.list(entity.value.key, {
      search: searchDebounced.value,
      filters: filters.value,
      sort: sort.value,
      page: page.value,
      pageSize: pageSize.value,
    })
    if (id !== requestId)
      return
    rows.value = result.items
    total.value = result.total
    loadedOnce.value = true
  }
  catch (e) {
    error.value = e instanceof Error ? e.message : 'Gagal memuat data.'
  }
  finally {
    if (id === requestId)
      loading.value = false
  }
}

// Ganti entitas -> reset semua state
watch(entity, async (e) => {
  search.value = ''
  filters.value = {}
  sort.value = undefined
  page.value = 1
  rows.value = []
  total.value = 0
  loadedOnce.value = false
  if (!e)
    return
  document.title = `${e.label} · Master Data · Portal Kampus`
  await Promise.all([store.ensureRelations(e.key), store.ensure(e.key)])
  load()
}, { immediate: true })

watch([searchDebounced, filters, pageSize], () => {
  page.value = 1
  load()
}, { deep: true })
watch([page, sort], load)

function toggleSort(field: MasterField) {
  const s = sort.value
  if (!s || s.key !== field.key)
    sort.value = { key: field.key, dir: 'asc' }
  else if (s.dir === 'asc')
    sort.value = { key: field.key, dir: 'desc' }
  else sort.value = undefined
}

const ALL = '__all'
function filterOptions(field: MasterField): MasterOption[] {
  if (field.type === 'select')
    return field.options ?? []
  if (field.type === 'relation')
    return relationOptions(field)
  if (field.type === 'boolean')
    return [{ value: 'true', label: field.booleanLabels?.[0] ?? 'Ya' }, { value: 'false', label: field.booleanLabels?.[1] ?? 'Tidak' }]
  // number / text: nilai unik yang ada di data
  const values = [...new Set((store.cache[entity.value!.key] ?? []).map(r => r[field.key]).filter(v => v !== undefined && v !== ''))]
  return values
    .sort((a, b) => String(a).localeCompare(String(b), 'id', { numeric: true }))
    .map(v => ({ value: String(v), label: field.key === 'semester' ? `Semester ${v}` : String(v) }))
}
function setFilter(key: string, value: unknown) {
  filters.value = { ...filters.value, [key]: value === ALL ? undefined : String(value) }
}
function resetFilters() {
  search.value = ''
  filters.value = {}
}

// ---------- form & hapus ----------
const formOpen = ref(false)
const editing = ref<MasterRecord | null>(null)
const deleteOpen = ref(false)
const deleting = ref<MasterRecord | null>(null)

function openCreate() {
  editing.value = null
  formOpen.value = true
}
function openEdit(row: MasterRecord) {
  editing.value = row
  formOpen.value = true
}
function openDelete(row: MasterRecord) {
  deleting.value = row
  deleteOpen.value = true
}
async function afterChange() {
  await store.ensure(entity.value!.key)
  load()
}
</script>

<template>
  <div class="mx-auto max-w-7xl space-y-5 p-4 sm:p-6">
    <template v-if="!entity">
      <div class="rounded-xl border border-dashed p-10 text-center">
        <p class="font-semibold">
          Master data tidak ditemukan
        </p>
        <Button variant="outline" class="mt-4" as-child>
          <RouterLink :to="{ name: 'akademik-master' }">
            <ArrowLeft /> Kembali ke master data
          </RouterLink>
        </Button>
      </div>
    </template>

    <template v-else>
      <PageHeader :title="entity.label" :description="entity.description">
        <template #eyebrow>
          <RouterLink
            :to="{ name: 'akademik-master', hash: `#${entity.group}` }"
            class="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            <component :is="akademikIcon(group?.icon ?? '')" class="size-3.5" />
            {{ group?.label }}
          </RouterLink>
        </template>
        <template v-if="!entity.singleton && perm?.canCreate" #actions>
          <Button @click="openCreate">
            <Plus /> Tambah {{ entity.singular.toLowerCase() }}
          </Button>
        </template>
      </PageHeader>

      <div
        v-if="!entity.singleton && (perm?.readOnly || scoped || (perm && !perm.canCreate))"
        class="flex items-start gap-2.5 rounded-lg border bg-card px-3.5 py-2.5 text-sm text-muted-foreground"
      >
        <Info class="mt-0.5 size-4 shrink-0 text-primary" />
        <p>
          <template v-if="perm?.readOnly">
            Anda hanya dapat <span class="font-medium text-foreground">melihat</span> data ini. Perubahan dilakukan oleh {{ perm.managedBy }}.
          </template>
          <template v-else-if="perm && !perm.canCreate">
            Anda dapat <span class="font-medium text-foreground">mengubah</span> data di wilayah Anda. Penambahan & penghapusan dilakukan oleh Admin Universitas.
          </template>
          <template v-if="scoped">
            Menampilkan data <span class="font-medium text-foreground">{{ store.scope?.unitLabel }}</span> saja.
          </template>
        </p>
      </div>

      <MasterSingletonForm v-if="entity.singleton" :key="entity.key" :entity="entity" />

      <div v-else class="overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10">
        <!-- Toolbar -->
        <div class="flex flex-wrap items-center gap-2 border-b p-3">
          <div v-if="entity.searchFields.length" class="relative w-full sm:w-72">
            <Search class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              v-model="search"
              type="search"
              :placeholder="`Cari ${entity.label.toLowerCase()}…`"
              class="h-9 w-full rounded-lg border border-input bg-transparent pr-3 pl-8 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            >
          </div>
          <Select
            v-for="f in filterFields"
            :key="f.key"
            :model-value="filters[f.key] ?? ALL"
            @update:model-value="v => setFilter(f.key, v)"
          >
            <SelectTrigger class="h-9 max-w-56" :class="filters[f.key] && 'border-primary/50 bg-primary/5'">
              <span class="text-muted-foreground">{{ f.label }}:</span>
              <SelectValue />
            </SelectTrigger>
            <SelectContent class="max-h-72">
              <SelectItem :value="ALL">
                Semua
              </SelectItem>
              <SelectItem v-for="o in filterOptions(f)" :key="o.value" :value="o.value">
                {{ o.label }}
              </SelectItem>
            </SelectContent>
          </Select>
          <Button v-if="isFiltering" variant="ghost" size="sm" class="text-muted-foreground" @click="resetFilters">
            <FilterX /> Reset
          </Button>
        </div>

        <!-- Tabel -->
        <div class="overflow-x-auto" :class="loading && loadedOnce && 'opacity-60 transition-opacity'">
          <Table>
            <TableHeader>
              <TableRow class="bg-muted/40 hover:bg-muted/40">
                <TableHead v-for="col in columns" :key="col.key" class="h-10 whitespace-nowrap first:pl-4">
                  <button
                    type="button"
                    class="-ml-1 inline-flex items-center gap-1 rounded px-1 py-0.5 hover:bg-muted hover:text-foreground"
                    :aria-label="`Urutkan berdasarkan ${col.label}`"
                    @click="toggleSort(col)"
                  >
                    {{ col.label }}
                    <ArrowUp v-if="sort?.key === col.key && sort.dir === 'asc'" class="size-3.5" />
                    <ArrowDown v-else-if="sort?.key === col.key && sort.dir === 'desc'" class="size-3.5" />
                    <ArrowUpDown v-else class="size-3.5 opacity-40" />
                  </button>
                </TableHead>
                <TableHead class="w-12 pr-4">
                  <span class="sr-only">Aksi</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <template v-if="!loadedOnce && loading">
                <TableRow v-for="i in 6" :key="i">
                  <TableCell v-for="col in columns" :key="col.key" class="first:pl-4">
                    <Skeleton class="h-4 w-24" />
                  </TableCell>
                  <TableCell />
                </TableRow>
              </template>
              <TableRow
                v-for="row in rows"
                v-else
                :key="row.id"
                class="cursor-pointer"
                @click="openEdit(row)"
              >
                <TableCell
                  v-for="(col, ci) in columns"
                  :key="col.key"
                  class="max-w-sm first:pl-4"
                  :class="ci === 0 ? 'font-medium' : 'text-muted-foreground'"
                >
                  <MasterCell :field="col" :value="row[col.key]" />
                </TableCell>
                <TableCell class="pr-4 text-right" @click.stop>
                  <DropdownMenu>
                    <DropdownMenuTrigger as-child>
                      <Button variant="ghost" size="icon-sm" aria-label="Aksi">
                        <Ellipsis />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem v-if="perm?.canEdit" @select="openEdit(row)">
                        <Pencil /> Ubah
                      </DropdownMenuItem>
                      <DropdownMenuItem v-else @select="openEdit(row)">
                        <Eye /> Lihat detail
                      </DropdownMenuItem>
                      <template v-if="perm?.canDelete">
                        <DropdownMenuSeparator />
                        <DropdownMenuItem variant="destructive" @select="openDelete(row)">
                          <Trash2 /> Hapus
                        </DropdownMenuItem>
                      </template>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>

          <div v-if="loadedOnce && !rows.length" class="flex flex-col items-center px-6 py-14 text-center">
            <div class="grid size-11 place-items-center rounded-full bg-muted text-muted-foreground">
              <SearchX v-if="isFiltering" class="size-5" />
              <component :is="akademikIcon(entity.icon)" v-else class="size-5" />
            </div>
            <p class="mt-3 font-medium">
              {{ isFiltering ? 'Tidak ada data yang cocok' : `Belum ada data ${entity.label.toLowerCase()}` }}
            </p>
            <p class="mt-1 text-sm text-muted-foreground">
              {{ isFiltering ? 'Coba ubah kata kunci atau filter.' : perm?.canCreate ? `Tambahkan ${entity.singular.toLowerCase()} pertama.` : 'Belum ada data di wilayah Anda.' }}
            </p>
            <Button v-if="isFiltering" variant="outline" class="mt-4" @click="resetFilters">
              Reset filter
            </Button>
            <Button v-else-if="perm?.canCreate" class="mt-4" @click="openCreate">
              <Plus /> Tambah {{ entity.singular.toLowerCase() }}
            </Button>
          </div>
          <p v-if="error" class="p-4 text-sm text-destructive">
            {{ error }}
          </p>
        </div>

        <!-- Paginasi -->
        <div class="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3 text-sm text-muted-foreground">
          <span>{{ rangeText }}</span>
          <div class="flex items-center gap-3">
            <div class="flex items-center gap-2">
              <span class="hidden sm:inline">Baris</span>
              <Select :model-value="String(pageSize)" @update:model-value="v => (pageSize = Number(v))">
                <SelectTrigger size="sm" class="w-18" aria-label="Jumlah baris per halaman">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem v-for="n in [10, 25, 50]" :key="n" :value="String(n)">
                    {{ n }}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            <span class="tabular-nums">{{ page }} / {{ pageCount }}</span>
            <div class="flex gap-1">
              <Button variant="outline" size="icon-sm" :disabled="page <= 1" aria-label="Halaman sebelumnya" @click="page--">
                <ChevronLeft />
              </Button>
              <Button variant="outline" size="icon-sm" :disabled="page >= pageCount" aria-label="Halaman berikutnya" @click="page++">
                <ChevronRight />
              </Button>
            </div>
          </div>
        </div>
      </div>

      <MasterFormSheet v-if="!entity.singleton" v-model:open="formOpen" :entity="entity" :record="editing" :read-only="!perm?.canEdit" @saved="afterChange" />
      <MasterDeleteDialog v-if="!entity.singleton" v-model:open="deleteOpen" :entity="entity" :record="deleting" @deleted="afterChange" />
    </template>
  </div>
</template>
