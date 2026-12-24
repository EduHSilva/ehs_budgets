import type { DefaultResponse, User, UserDetails } from '~/utils/types'
import { getTokenCookie } from '~/utils/util'
import { apiFetch } from '~/utils/apiFetch'
import { onlyDigits } from '~/utils/cpf'

export interface UserServiceOptions {
  apiUrl: string | unknown
}

export interface UserUpdatePayload {
  username: string
  email: string
}

export interface UserService {
  login(email: string | null, password: string | null, tokenGmail: string | null): Promise<DefaultResponse<User>>

  getUser(): Promise<DefaultResponse<User>>

  register(
    username: string,
    email: string,
    password: string,
    cpf: string,
    tokenGmail?: string | null
  ): Promise<DefaultResponse<void>>

  findById(id: string): Promise<DefaultResponse<UserDetails>>

  update(id: string, payload: UserUpdatePayload): Promise<DefaultResponse<UserDetails>>

  linkGoogle(tokenGmail: string): Promise<DefaultResponse<void>>

  unlinkGoogle(): Promise<DefaultResponse<void>>
}

export default function userService({ apiUrl }: UserServiceOptions): UserService {
  return {
    async login(email: string | null, password: string | null, tokenGmail: string | null): Promise<DefaultResponse<User>> {
      return await apiFetch(`${apiUrl}auth/login`, {
        method: 'POST',
        body: { email, password, tokenGmail, app: 'BUDGETS' }
      })
    },

    async getUser() {
      return await apiFetch(`${apiUrl}auth/me`, {
        headers: {
          Authorization: 'Bearer ' + getTokenCookie().value?.token
        }
      })
    },

    async register(
      username: string,
      email: string,
      password: string,
      cpf: string,
      tokenGmail?: string | null
    ) {
      const body: Record<string, unknown> = {
        username,
        email,
        password,
        cpf: onlyDigits(cpf),
        role: 'BUDGETS'
      }

      const googleToken = tokenGmail?.trim()
      if (googleToken) {
        body.tokenGmail = googleToken
      }

      return await apiFetch(`${apiUrl}auth/register`, {
        method: 'POST',
        body
      })
    },

    async findById(id: string): Promise<DefaultResponse<UserDetails>> {
      return await apiFetch(`${apiUrl}users/${id}`, {
        headers: {
          Authorization: 'Bearer ' + getTokenCookie().value?.token
        }
      })
    },

    async update(id: string, payload: UserUpdatePayload): Promise<DefaultResponse<UserDetails>> {
      return await apiFetch(`${apiUrl}users/${id}`, {
        headers: {
          Authorization: 'Bearer ' + getTokenCookie().value?.token
        },
        method: 'PUT',
        body: payload
      })
    },

    async linkGoogle(tokenGmail: string): Promise<DefaultResponse<void>> {
      return await apiFetch(`${apiUrl}auth/google/link`, {
        headers: {
          Authorization: 'Bearer ' + getTokenCookie().value?.token
        },
        method: 'POST',
        body: { tokenGmail }
      })
    },

    async unlinkGoogle(): Promise<DefaultResponse<void>> {
      return await apiFetch(`${apiUrl}auth/google/unlink`, {
        headers: {
          Authorization: 'Bearer ' + getTokenCookie().value?.token
        },
        method: 'DELETE'
      })
    }
  }
}
