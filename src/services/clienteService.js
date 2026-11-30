import { apiRequest, construirQuery } from './api'

export const clienteService = {
  listar({ q = '', estado = '', page = 0, size = 100 } = {}) {
    return apiRequest(`/clientes${construirQuery({ q, estado, page, size })}`)
  },

  obtener(id) {
    return apiRequest(`/clientes/${id}`)
  },

  crear(datos) {
    return apiRequest('/clientes', { method: 'POST', body: datos })
  },

  actualizar(id, datos) {
    return apiRequest(`/clientes/${id}`, { method: 'PUT', body: datos })
  },

  eliminar(id) {
    return apiRequest(`/clientes/${id}`, { method: 'DELETE' })
  },
}
