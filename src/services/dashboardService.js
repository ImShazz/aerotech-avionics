import { apiRequest } from './api'

export const dashboardService = {
  resumen() {
    return apiRequest('/dashboard/resumen')
  },
}
