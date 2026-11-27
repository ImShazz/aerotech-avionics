import { useState } from 'react'
import { Navigate, useLocation, useNavigate, Link } from 'react-router'
import { LockKeyhole, Mail, ShieldCheck, LoaderCircle } from 'lucide-react'

import { useAuth } from './AuthContext'
import './Login.css'

const cuentasDemo = [
  {
    rol: 'ADMIN',
    email: 'admin@aerotech.cl',
    password: 'Admin123!',
    detalle: 'Acceso total: usuarios, catálogo, clientes, proyectos y pedidos.',
  },
  {
    rol: 'VENDEDOR',
    email: 'vendedor@aerotech.cl',
    password: 'Vendedor123!',
    detalle: 'Catálogo, clientes, proyectos y aprobación de pedidos.',
  },
  {
    rol: 'CLIENTE',
    email: 'cliente@aerotech.cl',
    password: 'Cliente123!',
    detalle: 'Compra para AeroSur Ingeniería y revisa sus pedidos.',
  },
]

function Login() {
  const { iniciarSesion, usuario, cargando } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  if (!cargando && usuario) {
    return (
      <Navigate to={usuario.rol === 'CLIENTE' ? '/pedidos' : '/admin'} replace />
    )
  }

  function usarCuentaDemo(cuenta) {
    setEmail(cuenta.email)
    setPassword(cuenta.password)
    setError('')
  }

  async function manejarEnvio(evento) {
    evento.preventDefault()
    setError('')

    if (!email.trim() || !password) {
      setError('Ingresa tu correo corporativo y tu contraseña.')
      return
    }

    setEnviando(true)

    try {
      const sesion = await iniciarSesion(email.trim(), password)
      const destino = location.state?.desde
      const inicio = sesion?.rol === 'CLIENTE' ? '/pedidos' : '/admin'
      navigate(destino && destino !== '/login' ? destino : inicio, { replace: true })
    } catch (excepcion) {
      setError(
        excepcion?.status === 401
          ? 'Correo o contraseña incorrectos. Verifica tus credenciales.'
          : excepcion?.message || 'No fue posible iniciar sesión. Intenta nuevamente.'
      )
    } finally {
      setEnviando(false)
    }
  }

  return (
    <main className="login-page">
      <div className="container">
        <div className="row g-0 login-marco">
          <div className="col-12 col-lg-6 login-presentacion">
            <span className="login-etiqueta">PORTAL CORPORATIVO B2B</span>
            <h1>Centro de aprovisionamiento de aviónica</h1>
            <p>
              Gestiona catálogo, proyectos de integración y órdenes de compra
              de tus plataformas aéreas en un solo lugar.
            </p>

            <ul className="login-ventajas">
              <li>
                <ShieldCheck size={20} aria-hidden="true" />
                Sesión segura con JWT y cookie HttpOnly
              </li>
              <li>
                <ShieldCheck size={20} aria-hidden="true" />
                Roles diferenciados: administrador, vendedor y cliente
              </li>
              <li>
                <ShieldCheck size={20} aria-hidden="true" />
                Control de stock y trazabilidad de cada orden
              </li>
            </ul>
          </div>

          <div className="col-12 col-lg-6 login-formulario">
            <h2>Iniciar sesión</h2>
            <p className="text-secondary">
              Usa las credenciales entregadas por AeroTech Avionics.
            </p>

            <form onSubmit={manejarEnvio} noValidate>
              <div className="mb-3">
                <label htmlFor="login-email" className="form-label">
                  Correo corporativo
                </label>
                <div className="login-campo">
                  <Mail size={18} aria-hidden="true" />
                  <input
                    id="login-email"
                    type="email"
                    className="form-control"
                    autoComplete="username"
                    placeholder="nombre@empresa.cl"
                    value={email}
                    onChange={(evento) => setEmail(evento.target.value)}
                  />
                </div>
              </div>

              <div className="mb-3">
                <label htmlFor="login-password" className="form-label">
                  Contraseña
                </label>
                <div className="login-campo">
                  <LockKeyhole size={18} aria-hidden="true" />
                  <input
                    id="login-password"
                    type="password"
                    className="form-control"
                    autoComplete="current-password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(evento) => setPassword(evento.target.value)}
                  />
                </div>
              </div>

              {error && (
                <div className="alert alert-danger" role="alert">
                  {error}
                </div>
              )}

              <button
                type="submit"
                className="btn btn-primary w-100 login-boton"
                disabled={enviando}
              >
                {enviando ? (
                  <>
                    <LoaderCircle size={18} className="me-2" aria-hidden="true" />
                    Ingresando...
                  </>
                ) : (
                  'Ingresar al portal'
                )}
              </button>
            </form>

            <p className="login-volver">
              <Link to="/catalogo">Explorar el catálogo público</Link>
            </p>

            <div className="login-demo">
              <h3>Cuentas de demostración</h3>
              {cuentasDemo.map((cuenta) => (
                <button
                  key={cuenta.rol}
                  type="button"
                  className="login-demo-cuenta"
                  onClick={() => usarCuentaDemo(cuenta)}
                >
                  <span className="login-demo-rol">{cuenta.rol}</span>
                  <span className="login-demo-mail">{cuenta.email}</span>
                  <small>{cuenta.detalle}</small>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}

export default Login
