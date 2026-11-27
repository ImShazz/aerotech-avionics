import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import {
  AlertTriangle,
  ArrowUpRight,
  Boxes,
  Building2,
  ClipboardList,
  FolderKanban,
  ShoppingBag,
  TrendingUp,
  UserCog,
  Users,
} from 'lucide-react'

import { useAuth } from '../auth/AuthContext'
import { dashboardService } from '../../services/dashboardService'
import { formatearMoneda } from '../comunes/constantes'
import './Dashboard.css'

function Dashboard() {
  const { usuario } = useAuth()
  const esInterno = !usuario || usuario.rol !== 'CLIENTE'
  const esAdmin = usuario?.rol === 'ADMIN'

  const [resumen, setResumen] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!usuario) {
      setCargando(false)
      return undefined
    }

    let activo = true

    dashboardService
      .resumen()
      .then((data) => {
        if (activo) setResumen(data)
      })
      .catch((excepcion) => {
        if (activo) {
          setError(excepcion?.message || 'No fue posible cargar los indicadores.')
        }
      })
      .finally(() => {
        if (activo) setCargando(false)
      })

    return () => {
      activo = false
    }
  }, [usuario])

  const metricas = esInterno
    ? [
        {
          etiqueta: 'Clientes corporativos',
          valor: resumen?.clientes ?? '—',
          Icono: Building2,
          detalle: 'Empresas compradoras activas en el portal',
        },
        {
          etiqueta: 'Componentes en catálogo',
          valor: resumen?.componentes ?? '—',
          Icono: Boxes,
          detalle: 'SKUs de aviónica disponibles para venta',
        },
        {
          etiqueta: 'Stock crítico',
          valor: resumen?.stockCritico ?? '—',
          Icono: AlertTriangle,
          detalle: 'Componentes en o bajo el stock mínimo',
          alerta: true,
        },
        {
          etiqueta: 'Pedidos pendientes',
          valor: resumen?.pedidosPendientes ?? '—',
          Icono: ClipboardList,
          detalle: 'Órdenes esperando aprobación comercial',
        },
        {
          etiqueta: 'Ventas del mes',
          valor:
            resumen?.ventasMes != null ? formatearMoneda(resumen.ventasMes) : '—',
          Icono: TrendingUp,
          detalle: 'Órdenes aprobadas, enviadas o entregadas',
        },
        {
          etiqueta: 'Proyectos activos',
          valor: resumen?.proyectosActivos ?? '—',
          Icono: FolderKanban,
          detalle: 'Programas de integración en ejecución',
        },
      ]
    : [
        {
          etiqueta: 'Mis pedidos',
          valor: resumen?.misPedidos ?? '—',
          Icono: ShoppingBag,
          detalle: 'Órdenes de compra registradas por tu empresa',
        },
        {
          etiqueta: 'Total comprado',
          valor:
            resumen?.totalComprado != null
              ? formatearMoneda(resumen.totalComprado)
              : '—',
          Icono: TrendingUp,
          detalle: 'Monto acumulado en órdenes aprobadas o entregadas',
        },
        {
          etiqueta: 'Proyectos de mi empresa',
          valor: resumen?.proyectosActivos ?? '—',
          Icono: FolderKanban,
          detalle: 'Programas de integración asociados a tu empresa',
        },
      ]

  return (
    <main className="dashboard-page">
      <div className="container dashboard-contenido">
        <div className="dashboard-encabezado">
          <span className="dashboard-etiqueta">
            AEROTECH AVIONICS / {esInterno ? 'SISTEMA INTERNO' : 'PORTAL DE CLIENTE'}
          </span>

          <h1>Panel de Administración</h1>

          <p>
            {esInterno
              ? 'Gestión centralizada de operaciones, catálogo, clientes y proyectos aeronáuticos.'
              : `Bienvenido, ${usuario?.nombre ?? 'cliente'}. Revisa el estado de tus órdenes y proyectos de integración.`}
          </p>
        </div>

        {error && (
          <div className="alert alert-warning" role="alert">
            {error}
          </div>
        )}

        <div className="row g-4 mb-4">
          {metricas.map(({ etiqueta, valor, Icono, detalle, alerta }) => (
            <div className="col-12 col-sm-6 col-xl-4" key={etiqueta}>
              <article className={`dashboard-kpi ${alerta ? 'dashboard-kpi-alerta' : ''}`}>
                <div className="dashboard-kpi-cabecera">
                  <span className="dashboard-kpi-icono">
                    <Icono size={22} strokeWidth={1.7} aria-hidden="true" />
                  </span>
                  <span className="dashboard-kpi-etiqueta">{etiqueta}</span>
                </div>
                <strong className="dashboard-kpi-valor">
                  {cargando ? '…' : valor}
                </strong>
                <small className="dashboard-kpi-detalle">{detalle}</small>
              </article>
            </div>
          ))}
        </div>

        <h2 className="dashboard-subtitulo">Accesos rápidos</h2>

        <div className="row g-4">
          <div className="col-12 col-md-6 col-xl-4">
            <article className="dashboard-tarjeta">
              <div className="dashboard-icono">
                <ClipboardList size={28} strokeWidth={1.6} />
              </div>
              <h2>Órdenes de compra</h2>
              <p>
                {esInterno
                  ? 'Aprueba, rechaza y despacha las órdenes de los clientes.'
                  : 'Consulta el detalle y estado de las órdenes de tu empresa.'}
              </p>
              <Link to="/pedidos" className="dashboard-enlace">
                Ver pedidos
                <ArrowUpRight size={18} />
              </Link>
            </article>
          </div>

          <div className="col-12 col-md-6 col-xl-4">
            <article className="dashboard-tarjeta">
              <div className="dashboard-icono">
                <FolderKanban size={28} strokeWidth={1.6} />
              </div>
              <h2>Gestión de Proyectos</h2>
              <p>
                Consulta y administra los proyectos de ingeniería y aviónica.
              </p>
              <Link
                to={esInterno ? '/admin/proyectos' : '/proyectos'}
                className="dashboard-enlace"
              >
                Ver proyectos
                <ArrowUpRight size={18} />
              </Link>
            </article>
          </div>

          {esInterno && (
            <div className="col-12 col-md-6 col-xl-4">
              <article className="dashboard-tarjeta">
                <div className="dashboard-icono">
                  <Building2 size={28} strokeWidth={1.6} />
                </div>
                <h2>Gestión de Clientes</h2>
                <p>
                  Administra las empresas clientes registradas y su información
                  corporativa.
                </p>
                <Link to="/clientes" className="dashboard-enlace">
                  Ver clientes
                  <ArrowUpRight size={18} />
                </Link>
              </article>
            </div>
          )}

          {esInterno && (
            <div className="col-12 col-md-6 col-xl-4">
              <article className="dashboard-tarjeta">
                <div className="dashboard-icono">
                  <Boxes size={28} strokeWidth={1.6} />
                </div>
                <h2>Catálogo interno</h2>
                <p>
                  Registra componentes, actualiza precios y controla el stock
                  disponible para la venta.
                </p>
                <Link to="/admin/componentes" className="dashboard-enlace">
                  Administrar catálogo
                  <ArrowUpRight size={18} />
                </Link>
              </article>
            </div>
          )}

          {esAdmin && (
            <div className="col-12 col-md-6 col-xl-4">
              <article className="dashboard-tarjeta">
                <div className="dashboard-icono">
                  <UserCog size={28} strokeWidth={1.6} />
                </div>
                <h2>Usuarios y roles</h2>
                <p>
                  Crea cuentas, asigna roles y controla el acceso al portal
                  corporativo.
                </p>
                <Link to="/admin/usuarios" className="dashboard-enlace">
                  Administrar usuarios
                  <ArrowUpRight size={18} />
                </Link>
              </article>
            </div>
          )}

          <div className="col-12 col-md-6 col-xl-4">
            <article className="dashboard-tarjeta">
              <div className="dashboard-icono">
                <ShoppingBag size={28} strokeWidth={1.6} />
              </div>
              <h2>Catálogo de aviónica</h2>
              <p>
                Explora el equipamiento disponible y prepara una nueva orden de
                compra.
              </p>
              <Link to="/catalogo" className="dashboard-enlace">
                Ir al catálogo
                <ArrowUpRight size={18} />
              </Link>
            </article>
          </div>

          {esAdmin && (
            <div className="col-12 col-md-6 col-xl-4">
              <article className="dashboard-tarjeta">
                <div className="dashboard-icono">
                  <Users size={28} strokeWidth={1.6} />
                </div>
                <h2>Equipo comercial</h2>
                <p>
                  Revisa las cuentas de vendedores y clientes que operan en la
                  plataforma.
                </p>
                <Link to="/admin/usuarios" className="dashboard-enlace">
                  Ver equipo
                  <ArrowUpRight size={18} />
                </Link>
              </article>
            </div>
          )}
        </div>
      </div>
    </main>
  )
}

export default Dashboard
