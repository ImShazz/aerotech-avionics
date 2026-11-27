import { apiRequest, construirQuery } from './api'

export const usuarioService = {
  listar({ q = '', rol = '', page = 0, size = 100 } = {}) {
    return apiRequest(`/usuarios${construirQuery({ q, rol, page, size })}`)
  },

  obtener(id) {
    return apiRequest(`/usuarios/${id}`)
  },

  crear(datos) {
    return apiRequest('/usuarios', { method: 'POST', body: datos })
  },

  actualizar(id, datos) {
    return apiRequest(`/usuarios/${id}`, { method: 'PUT', body: datos })
  },

  desactivar(id) {
    return apiRequest(`/usuarios/${id}`, { method: 'DELETE' })
  },
}
