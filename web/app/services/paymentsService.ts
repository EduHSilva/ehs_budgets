import { getTokenCookie } from '~/utils/util'
import { apiFetch } from '~/utils/apiFetch'
import type { ConnectAccountStatus, ConnectLinkResponse } from '~/utils/types'

export interface PaymentsServiceOptions {
  apiUrl: string | unknown
}

export interface PaymentsService {
  getConnectAccount(): Promise<ConnectAccountStatus>
  startConnectOnboarding(): Promise<ConnectLinkResponse>
  openConnectDashboard(): Promise<ConnectLinkResponse>
}

/** Cliente do microserviço `payments` para o Connect (respostas JSON diretas). */
export default function paymentsService({ apiUrl }: PaymentsServiceOptions): PaymentsService {
  const baseUrl = String(apiUrl)
  const authHeaders = () => ({ Authorization: 'Bearer ' + getTokenCookie().value?.token })

  return {
    async getConnectAccount(): Promise<ConnectAccountStatus> {
      return await apiFetch(`${baseUrl}connect/account`, {
        headers: authHeaders(),
        method: 'GET'
      })
    },

    async startConnectOnboarding(): Promise<ConnectLinkResponse> {
      return await apiFetch(`${baseUrl}connect/onboarding`, {
        headers: authHeaders(),
        method: 'POST'
      })
    },

    async openConnectDashboard(): Promise<ConnectLinkResponse> {
      return await apiFetch(`${baseUrl}connect/dashboard`, {
        headers: authHeaders(),
        method: 'POST'
      })
    }
  }
}
