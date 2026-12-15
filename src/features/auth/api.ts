import { authRequest } from '@/shared/api/client'

/** One user per company in the MVP: the same person prepares and approves the report. */
export interface Session {
  user: { id: string; name: string; email: string }
  company: { id: string; name: string; timezone: string }
}

export const login = (email: string, password: string) =>
  authRequest<Session>('/auth/login', { method: 'POST', body: { email, password } })

/** Reads the session from the cookie. A 401 means there is none. */
export const restoreSession = () => authRequest<Session>('/auth/session')

export const logout = () => authRequest<void>('/auth/logout', { method: 'POST' })
