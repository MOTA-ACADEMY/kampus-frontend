<script setup lang="ts">
import type { KontakMahasiswa } from '@/types/mahasiswa'
import { CircleAlert, Loader2, Mail, MapPin, Pencil, Phone } from '@lucide/vue'
import { computed, onMounted, reactive, ref } from 'vue'
import { toast } from 'vue-sonner'
import MeterBar from '@/components/akademik/charts/MeterBar.vue'
import PageHeader from '@/components/akademik/PageHeader.vue'
import PageState from '@/components/akademik/PageState.vue'
import StatusMahasiswaBadge from '@/components/akademik/StatusMahasiswaBadge.vue'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'
import { formatAngka, formatTanggal, inisial } from '@/lib/format'
import { useMahasiswaAkademikStore } from '@/stores/mahasiswaAkademik'

const store = useMahasiswaAkademikStore()
onMounted(() => store.loadProfil())

const p = computed(() => store.profil)
const akademik = computed(() => p.value
  ? [
      ['Program studi', `${p.value.akademik.prodi} (${p.value.akademik.jenjang})`],
      ['Fakultas', p.value.akademik.fakultas],
      ['Angkatan', String(p.value.akademik.angkatan)],
      ['Semester', `${p.value.akademik.semesterKe}`],
      ['Kelas program', p.value.akademik.kelasProgram],
      ['Dosen wali', p.value.akademik.dosenWali],
      ['Jalur masuk', p.value.akademik.jalurMasuk],
      ['Jenis pendaftaran', p.value.akademik.jenisPendaftaran],
    ]
  : [])
const pribadi = computed(() => p.value
  ? [
      ['Jenis kelamin', p.value.pribadi.jenisKelamin],
      ['Tempat, tanggal lahir', `${p.value.pribadi.tempatLahir}${p.value.pribadi.tanggalLahir ? `, ${formatTanggal(p.value.pribadi.tanggalLahir, { day: 'numeric', month: 'long', year: 'numeric' })}` : ''}`],
      ['Agama', p.value.pribadi.agama],
    ]
  : [])

// ----- ubah kontak -----
const open = ref(false)
const saving = ref(false)
const formError = ref<string | null>(null)
const form = reactive<KontakMahasiswa>({ email: '', telepon: '', alamat: '' })
function bukaUbah() {
  if (!p.value)
    return
  Object.assign(form, p.value.kontak)
  formError.value = null
  open.value = true
}
async function simpan() {
  saving.value = true
  formError.value = null
  try {
    await store.simpanKontak({ ...form })
    toast.success('Kontak berhasil diperbarui.')
    open.value = false
  }
  catch (e) {
    formError.value = e instanceof Error ? e.message : 'Gagal menyimpan kontak.'
  }
  finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="mx-auto max-w-7xl space-y-5 p-4 sm:p-6">
    <PageHeader title="Profil & Riwayat Status" description="Data diri, data akademik, dan riwayat keaktifan Anda per semester." />

    <PageState :loading="store.loading" :error="store.error" :ready="!!p" error-title="Gagal memuat profil" @retry="store.loadProfil()">
      <template v-if="p">
        <!-- Identitas -->
        <Card>
          <CardContent class="flex flex-col gap-4 sm:flex-row sm:items-center">
            <Avatar class="size-16 text-xl">
              <AvatarFallback class="bg-primary/10 font-semibold text-primary">
                {{ inisial(p.nama) }}
              </AvatarFallback>
            </Avatar>
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-2">
                <p class="text-xl font-semibold tracking-tight">
                  {{ p.nama }}
                </p>
                <StatusMahasiswaBadge :kode="p.statusKode" :label="p.status" />
              </div>
              <p class="text-sm text-muted-foreground">
                NIM {{ p.nim }} · {{ p.akademik.prodi }} ({{ p.akademik.jenjang }}) · {{ p.akademik.fakultas }}
              </p>
            </div>
          </CardContent>
        </Card>

        <div class="mt-5 grid items-start gap-5 lg:grid-cols-3">
          <div class="space-y-5 lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle>Data akademik</CardTitle>
              </CardHeader>
              <CardContent>
                <dl class="grid gap-x-6 gap-y-3 sm:grid-cols-2">
                  <div v-for="[label, value] in akademik" :key="label">
                    <dt class="text-xs text-muted-foreground">
                      {{ label }}
                    </dt>
                    <dd class="text-sm font-medium">
                      {{ value }}
                    </dd>
                  </div>
                </dl>
              </CardContent>
            </Card>

            <Card>
              <CardHeader class="flex flex-row items-start justify-between gap-2">
                <div>
                  <CardTitle>Data pribadi & kontak</CardTitle>
                  <CardDescription class="mt-1">
                    Data pribadi diubah melalui bagian akademik. Kontak dapat Anda perbarui sendiri.
                  </CardDescription>
                </div>
                <Button variant="outline" size="sm" @click="bukaUbah">
                  <Pencil /> Ubah kontak
                </Button>
              </CardHeader>
              <CardContent class="space-y-4">
                <dl class="grid gap-x-6 gap-y-3 sm:grid-cols-2">
                  <div v-for="[label, value] in pribadi" :key="label">
                    <dt class="text-xs text-muted-foreground">
                      {{ label }}
                    </dt>
                    <dd class="text-sm font-medium">
                      {{ value }}
                    </dd>
                  </div>
                </dl>
                <ul class="space-y-2 border-t pt-4 text-sm">
                  <li class="flex items-center gap-2.5">
                    <Mail class="size-4 shrink-0 text-muted-foreground" /> {{ p.kontak.email || '—' }}
                  </li>
                  <li class="flex items-center gap-2.5">
                    <Phone class="size-4 shrink-0 text-muted-foreground" /> {{ p.kontak.telepon || '—' }}
                  </li>
                  <li class="flex items-start gap-2.5">
                    <MapPin class="mt-0.5 size-4 shrink-0 text-muted-foreground" /> {{ p.kontak.alamat || '—' }}
                  </li>
                </ul>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Kemajuan studi</CardTitle>
            </CardHeader>
            <CardContent class="space-y-5">
              <div>
                <p class="text-sm text-muted-foreground">
                  IPK
                </p>
                <p class="text-3xl font-semibold tracking-tight">
                  {{ formatAngka(p.akademik.ipk, 2) }}
                </p>
              </div>
              <div>
                <div class="mb-1.5 flex justify-between text-sm">
                  <span class="text-muted-foreground">SKS lulus</span>
                  <span class="font-medium tabular-nums">{{ p.akademik.sksLulus }} / {{ p.akademik.sksTarget }}</span>
                </div>
                <MeterBar :value="p.akademik.sksLulus" :max="p.akademik.sksTarget" label="SKS lulus terhadap syarat kelulusan" />
              </div>
              <div>
                <div class="mb-1.5 flex justify-between text-sm">
                  <span class="text-muted-foreground">Masa studi</span>
                  <span class="font-medium tabular-nums">Semester {{ p.akademik.semesterKe }} / {{ p.akademik.batasSemester }}</span>
                </div>
                <MeterBar :value="p.akademik.semesterKe" :max="p.akademik.batasSemester" label="Semester berjalan terhadap batas masa studi" />
                <p class="mt-1.5 text-xs text-muted-foreground">
                  Batas masa studi {{ p.akademik.jenjang }}: {{ p.akademik.batasSemester }} semester (masa cuti tidak dihitung).
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        <!-- Riwayat status -->
        <Card class="mt-5 gap-0 py-0">
          <CardHeader class="border-b py-4">
            <CardTitle>Riwayat status per semester</CardTitle>
            <CardDescription>Status keaktifan, beban SKS, dan indeks prestasi di setiap semester.</CardDescription>
          </CardHeader>
          <div class="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow class="bg-muted/40 hover:bg-muted/40">
                  <TableHead class="pl-4">
                    Semester
                  </TableHead>
                  <TableHead>Periode</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead class="text-right">
                    SKS
                  </TableHead>
                  <TableHead class="text-right">
                    IPS
                  </TableHead>
                  <TableHead class="text-right">
                    IPK
                  </TableHead>
                  <TableHead class="pr-4">
                    Keterangan
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow v-for="r in [...p.riwayat].reverse()" :key="r.periodeKode" :class="r.berjalan && 'bg-primary/5 hover:bg-primary/5'">
                  <TableCell class="pl-4 font-medium">
                    {{ r.semesterKe }}
                    <Badge v-if="r.berjalan" variant="secondary" class="ml-1 bg-primary/10 text-primary">
                      Berjalan
                    </Badge>
                  </TableCell>
                  <TableCell class="text-muted-foreground">
                    {{ r.periodeNama }}
                  </TableCell>
                  <TableCell>
                    <StatusMahasiswaBadge :label="r.status" />
                  </TableCell>
                  <TableCell class="text-right tabular-nums">
                    {{ r.sks || '—' }}
                  </TableCell>
                  <TableCell class="text-right tabular-nums">
                    {{ r.ips !== null ? formatAngka(r.ips, 2) : '—' }}
                  </TableCell>
                  <TableCell class="text-right tabular-nums">
                    {{ r.ipk !== null ? formatAngka(r.ipk, 2) : '—' }}
                  </TableCell>
                  <TableCell class="pr-4 text-muted-foreground">
                    {{ r.keterangan ?? '' }}
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        </Card>
      </template>
    </PageState>

    <Dialog v-model:open="open">
      <DialogContent class="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Ubah kontak</DialogTitle>
          <DialogDescription>Kontak dipakai kampus untuk mengirim informasi akademik kepada Anda.</DialogDescription>
        </DialogHeader>
        <form id="kontak-form" class="space-y-4" novalidate @submit.prevent="simpan">
          <Alert v-if="formError" variant="destructive" class="border-destructive/30 bg-destructive/5">
            <CircleAlert />
            <AlertDescription>{{ formError }}</AlertDescription>
          </Alert>
          <div class="space-y-1.5">
            <Label for="k-email">Email</Label>
            <Input id="k-email" v-model="form.email" type="email" class="h-9" :disabled="saving" />
          </div>
          <div class="space-y-1.5">
            <Label for="k-telepon">Telepon</Label>
            <Input id="k-telepon" v-model="form.telepon" class="h-9" placeholder="08xxxxxxxxxx" :disabled="saving" />
          </div>
          <div class="space-y-1.5">
            <Label for="k-alamat">Alamat</Label>
            <Textarea id="k-alamat" v-model="form.alamat" class="min-h-20" :disabled="saving" />
          </div>
        </form>
        <DialogFooter>
          <Button variant="outline" :disabled="saving" @click="open = false">
            Batal
          </Button>
          <Button type="submit" form="kontak-form" :disabled="saving">
            <Loader2 v-if="saving" class="animate-spin" /> Simpan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
</template>
