<script setup lang="ts">
import { ChevronDown, LogOut, UserRound } from '@lucide/vue'
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { toast } from 'vue-sonner'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useAkademikDashboardStore } from '@/stores/akademikDashboard'
import { useAppsStore } from '@/stores/apps'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const appsStore = useAppsStore()
const akademikDashboard = useAkademikDashboardStore()
const router = useRouter()

const roleLabels: Record<string, string> = {
  admin: 'Administrator',
  mahasiswa: 'Mahasiswa',
  dosen: 'Dosen',
  camaba: 'Calon Mahasiswa',
}

const initials = computed(() =>
  (auth.user?.name ?? '?')
    .replace(/^(Dr|Prof|Ir)\.?\s+/i, '')
    .split(/[\s,]+/)
    .filter(w => /^[A-Z]/.test(w))
    .slice(0, 2)
    .map(w => w[0])
    .join(''),
)
const roleText = computed(() => auth.user?.roles.map(r => roleLabels[r] ?? r).join(', '))

async function handleLogout() {
  await auth.logout()
  appsStore.reset()
  akademikDashboard.reset()
  toast.success('Anda telah keluar.')
  router.replace({ name: 'login' })
}
</script>

<template>
  <DropdownMenu v-if="auth.user">
    <DropdownMenuTrigger
      class="flex items-center gap-2.5 rounded-full py-1 pr-2 pl-1 text-left outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 data-[state=open]:bg-muted"
    >
      <Avatar class="size-8">
        <AvatarImage v-if="auth.user.avatarUrl" :src="auth.user.avatarUrl" />
        <AvatarFallback class="bg-primary/10 text-xs font-semibold text-primary">
          {{ initials }}
        </AvatarFallback>
      </Avatar>
      <span class="hidden leading-tight sm:block">
        <span class="block max-w-44 truncate text-sm font-medium">{{ auth.user.name }}</span>
        <span class="block text-xs text-muted-foreground">{{ roleText }}</span>
      </span>
      <ChevronDown class="size-4 text-muted-foreground" />
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end" class="w-64">
      <DropdownMenuLabel class="font-normal">
        <p class="truncate text-sm font-medium text-foreground">
          {{ auth.user.name }}
        </p>
        <p class="truncate text-xs text-muted-foreground">
          {{ auth.user.identityLabel }}
        </p>
        <p class="truncate text-xs text-muted-foreground">
          {{ auth.user.email }}
        </p>
      </DropdownMenuLabel>
      <DropdownMenuSeparator />
      <DropdownMenuItem @select="toast.info('Halaman profil segera hadir.')">
        <UserRound />
        Profil saya
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem variant="destructive" @select="handleLogout">
        <LogOut />
        Keluar
      </DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
</template>
