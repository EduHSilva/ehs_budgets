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

/**
 * Extrai o e-mail do payload do ID token apenas para exibição na UI.
 * A validação e o vínculo são sempre feitos pelo backend.
 */
export function getGoogleCredentialEmail(token?: string | null) {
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
    const parsed = JSON.parse(json) as { email?: string }
    return parsed.email ?? null
  } catch {
    return null
  }
}
