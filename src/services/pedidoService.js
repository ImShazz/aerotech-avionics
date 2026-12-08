import { apiRequest, construirQuery } from './api'

export const pedidoService = {
  listar({ q = '', estado = '', clienteId = '', page = 0, size = 100 } = {}) {
    return apiRequest(
      `/ventas/pedidos${construirQuery({ q, estado, clienteId, page, size })}`
    )
  },

  obtener(id) {
    return apiRequest(`/ventas/pedidos/${id}`)
  },

  crear({ clienteId, observaciones, items }) {
    return apiRequest('/ventas/pedidos', {
      method: 'POST',
      body: { clienteId, observaciones, items },
    })
  },

  actualizar(id, { clienteId, observaciones, items }) {
    return apiRequest(`/ventas/pedidos/${id}`, {
      method: 'PUT',
      body: { clienteId, observaciones, items },
    })
  },

  eliminar(id) {
    return apiRequest(`/ventas/pedidos/${id}`, { method: 'DELETE' })
  },

  cambiarEstado(id, estado, motivo) {
    return apiRequest(`/ventas/pedidos/${id}/estado`, {
      method: 'PATCH',
      body: { estado, motivo },
    })
  },

  solicitarDevolucion(id, motivo) {
    return apiRequest(`/ventas/pedidos/${id}/devoluciones`, {
      method: 'POST',
      body: { motivo },
    })
  },

  listarDevoluciones({ estado = '', page = 0, size = 100 } = {}) {
    return apiRequest(`/ventas/devoluciones${construirQuery({ estado, page, size })}`)
  },

  resolverDevolucion(id, { estado, observacion }) {
    return apiRequest(`/ventas/devoluciones/${id}/resolver`, {
      method: 'PATCH',
      body: { estado, observacion },
    })
  },

  reporteVentas() {
    return apiRequest('/reportes/ventas')
  },
}
