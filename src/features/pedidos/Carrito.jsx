import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import {
  ArrowLeft,
  CheckCircle2,
  LoaderCircle,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
} from 'lucide-react'

import { useAuth } from '../auth/AuthContext'
import { useCarrito } from '../catalogo/CarritoContext'
import { clienteService } from '../../services/clienteService'
import { pedidoService } from '../../services/pedidoService'
import { formatearMoneda } from '../comunes/constantes'
import { EstadoBadge } from '../comunes/EstadoBadge'
import { ESTADOS_PEDIDO } from '../comunes/constantes'
import './Carrito.css'

function Carrito() {
  const { usuario } = useAuth()
  const { items, subtotal, impuesto, total, cantidadTotal, cambiarCantidad, quitar, vaciar } =
    useCarrito()
  const navigate = useNavigate()

  const [clientes, setClientes] = useState([])
  const [clienteId, setClienteId] = useState('')
  const [observaciones, setObservaciones] = useState('')
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [pedidoCreado, setPedidoCreado] = useState(null)

  const esCliente = usuario?.rol === 'CLIENTE'

  useEffect(() => {
    if (!usuario || esCliente) return

    let activo = true

    clienteService
      .listar({ estado: 'ACTIVO', size: 100 })
      .then((data) => {
        if (!activo) return
        const lista = data.contenido ?? []
        setClientes(lista)
        if (lista.length > 0) setClienteId(String(lista[0].id))
      })
      .catch((excepcion) => {
        if (activo) {
          setError(excepcion?.message || 'No fue posible cargar las empresas clientes.')
        }
      })

    return () => {
      activo = false
    }
  }, [usuario, esCliente])

  async function generarOrden(evento) {
    evento.preventDefault()
    setError('')

    if (items.length === 0) {
      setError('Agrega al menos un componente al carrito.')
      return
    }

    if (!esCliente && !clienteId) {
      setError('Selecciona la empresa cliente que realizará la compra.')
      return
    }

    setEnviando(true)

    try {
      const pedido = await pedidoService.crear({
        clienteId: esCliente ? undefined : Number(clienteId),
        observaciones: observaciones.trim() || undefined,
        items: items.map((item) => ({
          componenteId: item.componente.id,
          cantidad: item.cantidad,
        })),
      })

      setPedidoCreado(pedido)
      vaciar()
    } catch (excepcion) {
      setError(
        excepcion?.message ||
          'No fue posible generar la orden de compra. Revisa el stock disponible.'
      )
    } finally {
      setEnviando(false)
    }
  }

  if (pedidoCreado) {
    return (
      <main className="container py-5">
        <div className="card carrito-exito mx-auto">
          <div className="card-body p-4 p-md-5 text-center">
            <CheckCircle2 size={52} className="text-success mb-3" aria-hidden="true" />
            <h1 className="h3">Orden de compra generada</h1>
            <p className="text-secondary">
              La orden <strong>{pedidoCreado.numeroOrden}</strong> quedó registrada en
              estado{' '}
              <EstadoBadge valor={pedidoCreado.estado} lista={ESTADOS_PEDIDO} /> y
              será revisada por el equipo comercial.
            </p>

            <dl className="row carrito-resumen-final justify-content-center">
              <dt className="col-6 text-start">Subtotal</dt>
              <dd className="col-6 text-end">{formatearMoneda(pedidoCreado.subtotal)}</dd>
              <dt className="col-6 text-start">IVA 19%</dt>
              <dd className="col-6 text-end">{formatearMoneda(pedidoCreado.impuesto)}</dd>
              <dt className="col-6 text-start fw-bold">Total</dt>
              <dd className="col-6 text-end fw-bold">
                {formatearMoneda(pedidoCreado.total)}
              </dd>
            </dl>

            <div className="d-flex flex-wrap gap-2 justify-content-center mt-4">
              <Link to="/pedidos" className="btn btn-primary">
                Ver mis pedidos
              </Link>
              <Link to="/catalogo" className="btn btn-outline-secondary">
                Seguir comprando
              </Link>
            </div>
          </div>
        </div>
      </main>
    )
  }

  if (items.length === 0) {
    return (
      <main className="container py-5">
        <div className="card carrito-vacio mx-auto">
          <div className="card-body p-5 text-center">
            <ShoppingBag size={46} className="text-secondary mb-3" aria-hidden="true" />
            <h1 className="h3">Tu carrito está vacío</h1>
            <p className="text-secondary">
              Explora el catálogo y agrega componentes para preparar una orden de compra.
            </p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => navigate('/catalogo')}
            >
              Ir al catálogo
            </button>
          </div>
        </div>
      </main>
    )
  }

  return (
    <main className="container py-5">
      <div className="d-flex align-items-center gap-2 mb-4">
        <Link to="/catalogo" className="btn btn-sm btn-outline-secondary">
          <ArrowLeft size={16} aria-hidden="true" /> Catálogo
        </Link>
        <h1 className="h3 mb-0">Preparar orden de compra</h1>
        <span className="badge bg-primary ms-auto">{cantidadTotal} unidad(es)</span>
      </div>

      <div className="row g-4">
        <div className="col-12 col-lg-8">
          <div className="card">
            <div className="table-responsive">
              <table className="table align-middle mb-0 carrito-tabla">
                <thead>
                  <tr>
                    <th scope="col">Componente</th>
                    <th scope="col" className="text-end">Precio</th>
                    <th scope="col" className="text-center">Cantidad</th>
                    <th scope="col" className="text-end">Subtotal</th>
                    <th scope="col"><span className="visually-hidden">Quitar</span></th>
                  </tr>
                </thead>
                <tbody>
                  {items.map(({ componente, cantidad }) => (
                    <tr key={componente.id}>
                      <td>
                        <strong>{componente.nombre}</strong>
                        <span className="d-block text-secondary small">
                          {componente.codigo} · Stock {componente.stock}
                        </span>
                      </td>
                      <td className="text-end">{formatearMoneda(componente.precio)}</td>
                      <td>
                        <div className="d-flex align-items-center justify-content-center gap-1">
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-secondary"
                            aria-label={`Quitar una unidad de ${componente.nombre}`}
                            onClick={() => cambiarCantidad(componente.id, cantidad - 1)}
                          >
                            <Minus size={14} />
                          </button>
                          <span className="carrito-cantidad">{cantidad}</span>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-secondary"
                            aria-label={`Agregar una unidad de ${componente.nombre}`}
                            disabled={cantidad >= componente.stock}
                            onClick={() => cambiarCantidad(componente.id, cantidad + 1)}
                          >
                            <Plus size={14} />
                          </button>
                        </div>
                      </td>
                      <td className="text-end fw-semibold">
                        {formatearMoneda(Number(componente.precio) * cantidad)}
                      </td>
                      <td className="text-end">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger"
                          aria-label={`Eliminar ${componente.nombre}`}
                          onClick={() => quitar(componente.id)}
                        >
                          <Trash2 size={15} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="col-12 col-lg-4">
          <form className="card carrito-resumen" onSubmit={generarOrden}>
            <div className="card-body">
              <h2 className="h5 mb-3">Datos de la orden</h2>

              {esCliente ? (
                <p className="small text-secondary">
                  Compra a nombre de <strong>{usuario.clienteNombre}</strong>. La
                  orden queda asociada automáticamente a tu empresa.
                </p>
              ) : (
                <div className="mb-3">
                  <label htmlFor="carrito-cliente" className="form-label">
                    Empresa cliente
                  </label>
                  <select
                    id="carrito-cliente"
                    className="form-select"
                    value={clienteId}
                    onChange={(evento) => setClienteId(evento.target.value)}
                  >
                    <option value="">Selecciona una empresa</option>
                    {clientes.map((cliente) => (
                      <option key={cliente.id} value={cliente.id}>
                        {cliente.empresa}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="mb-3">
                <label htmlFor="carrito-observaciones" className="form-label">
                  Observaciones (opcional)
                </label>
                <textarea
                  id="carrito-observaciones"
                  className="form-control"
                  rows={3}
                  maxLength={500}
                  placeholder="Requisitos de entrega, centro de costo, número de proyecto..."
                  value={observaciones}
                  onChange={(evento) => setObservaciones(evento.target.value)}
                />
              </div>

              <dl className="carrito-totales">
                <dt>Subtotal</dt>
                <dd>{formatearMoneda(subtotal)}</dd>
                <dt>IVA 19%</dt>
                <dd>{formatearMoneda(impuesto)}</dd>
                <dt className="carrito-total">Total</dt>
                <dd className="carrito-total">{formatearMoneda(total)}</dd>
              </dl>

              {error && (
                <div className="alert alert-danger py-2 small" role="alert">
                  {error}
                </div>
              )}

              <button type="submit" className="btn btn-primary w-100" disabled={enviando}>
                {enviando ? (
                  <>
                    <LoaderCircle size={17} className="me-2" aria-hidden="true" />
                    Generando orden...
                  </>
                ) : (
                  'Generar orden de compra'
                )}
              </button>

              <p className="carrito-nota">
                El servidor valida el stock y recalcula los totales al confirmar.
              </p>
            </div>
          </form>
        </div>
      </div>
    </main>
  )
}

export default Carrito
