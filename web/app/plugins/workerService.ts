import workerService from '~/services/workerService'
import { apiOrigin, resolveApiUrl } from '~/utils/apiUrl'

export default defineNuxtPlugin(() => {
  const config = useRuntimeConfig()

  const service = workerService({
    apiUrl: resolveApiUrl(`${config.public.apiUrl || apiOrigin()}/users/`)
  })

  return {
    provide: {
      workerService: service
    }
  }
})
