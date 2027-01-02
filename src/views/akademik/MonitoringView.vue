<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MonitoringKrsPanel from '@/components/akademik/monitoring/MonitoringKrsPanel.vue'
import MonitoringNilaiPanel from '@/components/akademik/monitoring/MonitoringNilaiPanel.vue'
import PageHeader from '@/components/akademik/PageHeader.vue'
import PageState from '@/components/akademik/PageState.vue'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useMonitoringStore } from '@/stores/monitoring'

const store = useMonitoringStore()
onMounted(() => store.load())

// Tab disimpan di URL supaya bisa dibagikan dan tetap setelah refresh
const route = useRoute()
const router = useRouter()
const tab = computed({
  get: () => (route.query.tab === 'nilai' ? 'nilai' : 'krs'),
  set: v => router.replace({ query: { ...route.query, tab: v } }),
})
</script>

<template>
  <div class="mx-auto max-w-7xl space-y-5 p-4 sm:p-6">
    <PageHeader title="Monitoring KRS & Nilai" :description="`Pantau pengisian KRS mahasiswa dan nilai yang belum masuk${store.krs ? `, periode ${store.krs.periode}` : ''}.`" />
    <PageState :loading="store.loading" :error="store.error" :ready="!!store.krs && !!store.nilai" error-title="Gagal memuat monitoring" @retry="store.load()">
      <Tabs v-if="store.krs && store.nilai" v-model="tab" class="gap-4">
        <TabsList>
          <TabsTrigger value="krs">
            KRS mahasiswa
          </TabsTrigger>
          <TabsTrigger value="nilai">
            Nilai kelas
          </TabsTrigger>
        </TabsList>
        <TabsContent value="krs">
          <MonitoringKrsPanel :data="store.krs" />
        </TabsContent>
        <TabsContent value="nilai">
          <MonitoringNilaiPanel :data="store.nilai" />
        </TabsContent>
      </Tabs>
    </PageState>
  </div>
</template>
