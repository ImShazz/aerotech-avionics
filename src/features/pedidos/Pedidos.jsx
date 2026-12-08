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
  ESTADOS_DEVOLUCION,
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
  const [editandoId, setEditandoId] = useState(null)
  const [editObs, setEditObs] = useState('')
  const [editItems, setEditItems] = useState([])
  const [devoluciones, setDevoluciones] = useState([])

  function cargar() {
    setCargando(true)
    setError('')
    const espera = setTimeout(() => {
      pedidoService
        .listar({ q: busqueda.trim(), estado, page: pagina, size: TAMANIO_PAGINA })
        .then((data) => {
          setPedidos(data.contenido ?? [])
          setTotalPaginas(data.totalPaginas ?? 0)
          setTotal(data.totalElementos ?? 0)
        })
        .catch((excepcion) => setError(excepcion?.message || 'No fue posible cargar los pedidos.'))
        .finally(() => setCargando(false))
    }, 250)
    return () => clearTimeout(espera)
  }

  function cargarDevoluciones() {
    pedidoService.listarDevoluciones({ page: 0, size: 50 })
      .then((d) => setDevoluciones(d.contenido ?? []))
      .catch(() => {})
  }

  useEffect(() => {
    let activo = true
    setCargando(true)
    setError('')
    const espera = setTimeout(() => {
      pedidoService
        .listar({ q: busqueda.trim(), estado, page: pagina, size: TAMANIO_PAGINA })
        .then((data) => {
          if (!activo) return
          setPedidos(data.contenido ?? [])
          setTotalPaginas(data.totalPaginas ?? 0)
          setTotal(data.totalElementos ?? 0)
        })
        .catch((excepcion) => { if (activo) setError(excepcion?.message || 'No fue posible cargar los pedidos.') })
        .finally(() => { if (activo) setCargando(false) })
    }, 250)
    return () => { activo = false; clearTimeout(espera) }
  }, [busqueda, estado, pagina])

  useEffect(() => { cargarDevoluciones() }, [])

  function recargar() { setMensaje(''); cargar(); cargarDevoluciones() }

  async function ejecutarCambio(pedido, transicion) {
    setError(''); setMensaje('')
    let motivo
    if (transicion.estado === 'RECHAZADO' || transicion.estado === 'CANCELADO') {
      const respuesta = window.prompt(`Indica el motivo para ${transicion.etiqueta.toLowerCase()} la orden ${pedido.numeroOrden} (opcional):`, '')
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
      const actualizado = await pedidoService.cambiarEstado(pedido.id, transicion.estado, motivo)
      setPedidos((actuales) => actuales.map((item) => (item.id === pedido.id ? actualizado : item)))
      setMensaje(`Orden ${pedido.numeroOrden}: ahora está en estado ${etiquetaDe(ESTADOS_PEDIDO, actualizado.estado)}.`)
    } catch (excepcion) {
      setError(excepcion?.message || 'No fue posible actualizar el estado del pedido.')
    } finally { setAccionando(null) }
  }

  function accionesDe(pedido) {
    if (!esInterno) {
      const acciones = []
      if (pedido.estado === 'PENDIENTE') {
        acciones.push({ tipo: 'estado', estado: 'CANCELADO', etiqueta: 'Cancelar pedido', clase: 'btn-outline-danger' })
        acciones.push({ tipo: 'editar', etiqueta: 'Editar (PUT)', clase: 'btn-outline-primary' })
        acciones.push({ tipo: 'eliminar', etiqueta: 'Eliminar (DELETE)', clase: 'btn-outline-danger' })
      }
      if (pedido.estado === 'ENTREGADO' || pedido.estado === 'ENVIADO') {
        acciones.push({ tipo: 'devolucion', etiqueta: 'Solicitar devolución', clase: 'btn-outline-warning' })
      }
      return acciones
    }
    return (TRANSICIONES[pedido.estado] ?? []).map((t) => ({ ...t, tipo: 'estado' }))
  }

  async function solicitarDevolucion(pedido) {
    const motivo = window.prompt(`Motivo de devolución para ${pedido.numeroOrden}:`, '')
    if (motivo === null) return
    if (!motivo.trim()) { setError('Debes indicar un motivo de devolución.'); return }
    setAccionando(pedido.id); setError(''); setMensaje('')
    try {
      await pedidoService.solicitarDevolucion(pedido.id, motivo.trim())
      setMensaje(`Devolución solicitada para ${pedido.numeroOrden}.`)
      cargarDevoluciones()
    } catch (e) { setError(e?.message || 'No fue posible solicitar la devolución.') }
    finally { setAccionando(null) }
  }

  async function eliminarPedido(pedido) {
    if (!window.confirm(`¿Eliminar el pedido ${pedido.numeroOrden}? Solo es posible si está PENDIENTE.`)) return
    setAccionando(pedido.id); setError(''); setMensaje('')
    try {
      await pedidoService.eliminar(pedido.id)
      setMensaje(`Pedido ${pedido.numeroOrden} eliminado.`)
      cargar()
    } catch (e) { setError(e?.message || 'No fue posible eliminar el pedido.') }
    finally { setAccionando(null) }
  }

  function iniciarEdicion(pedido) {
    setAbierto(pedido.id)
    setEditandoId(pedido.id)
    setEditObs(pedido.observaciones || '')
    setEditItems((pedido.detalles || []).map((d) => ({ componenteId: d.componenteId, nombre: d.nombre, codigo: d.codigo, cantidad: d.cantidad })))
    setError(''); setMensaje('')
  }

  function cambiarCantidadItem(componenteId, cantidad) {
    setEditItems((items) => items.map((it) => it.componenteId === componenteId ? { ...it, cantidad: Math.max(1, Number(cantidad) || 1) } : it))
  }

  async function guardarEdicion(pedido) {
    setAccionando(pedido.id); setError(''); setMensaje('')
    try {
      const actualizado = await pedidoService.actualizar(pedido.id, {
        observaciones: editObs,
        items: editItems.map((i) => ({ componenteId: i.componenteId, cantidad: Number(i.cantidad) })),
      })
      setPedidos((actuales) => actuales.map((item) => (item.id === pedido.id ? actualizado : item)))
      setEditandoId(null)
      setMensaje(`Pedido ${pedido.numeroOrden} actualizado (PUT).`)
    } catch (e) { setError(e?.message || 'No fue posible actualizar el pedido.') }
    finally { setAccionando(null) }
  }

  async function resolverDevolucion(dev, nuevoEstado) {
    const observacion = window.prompt(`Observación para ${nuevoEstado.toLowerCase()} devolución #${dev.id} (opcional):`, '') ?? ''
    if (observacion === null) return
    setError(''); setMensaje('')
    try {
      await pedidoService.resolverDevolucion(dev.id, { estado: nuevoEstado, observacion })
      setMensaje(`Devolución #${dev.id} marcada como ${nuevoEstado}.`)
      cargar(); cargarDevoluciones()
    } catch (e) { setError(e?.message || 'No fue posible resolver la devolución.') }
  }

  function ejecutarAccion(pedido, accion) {
    if (accion.tipo === 'estado') return ejecutarCambio(pedido, accion)
    if (accion.tipo === 'devolucion') return solicitarDevolucion(pedido)
    if (accion.tipo === 'eliminar') return eliminarPedido(pedido)
    if (accion.tipo === 'editar') return iniciarEdicion(pedido)
  }

  return (
    <main className="container py-5 pedidos-page">
      <div className="d-flex flex-wrap justify-content-between align-items-start gap-3 mb-4">
        <div>
          <h1 className="h2 mb-1">Órdenes de compra / ventas</h1>
          <p className="text-secondary mb-0">
            {esInterno
              ? 'Revisa, aprueba, despacha ventas y gestiona devoluciones.'
              : 'Revisa el estado de tus órdenes, edita pendientes o solicita devoluciones.'}
          </p>
        </div>
        <div className="d-flex gap-2">
          <button type="button" className="btn btn-outline-secondary" onClick={recargar}>
            <RefreshCw size={16} aria-hidden="true" /> Actualizar
          </button>
          <Link to="/catalogo" className="btn btn-primary">
            <PackageSearch size={16} aria-hidden="true" /> Nueva venta/pedido
          </Link>
        </div>
      </div>

      <div className="card mb-4">
        <div className="card-body">
          <div className="row g-3 align-items-end">
            <div className="col-12 col-md-6">
              <label htmlFor="pedido-busqueda" className="form-label">Buscar por número de orden</label>
              <input id="pedido-busqueda" type="search" className="form-control" value={busqueda}
                onChange={(e) => { setBusqueda(e.target.value); setPagina(0) }} placeholder="PO-2026-0001" />
            </div>
            <div className="col-12 col-md-4">
              <label htmlFor="pedido-estado" className="form-label">Estado</label>
              <select id="pedido-estado" className="form-select" value={estado}
                onChange={(e) => { setEstado(e.target.value); setPagina(0) }}>
                <option value="">Todos</option>
                {ESTADOS_PEDIDO.map((op) => <option key={op.valor} value={op.valor}>{op.etiqueta}</option>)}
              </select>
            </div>
            <div className="col-12 col-md-2 text-md-end">
              <span className="text-secondary small">{total} resultado(s)</span>
            </div>
          </div>
        </div>
      </div>

      {mensaje && <div className="alert alert-success" role="status">{mensaje}</div>}
      {error && <div className="alert alert-danger" role="alert">{error}</div>}

      {cargando ? (
        <div className="text-center py-5 text-secondary" aria-live="polite">
          <LoaderCircle size={28} className="spin mb-2" aria-hidden="true" />
          <p className="mb-0">Cargando pedidos...</p>
        </div>
      ) : pedidos.length === 0 ? (
        <div className="pedidos-vacio card">
          <div className="card-body text-center py-5">
            <ClipboardList size={36} className="mb-3 text-secondary" aria-hidden="true" />
            <h2 className="h5">No hay pedidos para mostrar</h2>
            <p className="text-secondary mb-3">Cuando generes una orden de compra desde el carrito, aparecerá aquí.</p>
            <Link to="/catalogo" className="btn btn-primary">Ir al catálogo</Link>
          </div>
        </div>
      ) : (
        <div className="pedidos-lista">
          {pedidos.map((pedido) => {
            const acciones = accionesDe(pedido)
            const estaAbierto = abierto === pedido.id
            const estaEditando = editandoId === pedido.id
            return (
              <article className="card pedido-tarjeta" key={pedido.id}>
                <div className="card-body">
                  <div className="pedido-cabecera">
                    <div>
                      <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                        <h2 className="h5 mb-0">{pedido.numeroOrden}</h2>
                        <EstadoBadge valor={pedido.estado} lista={ESTADOS_PEDIDO} />
                      </div>
                      <p className="text-secondary mb-1">{pedido.clienteNombre} · {pedido.cantidadItems} unidad(es)</p>
                      <small className="text-secondary">Creada el {formatearFechaHora(pedido.fechaCreacion)} por {pedido.creadoPor}</small>
                    </div>
                    <div className="pedido-monto text-end">
                      <span className="d-block text-secondary small">Total con IVA</span>
                      <strong>{formatearMoneda(pedido.total)}</strong>
                    </div>
                  </div>

                  {pedido.observaciones && <p className="pedido-observaciones">{pedido.observaciones}</p>}

                  <div className="pedido-acciones">
                    <button type="button" className="btn btn-sm btn-outline-secondary"
                      onClick={() => { setAbierto(estaAbierto ? null : pedido.id); if (estaAbierto) setEditandoId(null) }} aria-expanded={estaAbierto}>
                      {estaAbierto ? <ChevronUp size={15} aria-hidden="true" /> : <ChevronDown size={15} aria-hidden="true" />}
                      {estaAbierto ? 'Ocultar detalle' : 'Ver detalle'}
                    </button>
                    {acciones.map((accion) => (
                      <button key={accion.etiqueta} type="button" className={`btn btn-sm ${accion.clase}`}
                        disabled={accionando === pedido.id} onClick={() => ejecutarAccion(pedido, accion)}>
                        {accionando === pedido.id ? 'Procesando...' : accion.etiqueta}
                      </button>
                    ))}
                  </div>

                  {estaAbierto && (
                    <div className="pedido-detalle">
                      <div className="table-responsive">
                        <table className="table table-sm align-middle mb-3">
                          <thead>
                            <tr>
                              <th>Código</th><th>Componente</th><th className="text-center">Cantidad</th>
                              <th className="text-end">Precio unitario</th><th className="text-end">Subtotal</th>
                            </tr>
                          </thead>
                          <tbody>
                            {(estaEditando ? editItems : pedido.detalles || []).map((detalle) => (
                              <tr key={detalle.componenteId}>
                                <td><code>{detalle.codigo}</code></td>
                                <td>{detalle.nombre}</td>
                                <td className="text-center">
                                  {estaEditando ? (
                                    <input type="number" min="1" className="form-control form-control-sm" style={{maxWidth:90, margin:'0 auto'}}
                                      value={detalle.cantidad} onChange={(e) => cambiarCantidadItem(detalle.componenteId, e.target.value)} />
                                  ) : detalle.cantidad}
                                </td>
                                <td className="text-end">{formatearMoneda(detalle.precioUnitario ?? pedido.detalles?.find(d=>d.componenteId===detalle.componenteId)?.precioUnitario)}</td>
                                <td className="text-end">{formatearMoneda(detalle.subtotal ?? (Number(detalle.cantidad) * Number(pedido.detalles?.find(d=>d.componenteId===detalle.componenteId)?.precioUnitario || 0)))}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      {estaEditando && (
                        <div className="mb-3">
                          <label className="form-label">Observaciones</label>
                          <textarea className="form-control" rows="2" value={editObs} onChange={(e) => setEditObs(e.target.value)} />
                          <div className="d-flex gap-2 mt-2">
                            <button type="button" className="btn btn-sm btn-primary" disabled={accionando === pedido.id} onClick={() => guardarEdicion(pedido)}>Guardar cambios (PUT)</button>
                            <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setEditandoId(null)}>Cancelar edición</button>
                          </div>
                        </div>
                      )}

                      <dl className="pedido-totales">
                        <dt>Subtotal</dt><dd>{formatearMoneda(pedido.subtotal)}</dd>
                        <dt>IVA 19%</dt><dd>{formatearMoneda(pedido.impuesto)}</dd>
                        <dt>Total</dt><dd>{formatearMoneda(pedido.total)}</dd>
                      </dl>
                    </div>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      )}

      <Paginacion pagina={pagina} totalPaginas={totalPaginas} onCambiar={setPagina} />

      <section className="mt-5">
        <h2 className="h4 mb-3">Devoluciones</h2>
        <p className="text-secondary">El cliente puede solicitar una devolución y el equipo interno la aprueba o rechaza.</p>
        {devoluciones.length === 0 ? (
          <div className="alert alert-light border">No hay devoluciones registradas.</div>
        ) : (
          <div className="table-responsive card">
            <table className="table table-sm align-middle mb-0">
              <thead><tr><th>ID</th><th>Orden</th><th>Cliente</th><th>Motivo</th><th>Estado</th><th>Fecha</th>{esInterno && <th>Acción</th>}</tr></thead>
              <tbody>
                {devoluciones.map((d) => (
                  <tr key={d.id}>
                    <td>#{d.id}</td>
                    <td>{d.numeroOrden}</td>
                    <td>{d.empresa}</td>
                    <td>{d.motivo}</td>
                    <td><EstadoBadge valor={d.estado} lista={ESTADOS_DEVOLUCION} /></td>
                    <td>{formatearFechaHora(d.fechaSolicitud)}</td>
                    {esInterno && (
                      <td>
                        {d.estado === 'SOLICITADA' ? (
                          <div className="d-flex gap-2">
                            <button className="btn btn-sm btn-outline-success" onClick={() => resolverDevolucion(d, 'APROBADA')}>Aprobar</button>
                            <button className="btn btn-sm btn-outline-danger" onClick={() => resolverDevolucion(d, 'RECHAZADA')}>Rechazar</button>
                          </div>
                        ) : <span className="text-secondary small">{d.observacionResolucion || '—'}</span>}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  )
}

export default Pedidos
