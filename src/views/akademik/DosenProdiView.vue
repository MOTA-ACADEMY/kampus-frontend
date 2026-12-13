<script setup lang="ts">
import { BookOpen, Mail, Search, SearchX } from '@lucide/vue'
import { computed, onMounted, ref } from 'vue'
import PageHeader from '@/components/akademik/PageHeader.vue'
import PageState from '@/components/akademik/PageState.vue'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { inisial } from '@/lib/format'
import { useMahasiswaAkademikStore } from '@/stores/mahasiswaAkademik'

const store = useMahasiswaAkademikStore()
onMounted(async () => {
  await store.loadDosen()
  if (!store.profil)
    store.loadProfil()
})

const cari = ref('')
const hasil = computed(() => {
  const q = cari.value.toLowerCase().trim()
  return (store.dosen ?? []).filter(d => !q || `${d.nama} ${d.nidn} ${d.mengajar.map(m => `${m.kode} ${m.nama}`).join(' ')}`.toLowerCase().includes(q))
})
</script>

<template>
  <div class="mx-auto max-w-7xl space-y-5 p-4 sm:p-6">
    <PageHeader
      title="Dosen Prodi"
      :description="store.profil ? `Dosen dengan homebase ${store.profil.akademik.prodi}, beserta kelas yang diampu semester ini.` : 'Dosen di program studi Anda.'"
    />

    <PageState :loading="store.loading" :error="store.error" :ready="!!store.dosen" error-title="Gagal memuat daftar dosen" @retry="store.loadDosen()">
      <div class="relative w-full sm:w-80">
        <Search class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <input
          v-model="cari"
          type="search"
          placeholder="Cari nama dosen atau mata kuliah…"
          class="h-9 w-full rounded-lg border border-input bg-card pr-3 pl-8 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        >
      </div>

      <div v-if="!hasil.length" class="mt-4 flex flex-col items-center rounded-xl border border-dashed px-6 py-14 text-center">
        <SearchX class="size-6 text-muted-foreground" />
        <p class="mt-3 font-medium">
          Tidak ada dosen yang cocok
        </p>
      </div>
      <ul v-else class="mt-4 grid gap-4 lg:grid-cols-2">
        <li v-for="d in hasil" :key="d.id" class="flex gap-4 rounded-xl bg-card p-5 ring-1 ring-foreground/10">
          <Avatar class="size-12">
            <AvatarFallback class="bg-primary/10 font-semibold text-primary">
              {{ inisial(d.nama) }}
            </AvatarFallback>
          </Avatar>
          <div class="min-w-0 flex-1">
            <p class="font-semibold">
              {{ d.nama }}
            </p>
            <p class="text-sm text-muted-foreground">
              NIDN {{ d.nidn }} · {{ d.jabatanFungsional }} · {{ d.pendidikan }}
            </p>
            <div v-if="d.peran.length || d.status !== 'Aktif'" class="mt-2 flex flex-wrap gap-1.5">
              <Badge v-for="p in d.peran" :key="p" :variant="p === 'Dosen wali Anda' ? 'default' : 'secondary'">
                {{ p }}
              </Badge>
              <Badge v-if="d.status !== 'Aktif'" variant="outline">
                {{ d.status }}
              </Badge>
            </div>
            <a v-if="d.email" :href="`mailto:${d.email}`" class="mt-2 inline-flex items-center gap-1.5 text-sm text-primary hover:underline">
              <Mail class="size-3.5" /> {{ d.email }}
            </a>
            <div class="mt-3 border-t pt-3">
              <p class="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <BookOpen class="size-3.5" /> Mengajar semester ini
              </p>
              <div v-if="d.mengajar.length" class="flex flex-wrap gap-1.5">
                <span v-for="m in d.mengajar" :key="`${m.kode}${m.kelas}`" class="rounded-md bg-muted px-2 py-0.5 text-xs" :title="m.nama">
                  {{ m.kode }} {{ m.nama }} ({{ m.kelas }})
                </span>
              </div>
              <p v-else class="text-xs text-muted-foreground">
                Tidak mengajar kelas di semester ini.
              </p>
            </div>
          </div>
        </li>
      </ul>
    </PageState>
  </div>
</template>
