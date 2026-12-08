import { apiRequest } from './api'

export const dashboardService = {
  resumen() {
    return apiRequest('/panel/resumen')
  },
}
