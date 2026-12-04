<script setup lang="ts">
import type { AdminDashboard } from '@/types/akademik'
import { BookOpenText, Database, GraduationCap, Presentation, UserPlus, Users } from '@lucide/vue'
import { computed } from 'vue'
import AgendaList from '@/components/akademik/AgendaList.vue'
import ColumnChart from '@/components/akademik/charts/ColumnChart.vue'
import RankedBars from '@/components/akademik/charts/RankedBars.vue'
import SegmentedBar from '@/components/akademik/charts/SegmentedBar.vue'
import StatTile from '@/components/akademik/charts/StatTile.vue'
import PageHeader from '@/components/akademik/PageHeader.vue'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { formatRentang } from '@/lib/format'

const props = defineProps<{ data: AdminDashboard }>()

/** Warna mengikuti status (kode), bukan peringkat, supaya konsisten di semua halaman. */
const statusColor: Record<string, string> = {
  A: 'var(--viz-1)',
  C: 'var(--viz-2)',
  N: 'var(--viz-3)',
  M: 'var(--viz-4)',
  L: 'var(--viz-5)',
  D: 'var(--viz-6)',
  K: 'var(--viz-7)',
}

const krsTotal = computed(() => props.data.krs.disetujui + props.data.krs.menunggu + props.data.krs.belum)
const krsPct = computed(() => (krsTotal.value ? Math.round((props.data.krs.disetujui / krsTotal.value) * 100) : 0))
const angkatanBaru = computed(() => (props.data.periode ? props.data.periode.kode.slice(0, 4) : ''))
</script>

<template>
  <div class="space-y-6">
    <PageHeader title="Dashboard Akademik">
      <template #description>
        <template v-if="data.periode">
          {{ data.periode.nama }} · {{ formatRentang(data.periode.mulai, data.periode.selesai) }}
        </template>
        <template v-else>
          Belum ada periode akademik yang aktif.
        </template>
      </template>
      <template #actions>
        <Button variant="outline" as-child>
          <RouterLink :to="{ name: 'akademik-master' }">
            <Database /> Kelola master data
          </RouterLink>
        </Button>
      </template>
    </PageHeader>

    <!-- KPI -->
    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <StatTile label="Mahasiswa aktif" :value="data.stats.mahasiswaAktif" :icon="Users" :hint="`dari ${data.stats.mahasiswaTotal.toLocaleString('id-ID')} mahasiswa terdaftar`" />
      <StatTile :label="`Mahasiswa baru ${angkatanBaru}`" :value="data.stats.mahasiswaBaru" :icon="UserPlus" hint="angkatan periode berjalan" />
      <StatTile label="Dosen aktif" :value="data.stats.dosenAktif" :icon="Presentation" :hint="`dari ${data.stats.dosenTotal} dosen`" />
      <StatTile label="Program studi" :value="data.stats.prodiAktif" :icon="GraduationCap" :hint="`di ${data.stats.fakultas} fakultas · ${data.stats.mataKuliah} mata kuliah berlaku`" />
    </div>

    <div class="grid gap-4 lg:grid-cols-5">
      <Card class="lg:col-span-3">
        <CardHeader>
          <CardTitle>Mahasiswa aktif per program studi</CardTitle>
          <CardDescription>Termasuk mahasiswa program Kampus Merdeka.</CardDescription>
        </CardHeader>
        <CardContent>
          <RankedBars
            unit="mahasiswa aktif"
            :items="data.perProdi.map(p => ({ key: p.prodiId, label: p.nama, sublabel: p.jenjang, value: p.jumlah }))"
          />
        </CardContent>
      </Card>

      <Card class="lg:col-span-2">
        <CardHeader>
          <CardTitle>Progres KRS</CardTitle>
          <CardDescription>{{ data.periode?.nama ?? '—' }} · dari {{ krsTotal }} mahasiswa yang wajib KRS</CardDescription>
        </CardHeader>
        <CardContent class="space-y-5">
          <div>
            <p class="text-4xl font-semibold tracking-tight">
              {{ krsPct }}%
            </p>
            <p class="text-sm text-muted-foreground">
              KRS sudah disetujui dosen wali
            </p>
          </div>
          <SegmentedBar
            unit="mahasiswa"
            :items="[
              { key: 'ok', label: 'Disetujui', value: data.krs.disetujui, color: 'var(--viz-1)' },
              { key: 'wait', label: 'Menunggu persetujuan', value: data.krs.menunggu, color: 'var(--viz-2)' },
              { key: 'none', label: 'Belum mengisi KRS', value: data.krs.belum, color: 'var(--viz-3)' },
            ]"
          />
        </CardContent>
      </Card>
    </div>

    <div class="grid gap-4 lg:grid-cols-3">
      <Card>
        <CardHeader>
          <CardTitle>Status mahasiswa</CardTitle>
          <CardDescription>Seluruh {{ data.stats.mahasiswaTotal }} mahasiswa terdaftar</CardDescription>
        </CardHeader>
        <CardContent>
          <SegmentedBar
            unit="mahasiswa"
            :items="data.perStatus.map(s => ({ key: s.statusId, label: s.nama, value: s.jumlah, color: statusColor[s.kode] ?? 'var(--viz-7)' }))"
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Mahasiswa per angkatan</CardTitle>
          <CardDescription>Jumlah mahasiswa terdaftar berdasarkan tahun masuk</CardDescription>
        </CardHeader>
        <CardContent>
          <ColumnChart
            unit="mahasiswa"
            :highlight="angkatanBaru"
            :items="data.perAngkatan.map(a => ({ key: String(a.angkatan), label: String(a.angkatan), value: a.jumlah, detail: `Angkatan ${a.angkatan}` }))"
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Agenda akademik</CardTitle>
          <CardDescription>Kegiatan terdekat di periode aktif</CardDescription>
        </CardHeader>
        <CardContent>
          <AgendaList :items="data.agenda" />
          <Button variant="link" size="sm" as-child class="mt-2 px-0">
            <RouterLink :to="{ name: 'akademik-master-entity', params: { entity: 'kalender-akademik' } }">
              <BookOpenText /> Kelola kalender akademik
            </RouterLink>
          </Button>
        </CardContent>
      </Card>
    </div>
  </div>
</template>
