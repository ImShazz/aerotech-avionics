import { apiRequest } from './api'

export const authService = {
  login(email, password) {
    return apiRequest('/sesion/login', {
      method: 'POST',
      body: { email, password },
      auth: false,
      retry: false,
    })
  },

  refresh() {
    return apiRequest('/sesion/refresh', {
      method: 'POST',
      auth: false,
      retry: false,
    })
  },

  logout() {
    return apiRequest('/sesion/logout', {
      method: 'POST',
      auth: false,
      retry: false,
    })
  },

  me() {
    return apiRequest('/sesion/me', { retry: false })
  },
}
