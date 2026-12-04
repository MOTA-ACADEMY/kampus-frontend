<script setup lang="ts">
import type { DosenDashboard } from '@/types/akademik'
import { ClipboardCheck, Construction, Users } from '@lucide/vue'
import AgendaList from '@/components/akademik/AgendaList.vue'
import StatTile from '@/components/akademik/charts/StatTile.vue'
import PageHeader from '@/components/akademik/PageHeader.vue'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

defineProps<{ data: DosenDashboard }>()
</script>

<template>
  <div class="space-y-6">
    <PageHeader :title="data.dosen.nama" :description="`NIDN ${data.dosen.nidn} · ${data.dosen.jabatanFungsional} · Prodi ${data.dosen.prodi}`" />

    <div class="grid gap-3 sm:grid-cols-3">
      <StatTile label="Mahasiswa wali" :value="data.mahasiswaWali.total" :icon="Users" :hint="`${data.mahasiswaWali.aktif} berstatus aktif`" />
      <StatTile label="KRS menunggu persetujuan" :value="data.mahasiswaWali.krsMenunggu" :icon="ClipboardCheck" :hint="data.periode?.nama" />
      <div class="flex items-start gap-3 rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
        <Construction class="mt-0.5 size-4 shrink-0" />
        <p>Persetujuan KRS, input nilai, dan bimbingan KP akan tersedia di menu <span class="font-medium text-foreground">Dosen</span> pada tahap berikutnya.</p>
      </div>
    </div>

    <Card>
      <CardHeader>
        <CardTitle>Agenda akademik</CardTitle>
        <CardDescription>Kegiatan terdekat di periode aktif</CardDescription>
      </CardHeader>
      <CardContent>
        <AgendaList :items="data.agenda" />
      </CardContent>
    </Card>
  </div>
</template>
