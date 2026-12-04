import { API_BASE_URL } from '@/config/site'

/** Error standar dari lapisan service, supaya UI cukup menangani satu bentuk. */
export class ApiError extends Error {
  status: number
  code?: string

  constructor(message: string, status = 0, code?: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

const TOKEN_KEY = 'kampus.token'

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY) ?? sessionStorage.getItem(TOKEN_KEY)
}

export function storeToken(token: string, remember: boolean) {
  clearToken()
  ;(remember ? localStorage : sessionStorage).setItem(TOKEN_KEY, token)
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY)
  sessionStorage.removeItem(TOKEN_KEY)
}

/** Pembungkus fetch untuk backend sungguhan (dipakai saat USE_MOCK = false). */
export async function http<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getStoredToken()
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init.headers,
    },
  })
  const body = await res.json().catch(() => null)
  if (!res.ok)
    throw new ApiError(body?.message ?? 'Terjadi kesalahan pada server', res.status, body?.code)
  return body as T
}

/** Simulasi jeda jaringan untuk data tiruan, supaya state loading ikut teruji. */
export function mockDelay(ms = 600) {
  return new Promise(resolve => setTimeout(resolve, ms))
}
