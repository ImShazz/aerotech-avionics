import { apiRequest, construirQuery } from './api'

export const proyectoService = {
  listar({ q = '', clienteId = '', estado = '', page = 0, size = 100 } = {}) {
    return apiRequest(
      `/proyectos${construirQuery({ q, clienteId, estado, page, size })}`
    )
  },

  obtener(id) {
    return apiRequest(`/proyectos/${id}`)
  },

  crear(datos) {
    return apiRequest('/proyectos', { method: 'POST', body: datos })
  },

  actualizar(id, datos) {
    return apiRequest(`/proyectos/${id}`, { method: 'PUT', body: datos })
  },

  eliminar(id) {
    return apiRequest(`/proyectos/${id}`, { method: 'DELETE' })
  },
}
