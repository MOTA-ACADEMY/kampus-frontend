import type { LoginPayload, User } from '@/types/auth'
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import * as authService from '@/services/auth.service'
import { clearToken, getStoredToken, storeToken } from '@/services/http'

export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(null)
  /** true setelah percobaan memulihkan sesi dari token tersimpan selesai */
  const initialized = ref(false)

  const isAuthenticated = computed(() => user.value !== null)

  async function login(payload: LoginPayload) {
    const session = await authService.login(payload)
    storeToken(session.token, payload.remember)
    user.value = session.user
  }

  /** Dipanggil router sekali saat aplikasi dibuka, untuk memulihkan sesi. */
  async function restoreSession() {
    if (initialized.value)
      return
    const token = getStoredToken()
    if (token) {
      try {
        user.value = await authService.fetchCurrentUser(token)
      }
      catch {
        clearToken()
      }
    }
    initialized.value = true
  }

  async function logout() {
    await authService.logout().catch(() => {})
    clearToken()
    user.value = null
  }

  return { user, initialized, isAuthenticated, login, restoreSession, logout }
})
