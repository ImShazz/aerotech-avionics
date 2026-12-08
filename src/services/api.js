const API_URL = (import.meta.env.VITE_API_URL || '/api/tienda').replace(/\/$/, '')

let accessToken = null
let refreshHandler = null
let unauthorizedHandler = null

export class ApiError extends Error {
  constructor(mensaje, status, data) {
    super(mensaje)
    this.name = 'ApiError'
    this.status = status
    this.data = data
  }
}

export function configurarApi({ onRefresh, onUnauthorized } = {}) {
  if (onRefresh !== undefined) refreshHandler = onRefresh
  if (onUnauthorized !== undefined) unauthorizedHandler = onUnauthorized
}

export function setAccessToken(token) {
  accessToken = token
}

export function getAccessToken() {
  return accessToken
}

/**
 * Cliente HTTP unico del frontend.
 * - Adjunta el access token JWT en memoria (nunca en localStorage).
 * - Ante un 401 intenta renovar la sesion una sola vez y reintenta.
 * - Traduce los errores ProblemDetail del backend a ApiError.
 */
export async function apiRequest(path, options = {}) {
  const {
    method = 'GET',
    body,
    headers = {},
    auth = true,
    retry = true,
    signal,
  } = options

  const headersFinales = { Accept: 'application/json', ...headers }
  const esFormData = body instanceof FormData

  if (body !== undefined && !esFormData) {
    headersFinales['Content-Type'] = 'application/json'
  }

  if (auth && accessToken) {
    headersFinales.Authorization = `Bearer ${accessToken}`
  }

  let response

  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers: headersFinales,
      credentials: 'include',
      signal,
      body:
        body === undefined
          ? undefined
          : esFormData
            ? body
            : JSON.stringify(body),
    })
  } catch (error) {
    if (error.name === 'AbortError') throw error
    throw new ApiError(
      'No se pudo conectar con el servidor. Verifica que el backend este en linea.',
      0,
      null
    )
  }

  if (response.status === 401 && auth && retry && refreshHandler) {
    const renovada = await refreshHandler()
    if (renovada) {
      return apiRequest(path, { ...options, retry: false })
    }
  }

  if (response.status === 204) {
    return null
  }

  const data = await leerCuerpo(response)

  if (!response.ok) {
    if (response.status === 401 && unauthorizedHandler) {
      unauthorizedHandler()
    }
    throw new ApiError(mensajeDeError(data, response.status), response.status, data)
  }

  return data
}

export function construirQuery(parametros = {}) {
  const query = new URLSearchParams()

  Object.entries(parametros).forEach(([clave, valor]) => {
    if (valor !== undefined && valor !== null && valor !== '') {
      query.set(clave, String(valor))
    }
  })

  const texto = query.toString()
  return texto ? `?${texto}` : ''
}

async function leerCuerpo(response) {
  const tipo = response.headers.get('content-type') || ''
  if (tipo.includes('application/json') || tipo.includes('+json')) {
    try {
      return await response.json()
    } catch {
      return null
    }
  }
  return response.text().catch(() => null)
}

function mensajeDeError(data, status) {
  if (data && typeof data === 'object') {
    if (data.detail) return data.detail
    if (data.errors) {
      return Object.values(data.errors).join(' ')
    }
    if (data.message) return data.message
  }

  if (status === 403) return 'No tienes permisos para realizar esta accion.'
  if (status === 404) return 'El recurso solicitado no existe.'
  if (status >= 500) return 'El servidor presento un error. Intenta nuevamente.'

  return 'Ocurrio un error al procesar la solicitud.'
}
