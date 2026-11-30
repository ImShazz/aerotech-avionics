import { apiRequest, construirQuery } from './api'

export const pedidoService = {
  listar({ q = '', estado = '', clienteId = '', page = 0, size = 100 } = {}) {
    return apiRequest(
      `/pedidos${construirQuery({ q, estado, clienteId, page, size })}`
    )
  },

  obtener(id) {
    return apiRequest(`/pedidos/${id}`)
  },

  crear({ clienteId, observaciones, items }) {
    return apiRequest('/pedidos', {
      method: 'POST',
      body: { clienteId, observaciones, items },
    })
  },

  cambiarEstado(id, estado, motivo) {
    return apiRequest(`/pedidos/${id}/estado`, {
      method: 'PATCH',
      body: { estado, motivo },
    })
  },
}
