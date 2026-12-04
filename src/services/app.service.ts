import type { PortalApp } from '@/types/app'
import type { User } from '@/types/auth'
import { USE_MOCK } from '@/config/site'
import { mockApps } from '@/mocks/apps'
import { http, mockDelay } from './http'

/*
 * Kontrak endpoint backend (rencana):
 *   GET /apps          -> PortalApp[]  (sudah difilter sesuai peran user dari token)
 *   GET /apps/:slug    -> PortalApp
 */

/** Daftar aplikasi yang boleh diakses user yang sedang login. */
export async function fetchMyApps(user: User): Promise<PortalApp[]> {
  if (!USE_MOCK)
    return http<PortalApp[]>('/apps')

  await mockDelay(500)
  return mockApps.filter(app => app.roles.some(role => user.roles.includes(role)))
}

export async function fetchAppBySlug(slug: string): Promise<PortalApp | null> {
  if (!USE_MOCK)
    return http<PortalApp>(`/apps/${slug}`)

  await mockDelay(200)
  return mockApps.find(app => app.slug === slug) ?? null
}
