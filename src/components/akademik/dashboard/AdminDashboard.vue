<script setup lang="ts">
import type { AdminDashboard } from '@/types/akademik'
import { BookOpenText, Building2, Database, GraduationCap, Landmark, MonitorCheck, Presentation, School, UserPlus, Users } from '@lucide/vue'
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
/** Satu prodi saja -> bandingkan per kelas program (bar tunggal tidak bermakna) */
const perProdiMode = computed(() => props.data.perProdi.length > 1)
const wilayahIcon = computed(() => ({ universitas: Landmark, fakultas: Building2, prodi: School })[props.data.wilayah.level])
</script>

<template>
  <div class="space-y-6">
    <PageHeader title="Dashboard Akademik">
      <template #eyebrow>
        <span class="mb-2 inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
          <component :is="wilayahIcon" class="size-3.5" />
          {{ data.wilayah.label }}
        </span>
      </template>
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
      <StatTile v-if="perProdiMode" label="Program studi" :value="data.stats.prodiAktif" :icon="GraduationCap" :hint="`di ${data.stats.fakultas} fakultas · ${data.stats.mataKuliah} mata kuliah berlaku`" />
      <StatTile v-else label="Mata kuliah berlaku" :value="data.stats.mataKuliah" :icon="GraduationCap" hint="di kurikulum aktif" />
    </div>

    <div class="grid gap-4 lg:grid-cols-5">
      <Card class="lg:col-span-3">
        <CardHeader>
          <CardTitle>{{ perProdiMode ? 'Mahasiswa aktif per program studi' : 'Mahasiswa aktif per kelas program' }}</CardTitle>
          <CardDescription>Termasuk mahasiswa program Kampus Merdeka.</CardDescription>
        </CardHeader>
        <CardContent>
          <RankedBars
            v-if="perProdiMode"
            unit="mahasiswa aktif"
            :items="data.perProdi.map(p => ({ key: p.prodiId, label: p.nama, sublabel: p.jenjang, value: p.jumlah }))"
          />
          <RankedBars
            v-else
            unit="mahasiswa aktif"
            :items="data.perKelas.map(k => ({ key: k.kelasId, label: k.nama, value: k.jumlah }))"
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
              { key: 'none', label: 'Belum mengajukan KRS', value: data.krs.belum, color: 'var(--viz-3)' },
            ]"
          />
          <Button variant="link" size="sm" as-child class="px-0">
            <RouterLink :to="{ name: 'akademik-monitoring' }">
              <MonitorCheck /> Buka monitoring KRS & nilai
            </RouterLink>
          </Button>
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
              <BookOpenText /> {{ data.wilayah.level === 'universitas' ? 'Kelola' : 'Lihat' }} kalender akademik
            </RouterLink>
          </Button>
        </CardContent>
      </Card>
    </div>
  </div>
</template>
