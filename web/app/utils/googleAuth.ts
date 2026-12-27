type GoogleTokenResponse = {
  credential?: string
}

type GooglePromptError = {
  type?: string
}

type GoogleWindow = Window & {
  google?: {
    accounts?: {
      id?: {
        initialize: (options: {
          client_id: string
          callback: (response: GoogleTokenResponse) => void
          error_callback?: (error: unknown) => void
          auto_select?: boolean
          use_fedcm_for_prompt?: boolean
          cancel_on_tap_outside?: boolean
        }) => void
        prompt: () => void
      }
    }
  }
}

type GoogleCredentialPayload = {
  email?: unknown
  name?: unknown
  given_name?: unknown
  family_name?: unknown
}

export type GoogleProfile = {
  email: string | null
  name: string | null
}

export async function ensureGoogleScriptLoaded() {
  if (!import.meta.client) return false
  const w = window as GoogleWindow
  if (w.google?.accounts?.id) return true

  const existing = document.querySelector('script[src="https://accounts.google.com/gsi/client"]')
  if (existing) {
    await new Promise<void>((resolve) => {
      if ((window as GoogleWindow).google?.accounts?.id) {
        resolve()
        return
      }
      existing.addEventListener('load', () => resolve(), { once: true })
    })
    return Boolean((window as GoogleWindow).google?.accounts?.id)
  }

  await new Promise<void>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = 'https://accounts.google.com/gsi/client'
    script.async = true
    script.defer = true
    script.onload = () => resolve()
    script.onerror = () => reject(new Error('Failed to load Google script'))
    document.head.appendChild(script)
  })

  return Boolean((window as GoogleWindow).google?.accounts?.id)
}

function isPromptCancelled(error: unknown) {
  return typeof error === 'object'
    && error !== null
    && (error as GooglePromptError).type === 'popup_closed'
}

/**
 * Abre o seletor de contas Google (Google Identity Services) e entrega o ID token
 * (JWT) da conta escolhida. O token é enviado ao backend como `tokenGmail`.
 */
export async function promptGoogleCredential(
  clientId: string,
  onToken: (token: string) => void | Promise<void>,
  onError?: (error: unknown) => void
) {
  if (!import.meta.client) return

  try {
    const loaded = await ensureGoogleScriptLoaded()
    const googleId = (window as GoogleWindow).google?.accounts?.id
    if (!loaded || !googleId) {
      onError?.(new Error('Google Identity Services unavailable'))
      return
    }

    googleId.initialize({
      client_id: clientId,
      callback: (response) => {
        const token = response.credential
        if (!token) return
        void Promise.resolve(onToken(token)).catch(error => onError?.(error))
      },
      error_callback: (error) => {
        if (isPromptCancelled(error)) return
        onError?.(error)
      },
      auto_select: false,
      use_fedcm_for_prompt: false,
      cancel_on_tap_outside: true
    })

    googleId.prompt()
  } catch (error) {
    onError?.(error)
  }
}

function decodeGoogleCredentialPayload(token?: string | null): GoogleCredentialPayload | null {
  if (!token) return null
  try {
    const payload = token.split('.')[1]
    if (!payload) return null
    const normalized = payload.replace(/-/g, '+').replace(/_/g, '/')
    const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=')
    const json = decodeURIComponent(
      Array.from(atob(padded))
        .map(char => `%${char.charCodeAt(0).toString(16).padStart(2, '0')}`)
        .join('')
    )
    const parsed = JSON.parse(json) as unknown
    return typeof parsed === 'object' && parsed !== null ? parsed as GoogleCredentialPayload : null
  } catch {
    return null
  }
}

/**
 * Extrai e-mail e nome do payload do ID token apenas para exibição/preenchimento na UI.
 * A validação e o vínculo são sempre feitos pelo backend.
 */
export function getGoogleCredentialProfile(token?: string | null): GoogleProfile {
  const payload = decodeGoogleCredentialPayload(token)
  if (!payload) return { email: null, name: null }

  const email = typeof payload.email === 'string' && payload.email.trim()
    ? payload.email.trim()
    : null

  const explicitName = typeof payload.name === 'string' ? payload.name.trim() : ''
  const givenName = typeof payload.given_name === 'string' ? payload.given_name.trim() : ''
  const familyName = typeof payload.family_name === 'string' ? payload.family_name.trim() : ''
  const composedName = [givenName, familyName].filter(Boolean).join(' ').trim()
  const emailPrefix = email ? email.split('@')[0]?.trim() || null : null
  const name = explicitName || composedName || emailPrefix || null

  return { email, name }
}

/**
 * Extrai o e-mail do payload do ID token apenas para exibição na UI.
 */
export function getGoogleCredentialEmail(token?: string | null) {
  return getGoogleCredentialProfile(token).email
}
