<script setup lang="ts">
import type { AkademikNavItem } from '@/config/akademik/navigation'
import { ArrowLeft } from '@lucide/vue'
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import AppLogo from '@/components/portal/AppLogo.vue'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from '@/components/ui/sidebar'
import { akademikIcon } from '@/config/akademik/icons'
import { akademikNav } from '@/config/akademik/navigation'
import { siteConfig } from '@/config/site'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const route = useRoute()
const { isMobile, setOpenMobile } = useSidebar()

const sections = computed(() =>
  akademikNav.filter(s => s.roles.some(r => auth.user?.roles.includes(r))),
)

function target(item: AkademikNavItem) {
  return item.to ?? { name: 'akademik-segera', params: { feature: item.key } }
}

function isActive(item: AkademikNavItem) {
  if (!item.to)
    return route.name === 'akademik-segera' && route.params.feature === item.key
  if (item.key === 'master')
    return String(route.name).startsWith('akademik-master')
  return typeof item.to === 'object' && 'name' in item.to && route.name === item.to.name
}

function onNavigate() {
  if (isMobile.value)
    setOpenMobile(false)
}
</script>

<template>
  <Sidebar collapsible="icon">
    <SidebarHeader>
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton size="lg" as-child tooltip="Akademik">
            <RouterLink :to="{ name: 'akademik-dashboard' }" @click="onNavigate">
              <AppLogo :logo="{ icon: 'graduation-cap', color: 'blue' }" size="sm" />
              <div class="grid flex-1 text-left leading-tight">
                <span class="truncate text-sm font-semibold">Akademik</span>
                <span class="truncate text-xs text-muted-foreground">{{ siteConfig.institution }}</span>
              </div>
            </RouterLink>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
    </SidebarHeader>

    <SidebarContent>
      <SidebarGroup v-for="section in sections" :key="section.label">
        <SidebarGroupLabel>{{ section.label }}</SidebarGroupLabel>
        <SidebarGroupContent>
          <SidebarMenu>
            <SidebarMenuItem v-for="item in section.items" :key="item.key">
              <SidebarMenuButton as-child :is-active="isActive(item)" :tooltip="item.label">
                <RouterLink :to="target(item)" @click="onNavigate">
                  <component :is="akademikIcon(item.icon)" />
                  <span :class="!item.to && 'text-sidebar-foreground/70'">{{ item.label }}</span>
                </RouterLink>
              </SidebarMenuButton>
              <SidebarMenuBadge v-if="!item.to" class="rounded-full border border-dashed px-1.5 text-[10px] font-normal text-muted-foreground">
                Segera
              </SidebarMenuBadge>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>
    </SidebarContent>

    <SidebarFooter>
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton as-child tooltip="Kembali ke portal">
            <RouterLink :to="{ name: 'portal' }">
              <ArrowLeft />
              <span>Kembali ke portal</span>
            </RouterLink>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
    </SidebarFooter>
    <SidebarRail />
  </Sidebar>
</template>
