import { navigateTo } from '#imports'
import { getTokenCookie } from './util'

type FetchOptions = Parameters<typeof $fetch>[1]

type ApiErrorShape = {
  statusCode?: number
  status?: number
  data?: { message?: string }
  response?: { status?: number, _data?: { message?: string } }
}

export function getApiErrorStatus(error: unknown) {
  const e = error as ApiErrorShape | null
  return e?.statusCode ?? e?.response?.status ?? e?.status
}

export function getApiErrorMessage(error: unknown, fallback = '') {
  const e = error as ApiErrorShape | null
  const message = e?.data?.message ?? e?.response?._data?.message
  if (typeof message === 'string' && message.trim()) return message
  return fallback
}

/**
 * `$fetch` com o tratamento de sessão dos sites EHS: 401 limpa o token e volta
 * para o login. 403 é permissão negada e não derruba a sessão.
 */
export async function apiFetch<T = unknown>(url: string, options: FetchOptions = {}): Promise<T> {
  try {
    return await $fetch<T>(url, options)
  } catch (cause) {
    const status = getApiErrorStatus(cause)

    if (status === 401 && !url.includes('/auth/login')) {
      getTokenCookie().value = null
      await navigateTo('/auth/login')
    }

    throw cause
  }
}
