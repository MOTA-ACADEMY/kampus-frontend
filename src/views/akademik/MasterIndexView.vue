<script setup lang="ts">
import { ChevronRight, Lock, Search, SearchX } from '@lucide/vue'
import { computed, onMounted, ref } from 'vue'
import PageHeader from '@/components/akademik/PageHeader.vue'
import { Skeleton } from '@/components/ui/skeleton'
import { akademikIcon } from '@/config/akademik/icons'
import { masterEntities, masterGroups } from '@/config/akademik/master-entities'
import { useMasterDataStore } from '@/stores/masterData'

const store = useMasterDataStore()
const counts = ref<Record<string, number> | null>(null)
const query = ref('')

onMounted(async () => {
  counts.value = await store.counts()
})

const groups = computed(() => {
  const q = query.value.toLowerCase().trim()
  return masterGroups
    .map(g => ({
      ...g,
      entities: masterEntities.filter(e => e.group === g.key && (!q || `${e.label} ${e.description}`.toLowerCase().includes(q))),
    }))
    .filter(g => g.entities.length)
})
</script>

<template>
  <div class="mx-auto max-w-7xl space-y-6 p-4 sm:p-6">
    <PageHeader
      title="Master Data"
      :description="`${masterEntities.length} jenis data induk yang dipakai seluruh modul akademik: KRS, KHS, RPS, jadwal, dan kerja praktek.`"
    >
      <template #actions>
        <div class="relative w-full sm:w-64">
          <Search class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            v-model="query"
            type="search"
            placeholder="Cari master data…"
            aria-label="Cari master data"
            class="h-9 w-full rounded-lg border border-input bg-card pr-3 pl-8 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          >
        </div>
      </template>
    </PageHeader>

    <!-- Lompat ke grup -->
    <nav v-if="!query" class="flex flex-wrap gap-2" aria-label="Grup master data">
      <a
        v-for="g in groups"
        :key="g.key"
        :href="`#${g.key}`"
        class="inline-flex items-center gap-1.5 rounded-full border bg-card px-3 py-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <component :is="akademikIcon(g.icon)" class="size-3.5" />
        {{ g.label }}
      </a>
    </nav>

    <section v-for="g in groups" :id="g.key" :key="g.key" class="scroll-mt-20">
      <div class="mb-3">
        <h2 class="flex items-center gap-2 font-semibold">
          <component :is="akademikIcon(g.icon)" class="size-4 text-primary" />
          {{ g.label }}
        </h2>
        <p class="text-sm text-muted-foreground">
          {{ g.description }}
        </p>
      </div>
      <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        <RouterLink
          v-for="e in g.entities"
          :key="e.key"
          :to="{ name: 'akademik-master-entity', params: { entity: e.key } }"
          class="group/item flex items-start gap-3 rounded-xl bg-card p-4 ring-1 ring-foreground/10 transition-all outline-none hover:shadow-md hover:ring-primary/40 focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <div class="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
            <component :is="akademikIcon(e.icon)" class="size-4.5" />
          </div>
          <div class="min-w-0 flex-1">
            <div class="flex items-start justify-between gap-2">
              <p class="text-sm leading-snug font-medium">
                {{ e.label }}
              </p>
              <Skeleton v-if="!counts" class="h-4 w-6" />
              <span v-else class="mt-px shrink-0 text-xs whitespace-nowrap text-muted-foreground tabular-nums">
                {{ e.singleton ? (e.singletonLabel ?? 'Profil') : `${counts[e.key] ?? 0} data` }}
              </span>
            </div>
            <p class="mt-1 line-clamp-2 text-xs text-muted-foreground">
              {{ e.description }}
            </p>
            <p v-if="store.permission(e.key)?.readOnly" class="mt-2 inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">
              <Lock class="size-3" /> Hanya lihat
            </p>
          </div>
          <ChevronRight class="mt-2 size-4 shrink-0 text-muted-foreground transition-transform group-hover/item:translate-x-0.5" />
        </RouterLink>
      </div>
    </section>

    <div v-if="!groups.length" class="flex flex-col items-center rounded-xl border border-dashed py-14 text-center">
      <SearchX class="size-6 text-muted-foreground" />
      <p class="mt-3 font-medium">
        Master data “{{ query }}” tidak ditemukan
      </p>
    </div>
  </div>
</template>
