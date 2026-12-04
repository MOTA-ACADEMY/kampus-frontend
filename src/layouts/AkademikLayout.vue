<script setup lang="ts">
import { CalendarCheck, ShieldCheck } from '@lucide/vue'
import { computed, watchEffect } from 'vue'
import { useRoute } from 'vue-router'
import AkademikSidebar from '@/components/akademik/AkademikSidebar.vue'
import UserMenu from '@/components/portal/UserMenu.vue'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'
import { Separator } from '@/components/ui/separator'
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar'
import { getMasterEntity } from '@/config/akademik/master-entities'
import { findNavItem } from '@/config/akademik/navigation'
import { adminLevelLabel } from '@/lib/admin-scope'
import { useAuthStore } from '@/stores/auth'
import { useMasterDataStore } from '@/stores/masterData'

const route = useRoute()
const auth = useAuthStore()

interface Crumb { label: string, to?: string | { name: string } }

const crumbs = computed<Crumb[]>(() => {
  const list: Crumb[] = [{ label: 'Akademik', to: { name: 'akademik-dashboard' } }]
  switch (route.name) {
    case 'akademik-dashboard':
      list.push({ label: 'Dashboard' })
      break
    case 'akademik-master':
      list.push({ label: 'Master Data' })
      break
    case 'akademik-master-entity':
      list.push({ label: 'Master Data', to: { name: 'akademik-master' } })
      list.push({ label: getMasterEntity(String(route.params.entity))?.label ?? 'Tidak dikenal' })
      break
    case 'akademik-segera':
      list.push({ label: findNavItem(String(route.params.feature))?.label ?? 'Segera hadir' })
      break
    default:
      if (route.meta.navKey)
        list.push({ label: findNavItem(route.meta.navKey)?.label ?? String(route.meta.title ?? '') })
  }
  return list
})

// Periode aktif ditampilkan di top bar sebagai konteks semua halaman
const masterData = useMasterDataStore()
watchEffect(() => {
  if (!masterData.cache.periode)
    masterData.ensure('periode')
})
const periodeAktif = computed(() =>
  (masterData.cache.periode?.find(r => r.aktif)?.nama as string | undefined) ?? null,
)
</script>

<template>
  <SidebarProvider>
    <AkademikSidebar />
    <SidebarInset class="min-w-0">
      <header class="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-2 border-b bg-background/85 px-3 backdrop-blur-md sm:px-4">
        <SidebarTrigger class="-ml-1" />
        <Separator orientation="vertical" class="mr-1 data-[orientation=vertical]:h-4" />
        <Breadcrumb class="min-w-0 flex-1">
          <BreadcrumbList class="flex-nowrap">
            <template v-for="(c, i) in crumbs" :key="c.label">
              <BreadcrumbSeparator v-if="i > 0" class="hidden md:block" />
              <BreadcrumbItem :class="i < crumbs.length - 1 ? 'hidden md:inline-flex' : 'min-w-0'">
                <BreadcrumbLink v-if="c.to && i < crumbs.length - 1" as-child>
                  <RouterLink :to="c.to">
                    {{ c.label }}
                  </RouterLink>
                </BreadcrumbLink>
                <BreadcrumbPage v-else class="truncate">
                  {{ c.label }}
                </BreadcrumbPage>
              </BreadcrumbItem>
            </template>
          </BreadcrumbList>
        </Breadcrumb>
        <div
          v-if="periodeAktif"
          class="hidden items-center gap-1.5 rounded-full border bg-card px-2.5 py-1 text-xs text-muted-foreground lg:flex"
          title="Periode akademik aktif"
        >
          <CalendarCheck class="size-3.5 text-primary" />
          <span>Periode aktif: <span class="font-medium text-foreground">{{ periodeAktif }}</span></span>
        </div>
        <div
          v-if="auth.user?.adminScope"
          class="hidden items-center gap-1.5 rounded-full border border-primary/20 bg-primary/5 px-2.5 py-1 text-xs text-muted-foreground xl:flex"
          title="Wilayah kerja admin"
        >
          <ShieldCheck class="size-3.5 text-primary" />
          <span>{{ adminLevelLabel[auth.user.adminScope.level] }}<template v-if="auth.user.adminScope.level !== 'universitas'">: <span class="font-medium text-foreground">{{ auth.user.adminScope.unitLabel }}</span></template></span>
        </div>
        <UserMenu />
      </header>
      <main class="flex-1 bg-background">
        <RouterView />
      </main>
    </SidebarInset>
  </SidebarProvider>
</template>
