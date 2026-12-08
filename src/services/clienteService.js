import { apiRequest, construirQuery } from './api'

export const clienteService = {
  listar({ q = '', estado = '', page = 0, size = 100 } = {}) {
    return apiRequest(`/cuentas/clientes${construirQuery({ q, estado, page, size })}`)
  },

  obtener(id) {
    return apiRequest(`/cuentas/clientes/${id}`)
  },

  crear(datos) {
    return apiRequest('/cuentas/clientes', { method: 'POST', body: datos })
  },

  actualizar(id, datos) {
    return apiRequest(`/cuentas/clientes/${id}`, { method: 'PUT', body: datos })
  },

  eliminar(id) {
    return apiRequest(`/cuentas/clientes/${id}`, { method: 'DELETE' })
  },
}
