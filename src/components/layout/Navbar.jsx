import { useState } from 'react'
import { NavLink, Link, useNavigate } from 'react-router'

import {
  Building2,
  Wrench,
  Cpu,
  Boxes,
  Mail,
  UserRound,
  ShoppingCart,
  ClipboardList,
  FolderKanban,
  Users,
  LogOut,
  LayoutDashboard,
  BarChart3,
} from 'lucide-react'

import { useAuth } from '../../features/auth/AuthContext'
import { useCarrito } from '../../features/catalogo/CarritoContext'
import './Navbar.css'

const ETIQUETAS_ROL = {
  ADMIN: 'Administrador',
  VENDEDOR: 'Vendedor',
  CLIENTE: 'Cliente',
}

function Navbar() {
  const [menuAbierto, setMenuAbierto] = useState(false)
  const { usuario, cerrarSesion } = useAuth()
  const { cantidadTotal } = useCarrito()
  const navigate = useNavigate()

  const cerrarMenu = () => setMenuAbierto(false)

  const enlacesPublicos = [
    { nombre: 'NOSOTROS', ruta: '/nosotros', Icono: Building2 },
    { nombre: 'SERVICIOS', ruta: '/#servicios', Icono: Wrench },
    { nombre: 'TECNOLOGIAS', ruta: '/tecnologias', Icono: Cpu },
    { nombre: 'CATÁLOGO', ruta: '/catalogo', Icono: Boxes },
    { nombre: 'CONTACTO', ruta: '/contacto', Icono: Mail },
  ]

  // Con sesión iniciada la barra prioriza las herramientas del portal.
  // Los enlaces de marketing quedan disponibles al cerrar sesión.
  const enlacesSesion = usuario
    ? [
        { nombre: 'CATÁLOGO', ruta: '/catalogo', Icono: Boxes },
        { nombre: 'PEDIDOS', ruta: '/pedidos', Icono: ClipboardList },
        ...(usuario.rol !== 'CLIENTE'
          ? [
              { nombre: 'PANEL', ruta: '/admin', Icono: LayoutDashboard },
              { nombre: 'REPORTES', ruta: '/admin/reportes', Icono: BarChart3 },
              { nombre: 'PROYECTOS', ruta: '/admin/proyectos', Icono: FolderKanban },
              { nombre: 'CLIENTES', ruta: '/clientes', Icono: Building2 },
            ]
          : [
              { nombre: 'PROYECTOS', ruta: '/proyectos', Icono: FolderKanban },
            ]),
        ...(usuario.rol === 'ADMIN'
          ? [{ nombre: 'USUARIOS', ruta: '/admin/usuarios', Icono: Users }]
          : []),
      ]
    : []

  const enlacesNavegacion = usuario ? enlacesSesion : enlacesPublicos

  async function salir() {
    cerrarMenu()
    await cerrarSesion()
    navigate('/login')
  }

  return (
    <nav className="navbar navbar-expand-lg navbar-dark navbar-aerotech">
      <div className="container-fluid navbar-contenedor">

        <Link
          className="navbar-brand navbar-logo"
          to="/"
          onClick={cerrarMenu}
          aria-label="AeroTech Avionics - Ir al inicio"
        >
          <img
            src="/images/aerotech_logo_AA.png"
            alt="AeroTech Avionics"
            className="logo-aa"
          />
        </Link>

        <button
          className="navbar-toggler"
          type="button"
          aria-label="Abrir o cerrar menú"
          aria-controls="menuPrincipal"
          aria-expanded={menuAbierto}
          onClick={() => setMenuAbierto(!menuAbierto)}
        >
          <span className="navbar-toggler-icon"></span>
        </button>

        <div
          id="menuPrincipal"
          className={`collapse navbar-collapse ${
            menuAbierto ? 'show' : ''
          }`}
        >
          <div className="navbar-nav ms-auto align-items-lg-center">
            {enlacesNavegacion.map(({ nombre, ruta, Icono }) => (
              <NavLink
                key={nombre}
                to={ruta}
                end
                className={({ isActive }) =>
                  `nav-link nav-enlace ${
                    isActive && !ruta.includes('#') ? 'active' : ''
                  }`
                }
                onClick={cerrarMenu}
              >
                <Icono size={17} strokeWidth={1.8} aria-hidden="true" />
                <span>{nombre}</span>
              </NavLink>
            ))}
          </div>

          <div className="navbar-sesion align-items-lg-center">
            <NavLink
              to="/carrito"
              className="nav-link nav-enlace nav-carrito"
              onClick={cerrarMenu}
              aria-label={`Carrito de compras, ${cantidadTotal} unidad(es)`}
            >
              <ShoppingCart size={18} strokeWidth={1.8} aria-hidden="true" />
              <span>Carrito</span>
              {cantidadTotal > 0 && (
                <span className="nav-carrito-contador">{cantidadTotal}</span>
              )}
            </NavLink>

            {usuario ? (
              <div className="nav-usuario">
                <span className="nav-usuario-datos">
                  <strong>{usuario.nombre}</strong>
                  <small>{ETIQUETAS_ROL[usuario.rol] ?? usuario.rol}</small>
                </span>
                <button
                  type="button"
                  className="btn btn-sm nav-salir"
                  onClick={salir}
                  aria-label="Cerrar sesión"
                  title="Cerrar sesión"
                >
                  <LogOut size={16} aria-hidden="true" />
                </button>
              </div>
            ) : (
              <NavLink
                to="/login"
                className={({ isActive }) =>
                  `nav-link nav-enlace nav-acceso ${isActive ? 'active' : ''}`
                }
                onClick={cerrarMenu}
              >
                <UserRound size={17} strokeWidth={1.8} aria-hidden="true" />
                <span>ACCESO</span>
              </NavLink>
            )}
          </div>
        </div>

      </div>
    </nav>
  )
}

export default Navbar
