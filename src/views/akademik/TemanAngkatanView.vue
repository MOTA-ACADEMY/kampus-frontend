<script setup lang="ts">
import { Search, SearchX, ShieldCheck } from '@lucide/vue'
import { cn } from 'cn'
import { computed, onMounted, ref } from 'vue'
import PageHeader from '@/components/akademik/PageHeader.vue'
import PageState from '@/components/akademik/PageState.vue'
import StatusMahasiswaBadge from '@/components/akademik/StatusMahasiswaBadge.vue'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { inisial } from '@/lib/format'
import { useMahasiswaAkademikStore } from '@/stores/mahasiswaAkademik'

const store = useMahasiswaAkademikStore()
onMounted(async () => {
  await store.loadTeman()
  if (!store.profil)
    store.loadProfil()
})

const cari = ref('')
const status = ref<string | null>(null)
const list = computed(() => store.teman ?? [])
const statusList = computed(() => {
  const map = new Map<string, number>()
  for (const t of list.value)
    map.set(t.status, (map.get(t.status) ?? 0) + 1)
  return [...map.entries()].sort((a, b) => b[1] - a[1])
})
const hasil = computed(() => {
  const q = cari.value.toLowerCase().trim()
  return list.value.filter(t => (!q || `${t.nim} ${t.nama}`.toLowerCase().includes(q)) && (!status.value || t.status === status.value))
})
const judul = computed(() => (store.profil ? `${store.profil.akademik.prodi} · Angkatan ${store.profil.akademik.angkatan}` : ''))
</script>

<template>
  <div class="mx-auto max-w-7xl space-y-5 p-4 sm:p-6">
    <PageHeader title="Teman Angkatan" :description="judul || 'Mahasiswa satu angkatan di program studi Anda.'" />

    <PageState :loading="store.loading" :error="store.error" :ready="!!store.teman" error-title="Gagal memuat daftar mahasiswa" @retry="store.loadTeman()">
      <div class="flex flex-wrap items-center gap-2">
        <div class="relative w-full sm:w-72">
          <Search class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            v-model="cari"
            type="search"
            placeholder="Cari nama atau NIM…"
            class="h-9 w-full rounded-lg border border-input bg-card pr-3 pl-8 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          >
        </div>
        <div class="flex flex-wrap gap-2" role="group" aria-label="Filter status">
          <button
            type="button"
            :class="cn('inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-sm font-medium transition-colors', status === null ? 'border-primary bg-primary text-primary-foreground' : 'bg-card text-muted-foreground hover:text-foreground')"
            :aria-pressed="status === null"
            @click="status = null"
          >
            Semua <span class="text-xs opacity-70">{{ list.length }}</span>
          </button>
          <button
            v-for="[s, n] in statusList"
            :key="s"
            type="button"
            :class="cn('inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-sm font-medium transition-colors', status === s ? 'border-primary bg-primary text-primary-foreground' : 'bg-card text-muted-foreground hover:text-foreground')"
            :aria-pressed="status === s"
            @click="status = status === s ? null : s"
          >
            {{ s }} <span class="text-xs opacity-70">{{ n }}</span>
          </button>
        </div>
      </div>

      <p class="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
        <ShieldCheck class="size-3.5" /> Demi privasi, hanya nama, NIM, kelas, dan status yang ditampilkan.
      </p>

      <div v-if="!hasil.length" class="mt-4 flex flex-col items-center rounded-xl border border-dashed px-6 py-14 text-center">
        <SearchX class="size-6 text-muted-foreground" />
        <p class="mt-3 font-medium">
          Tidak ada mahasiswa yang cocok
        </p>
      </div>
      <ul v-else class="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        <li
          v-for="t in hasil"
          :key="t.id"
          class="flex items-center gap-3 rounded-xl bg-card p-4 ring-1"
          :class="t.saya ? 'ring-primary/50' : 'ring-foreground/10'"
        >
          <Avatar class="size-11">
            <AvatarFallback class="text-sm font-semibold" :class="t.saya ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'">
              {{ inisial(t.nama) }}
            </AvatarFallback>
          </Avatar>
          <div class="min-w-0 flex-1">
            <p class="flex items-center gap-1.5 truncate font-medium">
              <span class="truncate">{{ t.nama }}</span>
              <Badge v-if="t.saya" class="h-4 shrink-0 px-1.5 text-[10px]">
                Anda
              </Badge>
            </p>
            <p class="text-xs text-muted-foreground tabular-nums">
              {{ t.nim }} · {{ t.kelasProgram }}
            </p>
            <div class="mt-1.5">
              <StatusMahasiswaBadge :kode="t.statusKode" :label="t.status" />
            </div>
          </div>
        </li>
      </ul>
      <p v-if="list.length" class="mt-4 text-sm text-muted-foreground">
        {{ hasil.length }} dari {{ list.length }} mahasiswa
      </p>
    </PageState>
  </div>
</template>
