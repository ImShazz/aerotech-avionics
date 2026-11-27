import { apiRequest, setAccessToken } from './api'

const API_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '')

let refreshPromise = null

/**
 * Refresh token: vive en una cookie HttpOnly emitida por Spring.
 * El access token se mantiene solo en memoria, por lo que una recarga
 * de pagina dispara authService.refresh() para reconstruir la sesion.
 */
async function ejecutarRefresh() {
  try {
    const respuesta = await fetch(`${API_URL}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
      headers: { Accept: 'application/json' },
    })

    if (!respuesta.ok) {
      setAccessToken(null)
      return null
    }

    const data = await respuesta.json()
    setAccessToken(data.accessToken)
    return data
  } catch {
    setAccessToken(null)
    return null
  }
}

export const authService = {
  async login(email, password) {
    const data = await apiRequest('/auth/login', {
      method: 'POST',
      body: { email, password },
      auth: false,
      retry: false,
    })

    setAccessToken(data.accessToken)
    return data
  },

  /**
   * Single-flight: si dos componentes piden refrescar a la vez (por ejemplo
   * React StrictMode al montar), comparten la misma promesa para no rotar
   * el token dos veces y activar la deteccion de reutilizacion.
   */
  refresh() {
    if (!refreshPromise) {
      refreshPromise = ejecutarRefresh().finally(() => {
        refreshPromise = null
      })
    }
    return refreshPromise
  },

  async me() {
    return apiRequest('/auth/me')
  },

  async logout() {
    try {
      await apiRequest('/auth/logout', {
        method: 'POST',
        auth: false,
        retry: false,
      })
    } finally {
      setAccessToken(null)
    }
  },
}
