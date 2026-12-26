import { getTokenCookie } from '~/utils/util'
import { apiFetch } from '~/utils/apiFetch'
import type {
  Budget,
  FinanceAccountOption,
  FinanceSettings,
  FinanceSettingsUpdate,
  IncomeCategoryOption
} from '~/utils/types'

export interface BudgetServiceOptions {
  apiUrl: string | unknown
}

export interface BudgetService {
  find(page: number, title: string | null, status: string | null, size?: number, paymentStatus?: string | null): Promise<DefaultResponse<Page<Budget>>>

  add(budget: Budget): Promise<Budget>

  update(id: string, budget: Budget): Promise<DefaultResponse<Budget>>

  delete(id: string): Promise<void>

  findById(id: string): Promise<DefaultResponse<Budget>>

  /** Busca pública pelo token de aprovação, sem sessão. */
  findPublic(token: string): Promise<DefaultResponse<Budget>>

  /** Aprova ou recusa o orçamento pelo token público, sem sessão. */
  decidePublic(token: string, status: 'APPROVED' | 'DENY'): Promise<DefaultResponse<Budget>>

  /** Gera ou reaproveita o link de pagamento Stripe do orçamento. */
  createPaymentLink(id: string): Promise<DefaultResponse<Budget>>

  /** Rotaciona o token do link público de aprovação, invalidando o anterior. */
  regenerateApprovalToken(id: string): Promise<DefaultResponse<Budget>>

  /** Configuração da integração do Orçamentos com o Finanças. */
  getFinanceSettings(): Promise<DefaultResponse<FinanceSettings>>

  updateFinanceSettings(payload: FinanceSettingsUpdate): Promise<DefaultResponse<FinanceSettings>>

  listFinanceAccounts(): Promise<DefaultResponse<FinanceAccountOption[]>>

  createFinanceAccount(name: string): Promise<DefaultResponse<FinanceAccountOption>>

  listFinanceCategories(): Promise<DefaultResponse<IncomeCategoryOption[]>>

  /** Tenta sincronizar novamente a receita de um orçamento pago com o Finanças. */
  retryFinanceSync(id: string): Promise<DefaultResponse<Budget>>
}

export default function budgetService({ apiUrl }: BudgetServiceOptions): BudgetService {
  return {

    async find(page: number, title: string | null, status: string | null, size = 10, paymentStatus?: string | null): Promise<DefaultResponse<Page<Budget>>> {
      let base = `${apiUrl}budgets?page=${page}&size=${size}`
      if (title != null && title != '') {
        base += `&title=${title}`
      }
      if (status != null && status != '') {
        base += `&status=${status}`
      }
      if (paymentStatus != null && paymentStatus != '') {
        base += `&paymentStatus=${paymentStatus}`
      }
      return await apiFetch(base, {
        headers: {
          Authorization: 'Bearer ' + getTokenCookie().value?.token
        }
      })
    },

    async add(budget: Budget): Promise<Budget> {
      return await apiFetch(`${apiUrl}budgets`, {
        headers: {
          Authorization: 'Bearer ' + getTokenCookie().value?.token
        },
        method: 'POST',
        body: budget
      })
    },

    async findById(id: string): Promise<DefaultResponse<Budget>> {
      return await apiFetch(`${apiUrl}budgets/${id}`, {
        headers: {
          Authorization: 'Bearer ' + getTokenCookie().value?.token
        },
        method: 'GET'
      })
    },

    async update(id: string, budget: Budget): Promise<DefaultResponse<Budget>> {
      return await apiFetch(`${apiUrl}budgets/${id}`, {
        headers: {
          Authorization: 'Bearer ' + getTokenCookie().value?.token
        },
        method: 'PUT',
        body: budget
      })
    },

    async delete(id: string): Promise<void> {
      return await apiFetch(`${apiUrl}budgets/${id}`, {
        headers: {
          Authorization: 'Bearer ' + getTokenCookie().value?.token
        },
        method: 'DELETE'
      })
    },

    async findPublic(token: string): Promise<DefaultResponse<Budget>> {
      return await apiFetch(`${apiUrl}budgets/public/${token}`, {
        method: 'GET'
      })
    },

    async decidePublic(token: string, status: 'APPROVED' | 'DENY'): Promise<DefaultResponse<Budget>> {
      return await apiFetch(`${apiUrl}budgets/public/${token}/decision`, {
        method: 'POST',
        body: { status }
      })
    },

    async createPaymentLink(id: string): Promise<DefaultResponse<Budget>> {
      return await apiFetch(`${apiUrl}budgets/${id}/payment-link`, {
        headers: {
          Authorization: 'Bearer ' + getTokenCookie().value?.token
        },
        method: 'POST'
      })
    },

    async regenerateApprovalToken(id: string): Promise<DefaultResponse<Budget>> {
      return await apiFetch(`${apiUrl}budgets/${id}/approval-token/regenerate`, {
        headers: {
          Authorization: 'Bearer ' + getTokenCookie().value?.token
        },
        method: 'POST'
      })
    },

    async getFinanceSettings(): Promise<DefaultResponse<FinanceSettings>> {
      return await apiFetch(`${apiUrl}finance-settings`, {
        headers: {
          Authorization: 'Bearer ' + getTokenCookie().value?.token
        },
        method: 'GET'
      })
    },

    async updateFinanceSettings(payload: FinanceSettingsUpdate): Promise<DefaultResponse<FinanceSettings>> {
      return await apiFetch(`${apiUrl}finance-settings`, {
        headers: {
          Authorization: 'Bearer ' + getTokenCookie().value?.token
        },
        method: 'PUT',
        body: payload
      })
    },

    async listFinanceAccounts(): Promise<DefaultResponse<FinanceAccountOption[]>> {
      return await apiFetch(`${apiUrl}finance-settings/accounts`, {
        headers: {
          Authorization: 'Bearer ' + getTokenCookie().value?.token
        },
        method: 'GET'
      })
    },

    async createFinanceAccount(name: string): Promise<DefaultResponse<FinanceAccountOption>> {
      return await apiFetch(`${apiUrl}finance-settings/accounts`, {
        headers: {
          Authorization: 'Bearer ' + getTokenCookie().value?.token
        },
        method: 'POST',
        body: { name }
      })
    },

    async listFinanceCategories(): Promise<DefaultResponse<IncomeCategoryOption[]>> {
      return await apiFetch(`${apiUrl}finance-settings/categories`, {
        headers: {
          Authorization: 'Bearer ' + getTokenCookie().value?.token
        },
        method: 'GET'
      })
    },

    async retryFinanceSync(id: string): Promise<DefaultResponse<Budget>> {
      return await apiFetch(`${apiUrl}budgets/${id}/finance-sync/retry`, {
        headers: {
          Authorization: 'Bearer ' + getTokenCookie().value?.token
        },
        method: 'POST'
      })
    }
  }
}
