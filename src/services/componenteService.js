import { apiRequest, construirQuery } from './api'

export const componenteService = {
  listar({ q = '', categoria = '', estado = '', page = 0, size = 100 } = {}) {
    return apiRequest(
      `/catalogo/componentes${construirQuery({ q, categoria, estado, page, size })}`
    )
  },

  obtener(id) {
    return apiRequest(`/catalogo/componentes/${id}`)
  },

  crear(datos) {
    return apiRequest('/catalogo/componentes', { method: 'POST', body: datos })
  },

  actualizar(id, datos) {
    return apiRequest(`/catalogo/componentes/${id}`, { method: 'PUT', body: datos })
  },

  eliminar(id) {
    return apiRequest(`/catalogo/componentes/${id}`, { method: 'DELETE' })
  },
}
