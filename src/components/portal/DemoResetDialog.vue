<script setup lang="ts">
import { RotateCcw } from '@lucide/vue'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { resetDemo } from '@/mocks/demo-store'

/** Kembalikan semua data demo ke kondisi awal (sebelum presentasi). */
const open = defineModel<boolean>('open', { required: true })

function confirm() {
  resetDemo()
  // Muat ulang supaya "database" tiruan di memori dibangun lagi dari data awal
  window.location.reload()
}
</script>

<template>
  <AlertDialog v-model:open="open">
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>Reset data demo?</AlertDialogTitle>
        <AlertDialogDescription>
          Semua perubahan yang dibuat selama demo (tambah, ubah, hapus) akan dibuang dan
          data kembali seperti semula. Anda tetap dalam keadaan masuk.
        </AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel>Batal</AlertDialogCancel>
        <Button @click="confirm">
          <RotateCcw /> Reset data
        </Button>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
</template>
