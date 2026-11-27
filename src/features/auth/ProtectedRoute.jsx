import { Navigate, useLocation } from 'react-router'
import { ShieldAlert, LoaderCircle } from 'lucide-react'

import { useAuth } from './AuthContext'

function PantallaCargando() {
  return (
    <div className="container py-5 text-center" role="status">
      <LoaderCircle size={36} className="mb-3" aria-hidden="true" />
      <p className="text-secondary mb-0">Verificando sesión...</p>
    </div>
  )
}

function AccesoDenegado() {
  return (
    <main className="container py-5">
      <div className="card border-warning mx-auto" style={{ maxWidth: '640px' }}>
        <div className="card-body text-center p-5">
          <ShieldAlert size={44} className="text-warning mb-3" aria-hidden="true" />
          <h1 className="h3">Acceso restringido</h1>
          <p className="text-secondary mb-4">
            Tu rol no tiene permisos para ingresar a esta sección del portal.
            Si crees que es un error, contacta al administrador.
          </p>
          <a className="btn btn-primary" href="/catalogo">
            Volver al catálogo
          </a>
        </div>
      </div>
    </main>
  )
}

/**
 * Protege rutas del portal.
 * Sin sesion redirige a /login conservando la ruta de origen.
 * Con `roles`, ademas valida que el rol del usuario este permitido.
 */
function ProtectedRoute({ children, roles }) {
  const { usuario, cargando } = useAuth()
  const location = useLocation()

  if (cargando) {
    return <PantallaCargando />
  }

  if (!usuario) {
    return <Navigate to="/login" replace state={{ desde: location.pathname }} />
  }

  if (roles && roles.length > 0 && !roles.includes(usuario.rol)) {
    return <AccesoDenegado />
  }

  return children
}

export default ProtectedRoute
