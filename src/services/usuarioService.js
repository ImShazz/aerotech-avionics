import { apiRequest, construirQuery } from './api'

export const usuarioService = {
  listar({ q = '', rol = '', page = 0, size = 100 } = {}) {
    return apiRequest(`/cuentas/usuarios${construirQuery({ q, rol, page, size })}`)
  },

  obtener(id) {
    return apiRequest(`/cuentas/usuarios/${id}`)
  },

  crear(datos) {
    return apiRequest('/cuentas/usuarios', { method: 'POST', body: datos })
  },

  actualizar(id, datos) {
    return apiRequest(`/cuentas/usuarios/${id}`, { method: 'PUT', body: datos })
  },

  desactivar(id) {
    return apiRequest(`/cuentas/usuarios/${id}`, { method: 'DELETE' })
  },
}
