import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import {
  ChevronDown,
  ChevronUp,
  ClipboardList,
  LoaderCircle,
  PackageSearch,
  RefreshCw,
} from 'lucide-react'

import { useAuth } from '../auth/AuthContext'
import { pedidoService } from '../../services/pedidoService'
import {
  ESTADOS_PEDIDO,
  formatearFechaHora,
  formatearMoneda,
  etiquetaDe,
} from '../comunes/constantes'
import { EstadoBadge } from '../comunes/EstadoBadge'
import { Paginacion } from '../comunes/Paginacion'
import './Pedidos.css'

const TRANSICIONES = {
  PENDIENTE: [
    { estado: 'APROBADO', etiqueta: 'Aprobar', clase: 'btn-success' },
    { estado: 'RECHAZADO', etiqueta: 'Rechazar', clase: 'btn-outline-danger' },
    { estado: 'CANCELADO', etiqueta: 'Cancelar', clase: 'btn-outline-secondary' },
  ],
  APROBADO: [
    { estado: 'ENVIADO', etiqueta: 'Marcar enviado', clase: 'btn-primary' },
    { estado: 'CANCELADO', etiqueta: 'Cancelar', clase: 'btn-outline-danger' },
  ],
  ENVIADO: [
    { estado: 'ENTREGADO', etiqueta: 'Marcar entregado', clase: 'btn-success' },
  ],
}

const TAMANIO_PAGINA = 8

function Pedidos() {
  const { usuario, esInterno } = useAuth()

  const [pedidos, setPedidos] = useState([])
  const [pagina, setPagina] = useState(0)
  const [totalPaginas, setTotalPaginas] = useState(0)
  const [total, setTotal] = useState(0)
  const [busqueda, setBusqueda] = useState('')
  const [estado, setEstado] = useState('')
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [abierto, setAbierto] = useState(null)
  const [accionando, setAccionando] = useState(null)

  function cargar() {
    setCargando(true)
    setError('')

    const espera = setTimeout(() => {
      pedidoService
        .listar({
          q: busqueda.trim(),
          estado,
          page: pagina,
          size: TAMANIO_PAGINA,
        })
        .then((data) => {
          setPedidos(data.contenido ?? [])
          setTotalPaginas(data.totalPaginas ?? 0)
          setTotal(data.totalElementos ?? 0)
        })
        .catch((excepcion) => {
          setError(excepcion?.message || 'No fue posible cargar los pedidos.')
        })
        .finally(() => setCargando(false))
    }, 250)

    return () => clearTimeout(espera)
  }

  useEffect(() => {
    let activo = true
    setCargando(true)
    setError('')

    const espera = setTimeout(() => {
      pedidoService
        .listar({
          q: busqueda.trim(),
          estado,
          page: pagina,
          size: TAMANIO_PAGINA,
        })
        .then((data) => {
          if (!activo) return
          setPedidos(data.contenido ?? [])
          setTotalPaginas(data.totalPaginas ?? 0)
          setTotal(data.totalElementos ?? 0)
        })
        .catch((excepcion) => {
          if (activo) {
            setError(excepcion?.message || 'No fue posible cargar los pedidos.')
          }
        })
        .finally(() => {
          if (activo) setCargando(false)
        })
    }, 250)

    return () => {
      activo = false
      clearTimeout(espera)
    }
  }, [busqueda, estado, pagina])

  async function ejecutarCambio(pedido, transicion) {
    setError('')
    setMensaje('')

    let motivo

    if (transicion.estado === 'RECHAZADO' || transicion.estado === 'CANCELADO') {
      const respuesta = window.prompt(
        `Indica el motivo para ${transicion.etiqueta.toLowerCase()} la orden ${pedido.numeroOrden} (opcional):`,
        ''
      )
      if (respuesta === null) return
      motivo = respuesta.trim() || undefined
    }

    const confirmado = window.confirm(
      transicion.estado === 'APROBADO'
        ? `¿Aprobar la orden ${pedido.numeroOrden}? Se descontará el stock reservado.`
        : `¿Confirmas cambiar la orden ${pedido.numeroOrden} a estado ${etiquetaDe(ESTADOS_PEDIDO, transicion.estado)}?`
    )

    if (!confirmado) return

    setAccionando(pedido.id)

    try {
      const actualizado = await pedidoService.cambiarEstado(
        pedido.id,
        transicion.estado,
        motivo
      )

      setPedidos((actuales) =>
        actuales.map((item) => (item.id === pedido.id ? actualizado : item))
      )
      setMensaje(
        `Orden ${pedido.numeroOrden}: ahora está en estado ${etiquetaDe(
          ESTADOS_PEDIDO,
          actualizado.estado
        )}.`
      )
    } catch (excepcion) {
      setError(
        excepcion?.message || 'No fue posible actualizar el estado del pedido.'
      )
    } finally {
      setAccionando(null)
    }
  }

  function accionesDe(pedido) {
    if (!esInterno) {
      return pedido.estado === 'PENDIENTE'
        ? [
            {
              estado: 'CANCELADO',
              etiqueta: 'Cancelar pedido',
              clase: 'btn-outline-danger',
            },
          ]
        : []
    }
    return TRANSICIONES[pedido.estado] ?? []
  }

  function recargar() {
    setMensaje('')
    setPagina(0)
    cargar()
  }

  return (
    <main className="container py-5 pedidos-page">
      <div className="d-flex flex-wrap justify-content-between align-items-start gap-3 mb-4">
        <div>
          <h1 className="h2 mb-1">Órdenes de compra</h1>
          <p className="text-secondary mb-0">
            {esInterno
              ? 'Revisa, aprueba y despacha las órdenes de tus clientes corporativos.'
              : 'Revisa el estado de las órdenes de compra de tu empresa.'}
          </p>
        </div>

        <div className="d-flex gap-2">
          <button type="button" className="btn btn-outline-secondary" onClick={recargar}>
            <RefreshCw size={16} aria-hidden="true" /> Actualizar
          </button>
          <Link to="/catalogo" className="btn btn-primary">
            <PackageSearch size={16} aria-hidden="true" /> Nuevo pedido
          </Link>
        </div>
      </div>

      <div className="card mb-4">
        <div className="card-body">
          <div className="row g-3 align-items-end">
            <div className="col-12 col-md-6">
              <label htmlFor="pedido-busqueda" className="form-label">
                Buscar por número de orden
              </label>
              <input
                id="pedido-busqueda"
                type="search"
                className="form-control"
                placeholder="Ej: PO-2026-0001"
                value={busqueda}
                onChange={(evento) => {
                  setBusqueda(evento.target.value)
                  setPagina(0)
                }}
              />
            </div>

            <div className="col-12 col-md-4">
              <label htmlFor="pedido-estado" className="form-label">
                Estado
              </label>
              <select
                id="pedido-estado"
                className="form-select"
                value={estado}
                onChange={(evento) => {
                  setEstado(evento.target.value)
                  setPagina(0)
                }}
              >
                <option value="">Todos los estados</option>
                {ESTADOS_PEDIDO.map((item) => (
                  <option key={item.valor} value={item.valor}>
                    {item.etiqueta}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-12 col-md-2 text-md-end">
              <span className="text-secondary small">{total} orden(es)</span>
            </div>
          </div>
        </div>
      </div>

      {mensaje && (
        <div className="alert alert-success" role="status">
          {mensaje}
        </div>
      )}

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      {cargando ? (
        <div className="text-center py-5" role="status">
          <LoaderCircle size={34} className="mb-2" aria-hidden="true" />
          <p className="text-secondary">Cargando órdenes...</p>
        </div>
      ) : pedidos.length === 0 ? (
        <div className="card">
          <div className="card-body text-center py-5">
            <ClipboardList size={40} className="text-secondary mb-3" aria-hidden="true" />
            <p className="text-secondary mb-0">
              No hay órdenes que coincidan con los filtros.
            </p>
          </div>
        </div>
      ) : (
        <div className="pedidos-lista">
          {pedidos.map((pedido) => {
            const acciones = accionesDe(pedido)
            const estaAbierto = abierto === pedido.id

            return (
              <article className="card pedido-tarjeta" key={pedido.id}>
                <div className="card-body">
                  <div className="pedido-cabecera">
                    <div>
                      <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                        <h2 className="h5 mb-0">{pedido.numeroOrden}</h2>
                        <EstadoBadge valor={pedido.estado} lista={ESTADOS_PEDIDO} />
                      </div>
                      <p className="text-secondary mb-1">
                        {pedido.clienteNombre} · {pedido.cantidadItems} unidad(es)
                      </p>
                      <small className="text-secondary">
                        Creada el {formatearFechaHora(pedido.fechaCreacion)} por{' '}
                        {pedido.creadoPor}
                      </small>
                    </div>

                    <div className="pedido-monto text-end">
                      <span className="d-block text-secondary small">Total con IVA</span>
                      <strong>{formatearMoneda(pedido.total)}</strong>
                    </div>
                  </div>

                  {pedido.observaciones && (
                    <p className="pedido-observaciones">{pedido.observaciones}</p>
                  )}

                  <div className="pedido-acciones">
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-secondary"
                      onClick={() => setAbierto(estaAbierto ? null : pedido.id)}
                      aria-expanded={estaAbierto}
                    >
                      {estaAbierto ? (
                        <ChevronUp size={15} aria-hidden="true" />
                      ) : (
                        <ChevronDown size={15} aria-hidden="true" />
                      )}
                      {estaAbierto ? 'Ocultar detalle' : 'Ver detalle'}
                    </button>

                    {acciones.map((transicion) => (
                      <button
                        key={transicion.estado}
                        type="button"
                        className={`btn btn-sm ${transicion.clase}`}
                        disabled={accionando === pedido.id}
                        onClick={() => ejecutarCambio(pedido, transicion)}
                      >
                        {accionando === pedido.id ? 'Procesando...' : transicion.etiqueta}
                      </button>
                    ))}
                  </div>

                  {estaAbierto && (
                    <div className="pedido-detalle">
                      <div className="table-responsive">
                        <table className="table table-sm align-middle mb-3">
                          <thead>
                            <tr>
                              <th>Código</th>
                              <th>Componente</th>
                              <th className="text-center">Cantidad</th>
                              <th className="text-end">Precio unitario</th>
                              <th className="text-end">Subtotal</th>
                            </tr>
                          </thead>
                          <tbody>
                            {pedido.detalles?.map((detalle) => (
                              <tr key={detalle.componenteId}>
                                <td>
                                  <code>{detalle.codigo}</code>
                                </td>
                                <td>{detalle.nombre}</td>
                                <td className="text-center">{detalle.cantidad}</td>
                                <td className="text-end">
                                  {formatearMoneda(detalle.precioUnitario)}
                                </td>
                                <td className="text-end">
                                  {formatearMoneda(detalle.subtotal)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      <dl className="pedido-totales">
                        <dt>Subtotal</dt>
                        <dd>{formatearMoneda(pedido.subtotal)}</dd>
                        <dt>IVA 19%</dt>
                        <dd>{formatearMoneda(pedido.impuesto)}</dd>
                        <dt>Total</dt>
                        <dd>{formatearMoneda(pedido.total)}</dd>
                      </dl>
                    </div>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      )}

      <Paginacion
        pagina={pagina}
        totalPaginas={totalPaginas}
        onCambiar={setPagina}
      />
    </main>
  )
}

export default Pedidos
