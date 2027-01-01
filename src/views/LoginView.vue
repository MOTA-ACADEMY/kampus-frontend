<script setup lang="ts">
import type { AppLogo as AppLogoType } from '@/types/app'
import { CircleAlert, Eye, EyeOff, KeyRound, Loader2, LogIn, ShieldCheck } from '@lucide/vue'
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { toast } from 'vue-sonner'
import BrandMark from '@/components/brand/BrandMark.vue'
import AppLogo from '@/components/portal/AppLogo.vue'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { siteConfig, USE_MOCK } from '@/config/site'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()
const route = useRoute()

const form = reactive({ username: '', password: '', remember: true })
const errors = reactive<{ username?: string, password?: string }>({})
const formError = ref<string | null>(null)
const submitting = ref(false)
const showPassword = ref(false)

/** Hanya hiasan panel kiri, bukan data aplikasi sungguhan. */
const decorLogos: AppLogoType[] = [
  { icon: 'user-plus', color: 'emerald' },
  { icon: 'graduation-cap', color: 'blue' },
  { icon: 'book-open', color: 'violet' },
  { icon: 'monitor-check', color: 'orange' },
  { icon: 'presentation', color: 'cyan' },
  { icon: 'wallet', color: 'amber' },
]

const demoAccounts = [
  { label: 'Admin Universitas', username: 'admin' },
  { label: 'Admin Fakultas', username: 'admin.fti' },
  { label: 'Admin Prodi', username: 'admin.ti' },
  { label: 'Mahasiswa', username: '2023010045' },
  { label: 'Mahasiswa Akhir', username: '2022010003' },
  { label: 'Dosen', username: '198705122015041001' },
  { label: 'Dosen 2', username: '0403037121' },
]

function fillDemo(username: string) {
  form.username = username
  form.password = 'password'
  errors.username = errors.password = undefined
  formError.value = null
}

function validate() {
  errors.username = form.username.trim() ? undefined : 'NIM / NIP / username wajib diisi.'
  errors.password = form.password ? undefined : 'Kata sandi wajib diisi.'
  return !errors.username && !errors.password
}

async function handleSubmit() {
  formError.value = null
  if (!validate())
    return
  submitting.value = true
  try {
    await auth.login({ ...form })
    toast.success(`Selamat datang, ${auth.user?.name}`)
    const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '/'
    router.replace(redirect)
  }
  catch (e) {
    formError.value = e instanceof Error ? e.message : 'Gagal masuk. Silakan coba lagi.'
  }
  finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="grid min-h-svh lg:grid-cols-[1.05fr_1fr]">
    <!-- Panel brand (desktop) -->
    <aside class="relative hidden overflow-hidden bg-primary text-primary-foreground lg:flex lg:flex-col lg:justify-between lg:p-12">
      <div class="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgb(255_255_255/0.07)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.07)_1px,transparent_1px)] bg-[size:40px_40px] [mask-image:radial-gradient(80%_70%_at_30%_40%,black,transparent)]" />
      <div class="pointer-events-none absolute -top-32 -right-32 size-[28rem] rounded-full bg-white/10 blur-3xl" />
      <div class="pointer-events-none absolute -bottom-40 -left-24 size-[26rem] rounded-full bg-sky-300/20 blur-3xl" />

      <BrandMark tone="inverse" class="relative" />

      <div class="relative max-w-md">
        <div class="mb-12 grid w-fit grid-cols-3 gap-3">
          <AppLogo
            v-for="(logo, i) in decorLogos"
            :key="logo.icon"
            :logo="logo"
            size="lg"
            class="shadow-black/20"
            :class="i % 3 === 1 ? 'translate-y-4' : ''"
          />
        </div>
        <h2 class="text-3xl leading-tight font-semibold tracking-tight text-balance">
          {{ siteConfig.tagline }}
        </h2>
        <p class="mt-3 text-base text-primary-foreground/75">
          Akses Admisi, Akademik, E-Learning, CBT, dan layanan kampus lainnya hanya dengan satu kali masuk.
        </p>
      </div>

      <div class="relative flex items-center gap-2 text-sm text-primary-foreground/70">
        <ShieldCheck class="size-4" />
        Single Sign-On · {{ siteConfig.institution }}
      </div>
    </aside>

    <!-- Form login -->
    <main class="flex flex-col px-5 py-8 sm:px-10">
      <BrandMark class="lg:hidden" />

      <div class="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
        <div class="mb-8">
          <div class="mb-4 grid size-11 place-items-center rounded-xl bg-primary/10 text-primary">
            <KeyRound class="size-5" />
          </div>
          <h1 class="text-2xl font-semibold tracking-tight">
            Masuk ke akun Anda
          </h1>
          <p class="mt-1.5 text-sm text-muted-foreground">
            Gunakan NIM, NIP, atau username yang terdaftar di {{ siteConfig.institution }}.
          </p>
        </div>

        <Alert v-if="formError" variant="destructive" class="mb-5 border-destructive/30 bg-destructive/5" role="alert">
          <CircleAlert />
          <AlertDescription>{{ formError }}</AlertDescription>
        </Alert>

        <form class="space-y-5" novalidate @submit.prevent="handleSubmit">
          <div class="space-y-2">
            <Label for="username">NIM / NIP / Username</Label>
            <Input
              id="username"
              v-model="form.username"
              autocomplete="username"
              placeholder="mis. 2023010045"
              class="h-10"
              :aria-invalid="!!errors.username || undefined"
              :disabled="submitting"
              @input="errors.username = undefined"
            />
            <p v-if="errors.username" class="text-xs text-destructive">
              {{ errors.username }}
            </p>
          </div>

          <div class="space-y-2">
            <div class="flex items-center justify-between">
              <Label for="password">Kata sandi</Label>
              <button
                type="button"
                class="text-xs font-medium text-primary hover:underline"
                @click="toast.info('Fitur atur ulang kata sandi segera hadir.')"
              >
                Lupa kata sandi?
              </button>
            </div>
            <div class="relative">
              <Input
                id="password"
                v-model="form.password"
                :type="showPassword ? 'text' : 'password'"
                autocomplete="current-password"
                placeholder="Masukkan kata sandi"
                class="h-10 pr-10"
                :aria-invalid="!!errors.password || undefined"
                :disabled="submitting"
                @input="errors.password = undefined"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                class="absolute top-1/2 right-1.5 -translate-y-1/2 text-muted-foreground"
                :aria-label="showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'"
                @click="showPassword = !showPassword"
              >
                <EyeOff v-if="showPassword" />
                <Eye v-else />
              </Button>
            </div>
            <p v-if="errors.password" class="text-xs text-destructive">
              {{ errors.password }}
            </p>
          </div>

          <div class="flex items-center gap-2">
            <Checkbox id="remember" v-model="form.remember" :disabled="submitting" />
            <Label for="remember" class="font-normal text-muted-foreground">Ingat saya di perangkat ini</Label>
          </div>

          <Button type="submit" class="h-10 w-full" :disabled="submitting">
            <Loader2 v-if="submitting" class="animate-spin" />
            <LogIn v-else />
            {{ submitting ? 'Memproses…' : 'Masuk' }}
          </Button>
        </form>

        <!-- Akun demo: hanya tampil selama memakai data tiruan -->
        <div v-if="USE_MOCK" class="mt-8 rounded-xl border border-dashed bg-muted/40 p-4">
          <p class="text-xs font-medium text-muted-foreground">
            Akun demo · kata sandi: <code class="rounded bg-background px-1 py-0.5 text-foreground">password</code>
          </p>
          <div class="mt-2.5 flex flex-wrap gap-2">
            <Button
              v-for="acc in demoAccounts"
              :key="acc.username"
              type="button"
              variant="outline"
              size="sm"
              :disabled="submitting"
              @click="fillDemo(acc.username)"
            >
              {{ acc.label }}
            </Button>
          </div>
        </div>
      </div>

      <p class="text-center text-xs text-muted-foreground">
        Butuh bantuan? Hubungi
        <a :href="`mailto:${siteConfig.supportEmail}`" class="font-medium text-foreground hover:underline">{{ siteConfig.supportEmail }}</a>
      </p>
    </main>
  </div>
</template>
