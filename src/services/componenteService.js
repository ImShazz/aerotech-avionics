import { apiRequest, construirQuery } from './api'

export const componenteService = {
  listar({ q = '', categoria = '', estado = '', page = 0, size = 100 } = {}) {
    return apiRequest(
      `/componentes${construirQuery({ q, categoria, estado, page, size })}`
    )
  },

  obtener(id) {
    return apiRequest(`/componentes/${id}`)
  },

  crear(datos) {
    return apiRequest('/componentes', { method: 'POST', body: datos })
  },

  actualizar(id, datos) {
    return apiRequest(`/componentes/${id}`, { method: 'PUT', body: datos })
  },

  eliminar(id) {
    return apiRequest(`/componentes/${id}`, { method: 'DELETE' })
  },
}
