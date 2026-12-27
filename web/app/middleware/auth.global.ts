import { useUser } from '~/plugins/userService'
import { clearSessionState, getTokenCookie } from '~/utils/util'

export default defineNuxtRouteMiddleware(async (to) => {
  const URLS_NO_LOGIN = ['/auth/login', '/auth/register', '/']

  // Link público de aprovação: o cliente abre sem conta, autenticado pelo token.
  if (URLS_NO_LOGIN.includes(to.path) || to.path.startsWith('/approval/')) {
    return
  }

  const user = useUser()
  const { $userService } = useNuxtApp()
  const token = getTokenCookie()

  // Só considera a sessão válida quando há token e usuário carregado.
  if (user.value && token.value?.token) return

  if (!token.value?.token) {
    clearSessionState()
    return navigateTo('/auth/login', { replace: true })
  }

  try {
    const response = await $userService.getUser()
    if (!response?.data) throw new Error('Invalid session response')
    user.value = response.data
    token.value = { token: response.data.token }
  } catch (e) {
    console.error(e)
    clearSessionState()
    return navigateTo('/auth/login', { replace: true })
  }
})
