import paymentsService from '~/services/paymentsService'
import { apiOrigin, resolveApiUrl } from '~/utils/apiUrl'

export default defineNuxtPlugin(() => {
  const config = useRuntimeConfig()

  const service = paymentsService({
    apiUrl: resolveApiUrl(`${config.public.apiUrl || apiOrigin()}/payments/`)
  })

  return {
    provide: {
      paymentsService: service
    }
  }
})
