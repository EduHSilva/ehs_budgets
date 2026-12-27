import { navigateTo } from '#imports'
import { clearSessionState } from './util'

type FetchOptions = Parameters<typeof $fetch>[1]

type ApiErrorBody = {
  message?: unknown
  code?: unknown
  data?: { code?: unknown, message?: unknown }
}

type ApiErrorShape = {
  statusCode?: number
  status?: number
  data?: ApiErrorBody
  response?: { status?: number, _data?: ApiErrorBody }
}

function getApiErrorBody(error: unknown) {
  const e = error as ApiErrorShape | null
  return e?.data ?? e?.response?._data ?? null
}

export function getApiErrorStatus(error: unknown) {
  const e = error as ApiErrorShape | null
  return e?.statusCode ?? e?.response?.status ?? e?.status
}

export function getApiErrorCode(error: unknown) {
  const body = getApiErrorBody(error)
  if (!body || typeof body !== 'object') return null
  if (typeof body.code === 'string') return body.code
  if (body.data && typeof body.data === 'object' && typeof body.data.code === 'string') return body.data.code
  return null
}

export function getApiErrorMessage(error: unknown, fallback = '') {
  const body = getApiErrorBody(error)
  const candidates = [body?.message, body?.data?.message]
  for (const message of candidates) {
    if (typeof message === 'string' && message.trim()) return message.trim()
    if (Array.isArray(message)) {
      const joined = message.filter(item => typeof item === 'string' && item.trim()).join(' ')
      if (joined) return joined
    }
  }
  return fallback
}

/**
 * `$fetch` com o tratamento de sessão dos sites EHS: 401 limpa a sessão e volta
 * para o login. 403 é permissão negada e não derruba a sessão.
 */
export async function apiFetch<T = unknown>(url: string, options: FetchOptions = {}): Promise<T> {
  try {
    return await $fetch<T>(url, options)
  } catch (cause) {
    const status = getApiErrorStatus(cause)

    if (status === 401 && !url.includes('/auth/login')) {
      clearSessionState()
      await navigateTo('/auth/login', { replace: true })
    }

    throw cause
  }
}
