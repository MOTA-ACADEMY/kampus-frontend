import type { AuthSession, LoginPayload, User } from '@/types/auth'
import { USE_MOCK } from '@/config/site'
import { mockAccounts } from '@/mocks/users'
import { ApiError, http, mockDelay } from './http'

/*
 * Kontrak endpoint backend (rencana):
 *   POST /auth/login   body: LoginPayload  -> AuthSession
 *   GET  /auth/me                          -> User
 *   POST /auth/logout                      -> 204
 */

export async function login(payload: LoginPayload): Promise<AuthSession> {
  if (!USE_MOCK)
    return http<AuthSession>('/auth/login', { method: 'POST', body: JSON.stringify(payload) })

  await mockDelay(800)
  const account = mockAccounts.find(a => a.user.username === payload.username.trim())
  if (!account || account.password !== payload.password)
    throw new ApiError('NIM/NIP atau kata sandi salah.', 401, 'INVALID_CREDENTIALS')

  return {
    token: `mock-token.${account.user.id}`,
    user: account.user,
    expiresAt: new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString(),
  }
}

export async function fetchCurrentUser(token: string): Promise<User> {
  if (!USE_MOCK)
    return http<User>('/auth/me')

  await mockDelay(200)
  const userId = token.replace('mock-token.', '')
  const account = mockAccounts.find(a => a.user.id === userId)
  if (!account)
    throw new ApiError('Sesi tidak valid, silakan masuk kembali.', 401, 'INVALID_SESSION')
  return account.user
}

export async function logout(): Promise<void> {
  if (!USE_MOCK)
    return http<void>('/auth/logout', { method: 'POST' })
  await mockDelay(200)
}
