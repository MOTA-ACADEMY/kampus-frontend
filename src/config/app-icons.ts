import type { Component } from 'vue'
import {
  AppWindow,
  BookOpen,
  GraduationCap,
  MonitorCheck,
  Presentation,
  UserPlus,
  Wallet,
} from '@lucide/vue'

/**
 * Registry ikon logo aplikasi. Backend cukup mengirim nama ikon (string),
 * frontend yang memetakan ke komponen. Tambah ikon baru di sini.
 */
export const appIcons: Record<string, Component> = {
  'user-plus': UserPlus,
  'graduation-cap': GraduationCap,
  'book-open': BookOpen,
  'monitor-check': MonitorCheck,
  'presentation': Presentation,
  'wallet': Wallet,
}

export const fallbackAppIcon = AppWindow
