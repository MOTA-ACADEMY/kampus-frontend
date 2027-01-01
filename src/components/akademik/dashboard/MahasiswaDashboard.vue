<script setup lang="ts">
import type { MahasiswaDashboard } from '@/types/akademik'
import { CalendarDays, CircleCheck, Clock3, Hourglass, MapPin, TriangleAlert } from '@lucide/vue'
import { computed } from 'vue'
import AgendaList from '@/components/akademik/AgendaList.vue'
import ColumnChart from '@/components/akademik/charts/ColumnChart.vue'
import MeterBar from '@/components/akademik/charts/MeterBar.vue'
import PageHeader from '@/components/akademik/PageHeader.vue'
import StatusMahasiswaBadge from '@/components/akademik/StatusMahasiswaBadge.vue'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { formatAngka, inisial, namaHari } from '@/lib/format'

const props = defineProps<{ data: MahasiswaDashboard }>()

const m = computed(() => props.data.mahasiswa)
const ipsItems = computed(() => props.data.riwayat.map(r => ({
  key: r.periodeKode,
  label: `Smt ${r.semesterKe}`,
  value: r.ips,
  detail: `${r.periodeNama} · ${r.status === 'Aktif' ? `${r.sks} SKS` : r.status}`,
})))
const lastKey = computed(() => [...props.data.riwayat].reverse().find(r => r.ips !== null)?.periodeKode)
const hariIni = namaHari[new Date().getDay()]

const krsTone = computed(() => {
  switch (props.data.krs.status) {
    case 'Disetujui': return { icon: CircleCheck, cls: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400' }
    case 'Menunggu persetujuan': return { icon: Hourglass, cls: 'bg-amber-500/10 text-amber-700 dark:text-amber-400' }
    default: return { icon: TriangleAlert, cls: 'bg-destructive/10 text-destructive' }
  }
})
</script>

<template>
  <div class="space-y-6">
    <PageHeader :title="`Halo, ${m.nama.split(' ')[0]}`" :description="`${data.periode?.nama ?? ''} · Semester ${data.semesterKe}`" />

    <!-- Profil ringkas -->
    <Card>
      <CardContent class="flex flex-col gap-5 sm:flex-row sm:items-center">
        <div class="flex min-w-0 flex-1 items-center gap-4">
          <Avatar class="size-14 text-lg">
            <AvatarFallback class="bg-primary/10 font-semibold text-primary">
              {{ inisial(m.nama) }}
            </AvatarFallback>
          </Avatar>
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2">
              <p class="truncate text-lg font-semibold">
                {{ m.nama }}
              </p>
              <StatusMahasiswaBadge :kode="m.statusKode" :label="m.status" />
            </div>
            <p class="text-sm text-muted-foreground">
              {{ m.nim }} · {{ m.prodi }} ({{ m.jenjang }}) · Angkatan {{ m.angkatan }}
            </p>
          </div>
        </div>
        <dl class="grid grid-cols-2 gap-x-8 gap-y-1 text-sm sm:text-right">
          <dt class="text-muted-foreground">
            Dosen wali
          </dt>
          <dd class="truncate font-medium">
            {{ m.dosenWali }}
          </dd>
          <dt class="text-muted-foreground">
            Kelas
          </dt>
          <dd class="font-medium">
            {{ m.kelasProgram }}
          </dd>
        </dl>
      </CardContent>
    </Card>

    <!-- Ringkasan akademik -->
    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <div class="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
        <p class="text-sm text-muted-foreground">
          IPK
        </p>
        <p class="mt-2 text-3xl font-semibold tracking-tight">
          {{ formatAngka(data.ipk, 2) }}
        </p>
        <p class="mt-2 text-xs text-muted-foreground">
          dari {{ data.riwayat.filter(r => r.ips !== null).length }} semester
        </p>
      </div>
      <div class="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
        <p class="text-sm text-muted-foreground">
          SKS ditempuh
        </p>
        <p class="mt-2 text-3xl font-semibold tracking-tight">
          {{ data.sksLulus }} <span class="text-base font-normal text-muted-foreground">/ {{ data.sksTarget }}</span>
        </p>
        <MeterBar class="mt-3" :value="data.sksLulus" :max="data.sksTarget" label="SKS ditempuh terhadap syarat lulus" />
      </div>
      <div class="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
        <p class="text-sm text-muted-foreground">
          Semester
        </p>
        <p class="mt-2 text-3xl font-semibold tracking-tight">
          {{ data.semesterKe }}
        </p>
        <p class="mt-2 text-xs text-muted-foreground">
          {{ data.periode?.nama }}
        </p>
      </div>
      <div class="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
        <p class="text-sm text-muted-foreground">
          KRS semester ini
        </p>
        <p class="mt-2 text-3xl font-semibold tracking-tight">
          {{ data.krs.sks }} <span class="text-base font-normal text-muted-foreground">SKS</span>
        </p>
        <div class="mt-2 flex flex-wrap items-center gap-2">
          <span v-if="!m.bolehKrs" class="text-xs text-muted-foreground">Tidak tersedia selama status {{ m.status }}</span>
          <span v-else class="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium" :class="krsTone.cls">
            <component :is="krsTone.icon" class="size-3.5" />
            {{ data.krs.status }}
          </span>
          <RouterLink v-if="m.bolehKrs && data.krs.status !== 'Disetujui'" :to="{ name: 'akademik-krs' }" class="text-xs font-medium text-primary hover:underline">
            {{ data.krs.status === 'Menunggu persetujuan' ? 'Lihat KRS' : 'Isi KRS' }} →
          </RouterLink>
        </div>
      </div>
    </div>

    <div class="grid gap-4 lg:grid-cols-5">
      <Card class="lg:col-span-3">
        <CardHeader>
          <CardTitle>Indeks prestasi per semester</CardTitle>
          <CardDescription>IPS setiap semester (skala 0–4). Batas SKS semester ini: {{ data.krs.maksSks }} SKS.</CardDescription>
        </CardHeader>
        <CardContent>
          <ColumnChart
            v-if="ipsItems.length"
            unit=""
            :items="ipsItems"
            :max="4"
            :highlight="lastKey"
            :format="v => formatAngka(v, 2)"
          />
          <p v-else class="py-10 text-center text-sm text-muted-foreground">
            Belum ada nilai semester. IPS akan tampil setelah KHS semester pertama terbit.
          </p>
        </CardContent>
      </Card>

      <Card class="lg:col-span-2">
        <CardHeader>
          <CardTitle>Jadwal hari ini</CardTitle>
          <CardDescription>{{ hariIni }}</CardDescription>
        </CardHeader>
        <CardContent>
          <ul v-if="data.jadwalHariIni.length" class="space-y-3">
            <li v-for="j in data.jadwalHariIni" :key="j.kodeMk" class="rounded-lg border p-3">
              <p class="text-sm font-medium">
                {{ j.namaMk }}
              </p>
              <p class="text-xs text-muted-foreground">
                {{ j.kodeMk }} · Kelas {{ j.kelas }} · {{ j.sks }} SKS
              </p>
              <div class="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                <span class="inline-flex items-center gap-1"><Clock3 class="size-3.5" /> {{ j.mulai }}–{{ j.selesai }}</span>
                <span class="inline-flex items-center gap-1"><MapPin class="size-3.5" /> {{ j.ruang }}</span>
              </div>
              <p class="mt-1 truncate text-xs text-muted-foreground">
                {{ j.dosen }}
              </p>
            </li>
          </ul>
          <div v-else class="flex flex-col items-center py-6 text-center">
            <CalendarDays class="mb-2 size-5 text-muted-foreground" />
            <p class="text-sm font-medium">
              Tidak ada kuliah hari ini
            </p>
            <p v-if="data.jadwalBerikutnya" class="mt-1 text-xs text-muted-foreground">
              Kuliah berikutnya hari {{ namaHari[data.jadwalBerikutnya.hari] }}:
              {{ data.jadwalBerikutnya.items[0]?.namaMk }} pukul {{ data.jadwalBerikutnya.items[0]?.mulai }}
            </p>
            <p v-else-if="m.bolehKrs && data.krs.status !== 'Disetujui'" class="mt-1 text-xs text-muted-foreground">
              Jadwal muncul setelah KRS disetujui dosen wali.
            </p>
          </div>
          <Button variant="outline" size="sm" class="mt-4 w-full" as-child>
            <RouterLink :to="{ name: 'akademik-jadwal' }">
              Lihat jadwal mingguan
            </RouterLink>
          </Button>
        </CardContent>
      </Card>
    </div>

    <Card>
      <CardHeader>
        <CardTitle>Agenda akademik</CardTitle>
        <CardDescription>Jangan sampai terlewat</CardDescription>
      </CardHeader>
      <CardContent>
        <AgendaList :items="data.agenda" />
      </CardContent>
    </Card>
  </div>
</template>
