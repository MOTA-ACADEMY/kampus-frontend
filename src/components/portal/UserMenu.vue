<script setup lang="ts">
import { ChevronDown, LogOut, RotateCcw, UserRound } from '@lucide/vue'
import { computed, ref } from 'vue'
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
import { USE_MOCK } from '@/config/site'
import { adminLevelLabel } from '@/lib/admin-scope'
import { useAkademikDashboardStore } from '@/stores/akademikDashboard'
import { useAppsStore } from '@/stores/apps'
import { useAuthStore } from '@/stores/auth'
import { useKhsStore } from '@/stores/khs'
import { useKpAdminStore, useKpBimbinganStore, useKpStore } from '@/stores/kp'
import { useLayananAdminStore, useLayananStore, useMahasiswaWaliStore } from '@/stores/layanan'
import { useMonitoringStore } from '@/stores/monitoring'
import { useNilaiStore } from '@/stores/nilai'
import { useTaAdminStore, useTaBimbinganStore, useTaStore } from '@/stores/ta'
import { useYudisiumAdminStore, useYudisiumStore } from '@/stores/yudisium'
import { useKrsStore } from '@/stores/krs'
import { useMahasiswaAkademikStore } from '@/stores/mahasiswaAkademik'
import { useMasterDataStore } from '@/stores/masterData'
import DemoResetDialog from './DemoResetDialog.vue'

const auth = useAuthStore()
const appsStore = useAppsStore()
const akademikDashboard = useAkademikDashboardStore()
const masterData = useMasterDataStore()
const krsStore = useKrsStore()
const khsStore = useKhsStore()
const mahasiswaStore = useMahasiswaAkademikStore()
const kpStore = useKpStore()
const kpBimbingan = useKpBimbinganStore()
const kpAdmin = useKpAdminStore()
const nilaiStore = useNilaiStore()
const layananStores = [useMonitoringStore(), useYudisiumStore(), useYudisiumAdminStore(), useLayananStore(), useMahasiswaWaliStore(), useLayananAdminStore()]
const taStores = [useTaStore(), useTaBimbinganStore(), useTaAdminStore()]
const resetOpen = ref(false)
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
const roleText = computed(() => auth.user?.roles
  .map(r => (r === 'admin' && auth.user?.adminScope ? adminLevelLabel[auth.user.adminScope.level] : roleLabels[r] ?? r))
  .join(', '))

async function handleLogout() {
  await auth.logout()
  appsStore.reset()
  akademikDashboard.reset()
  masterData.reset()
  krsStore.reset()
  khsStore.reset()
  mahasiswaStore.reset()
  kpStore.reset()
  kpBimbingan.items = null
  kpAdmin.items = null
  taStores.forEach(s => s.reset())
  layananStores.forEach(s => s.reset())
  nilaiStore.reset()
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
      <DropdownMenuItem v-if="USE_MOCK" @select="resetOpen = true">
        <RotateCcw />
        Reset data demo
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem variant="destructive" @select="handleLogout">
        <LogOut />
        Keluar
      </DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
  <DemoResetDialog v-if="USE_MOCK" v-model:open="resetOpen" />
</template>
