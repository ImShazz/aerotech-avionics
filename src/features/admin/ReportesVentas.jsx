import { useEffect, useState } from 'react'
import { pedidoService } from '../../services/pedidoService'
import { formatearMoneda } from '../comunes/constantes'

function ReportesVentas() {
  const [reporte, setReporte] = useState(null)
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(true)

  useEffect(() => {
    pedidoService.reporteVentas()
      .then(setReporte)
      .catch((e) => setError(e?.message || 'No fue posible cargar el reporte.'))
      .finally(() => setCargando(false))
  }, [])

  if (cargando) return <main className="container py-5"><p>Cargando reporte...</p></main>
  if (error) return <main className="container py-5"><div className="alert alert-danger">{error}</div></main>

  const cards = [
    { label: 'Total pedidos', value: reporte.totalPedidos },
    { label: 'Pedidos entregados', value: reporte.pedidosEntregados },
    { label: 'Pedidos pendientes', value: reporte.pedidosPendientes },
    { label: 'Pedidos cancelados', value: reporte.pedidosCancelados },
    { label: 'Pedidos devueltos', value: reporte.pedidosDevueltos },
    { label: 'Total vendido', value: formatearMoneda(reporte.totalVendido) },
    { label: 'Total devuelto', value: formatearMoneda(reporte.totalDevuelto) },
  ]

  return (
    <main className="container py-5">
      <h1 className="h2 mb-2">Reporte de ventas</h1>
      <p className="text-secondary mb-4">Resumen comercial de pedidos, ventas y devoluciones (datos desde la API / gateway).</p>
      <div className="row g-3">
        {cards.map((c) => (
          <div className="col-12 col-md-4 col-lg-3" key={c.label}>
            <div className="card h-100">
              <div className="card-body">
                <div className="text-secondary small">{c.label}</div>
                <div className="fs-4 fw-semibold">{c.value}</div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </main>
  )
}

export default ReportesVentas
