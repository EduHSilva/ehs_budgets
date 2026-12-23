import { getTokenCookie } from '~/utils/util'
import { apiFetch } from '~/utils/apiFetch'
import type { Worker } from '~/utils/types'

export interface WorkerServiceOptions {
  apiUrl: string | unknown
}

export interface WorkerService {
  find(page: number, name: string | null, type: string | null, size?: number): Promise<DefaultResponse<Page<Worker>>>

  add(worker: Worker): Promise<DefaultResponse<Worker>>

  update(id: string, worker: Worker): Promise<DefaultResponse<Worker>>

  delete(id: string): Promise<void>
}

export default function workerService({ apiUrl }: WorkerServiceOptions): WorkerService {
  return {
    async find(page: number, name: string | null, type: string | null, size = 10): Promise<DefaultResponse<Page<Worker>>> {
      let base = `${apiUrl}workers?page=${page}&size=${size}`
      if (name != null && name != '') {
        base += `&name=${encodeURIComponent(name)}`
      }
      if (type != null && type != '') {
        base += `&type=${type}`
      }
      return await apiFetch(base, {
        headers: {
          Authorization: 'Bearer ' + getTokenCookie().value?.token
        }
      })
    },

    async add(worker: Worker): Promise<DefaultResponse<Worker>> {
      return await apiFetch(`${apiUrl}workers`, {
        headers: {
          Authorization: 'Bearer ' + getTokenCookie().value?.token
        },
        method: 'POST',
        body: worker
      })
    },

    async update(id: string, worker: Worker): Promise<DefaultResponse<Worker>> {
      return await apiFetch(`${apiUrl}workers/${id}`, {
        headers: {
          Authorization: 'Bearer ' + getTokenCookie().value?.token
        },
        method: 'PUT',
        body: {
          name: worker.name,
          email: worker.email,
          phone: worker.phone,
          cpf: worker.cpf,
          type: worker.type
        }
      })
    },

    async delete(id: string): Promise<void> {
      return await apiFetch(`${apiUrl}workers/${id}`, {
        headers: {
          Authorization: 'Bearer ' + getTokenCookie().value?.token
        },
        method: 'DELETE'
      })
    }
  }
}
