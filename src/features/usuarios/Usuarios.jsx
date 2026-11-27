import { useEffect, useState } from 'react'

import { useAuth } from '../auth/AuthContext'
import { clienteService } from '../../services/clienteService'
import { usuarioService } from '../../services/usuarioService'
import { ROLES, formatearFecha } from '../comunes/constantes'
import './Usuarios.css'

const FORMULARIO_VACIO = {
  nombre: '',
  email: '',
  password: '',
  rol: 'VENDEDOR',
  clienteId: '',
  activo: true,
}

function Usuarios() {
  const { usuario: sesion } = useAuth()

  const [usuarios, setUsuarios] = useState([])
  const [clientes, setClientes] = useState([])
  const [busqueda, setBusqueda] = useState('')
  const [filtroRol, setFiltroRol] = useState('')
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [recarga, setRecarga] = useState(0)

  const [mostrarFormulario, setMostrarFormulario] = useState(false)
  const [usuarioEditando, setUsuarioEditando] = useState(null)
  const [formulario, setFormulario] = useState(FORMULARIO_VACIO)
  const [guardando, setGuardando] = useState(false)

  useEffect(() => {
    clienteService
      .listar({ size: 100 })
      .then((data) => setClientes(data.contenido ?? []))
      .catch(() => setClientes([]))
  }, [])

  useEffect(() => {
    let activo = true
    setCargando(true)
    setError('')

    const espera = setTimeout(() => {
      usuarioService
        .listar({ q: busqueda.trim(), rol: filtroRol, size: 100 })
        .then((data) => {
          if (activo) setUsuarios(data.contenido ?? [])
        })
        .catch((excepcion) => {
          if (activo) {
            setError(excepcion?.message || 'No fue posible cargar los usuarios.')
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
  }, [busqueda, filtroRol, recarga])

  function abrirNuevo() {
    setUsuarioEditando(null)
    setFormulario(FORMULARIO_VACIO)
    setMostrarFormulario(true)
    setMensaje('')
    setError('')
  }

  function abrirEdicion(usuario) {
    setUsuarioEditando(usuario.id)
    setFormulario({
      nombre: usuario.nombre,
      email: usuario.email,
      password: '',
      rol: usuario.rol,
      clienteId: usuario.clienteId ? String(usuario.clienteId) : '',
      activo: usuario.activo,
    })
    setMostrarFormulario(true)
    setMensaje('')
    setError('')
  }

  function cambiarCampo(campo, valor) {
    setFormulario((actual) => ({ ...actual, [campo]: valor }))
  }

  async function guardarUsuario(evento) {
    evento.preventDefault()
    setError('')
    setMensaje('')

    if (!formulario.nombre.trim() || !formulario.email.trim()) {
      setError('El nombre y el correo son obligatorios.')
      return
    }

    if (usuarioEditando === null && formulario.password.length < 8) {
      setError('La contraseña debe tener al menos 8 caracteres.')
      return
    }

    if (usuarioEditando !== null && formulario.password && formulario.password.length < 8) {
      setError('La nueva contraseña debe tener al menos 8 caracteres.')
      return
    }

    if (formulario.rol === 'CLIENTE' && !formulario.clienteId) {
      setError('Un usuario con rol Cliente debe estar vinculado a una empresa.')
      return
    }

    setGuardando(true)

    try {
      const datos = {
        nombre: formulario.nombre.trim(),
        email: formulario.email.trim(),
        rol: formulario.rol,
        clienteId: formulario.clienteId ? Number(formulario.clienteId) : null,
        activo: formulario.activo,
        password: formulario.password || null,
      }

      if (usuarioEditando !== null) {
        await usuarioService.actualizar(usuarioEditando, datos)
        setMensaje('Usuario actualizado correctamente.')
      } else {
        await usuarioService.crear(datos)
        setMensaje('Usuario creado correctamente.')
      }

      setMostrarFormulario(false)
      setUsuarioEditando(null)
      setFormulario(FORMULARIO_VACIO)
      setRecarga((valor) => valor + 1)
    } catch (excepcion) {
      setError(excepcion?.message || 'No fue posible guardar el usuario.')
    } finally {
      setGuardando(false)
    }
  }

  async function desactivarUsuario(usuario) {
    const confirmado = window.confirm(
      `¿Desactivar la cuenta de ${usuario.nombre}? El historial de pedidos se conserva.`
    )
    if (!confirmado) return

    setError('')
    setMensaje('')

    try {
      await usuarioService.desactivar(usuario.id)
      setMensaje(`Cuenta de ${usuario.nombre} desactivada.`)
      setRecarga((valor) => valor + 1)
    } catch (excepcion) {
      setError(excepcion?.message || 'No fue posible desactivar el usuario.')
    }
  }

  return (
    <main className="container py-5 usuarios-page">
      <div className="d-flex flex-wrap justify-content-between align-items-start gap-3 mb-4">
        <div>
          <h1 className="h2 mb-1">Gestión de usuarios</h1>
          <p className="text-secondary mb-0">
            Administra las cuentas y roles del portal corporativo (solo ADMIN).
          </p>
        </div>

        <button type="button" className="btn btn-primary" onClick={abrirNuevo}>
          + Nuevo usuario
        </button>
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

      {mostrarFormulario && (
        <div className="card mb-4">
          <div className="card-body">
            <h2 className="h5 mb-3">
              {usuarioEditando !== null ? 'Editar usuario' : 'Crear nuevo usuario'}
            </h2>

            <form onSubmit={guardarUsuario} noValidate>
              <div className="row g-3">
                <div className="col-12 col-md-6">
                  <label htmlFor="usuario-nombre" className="form-label">
                    Nombre completo
                  </label>
                  <input
                    id="usuario-nombre"
                    type="text"
                    className="form-control"
                    maxLength={120}
                    value={formulario.nombre}
                    onChange={(evento) => cambiarCampo('nombre', evento.target.value)}
                  />
                </div>

                <div className="col-12 col-md-6">
                  <label htmlFor="usuario-email" className="form-label">
                    Correo corporativo
                  </label>
                  <input
                    id="usuario-email"
                    type="email"
                    className="form-control"
                    maxLength={150}
                    value={formulario.email}
                    onChange={(evento) => cambiarCampo('email', evento.target.value)}
                  />
                </div>

                <div className="col-12 col-md-4">
                  <label htmlFor="usuario-rol" className="form-label">
                    Rol
                  </label>
                  <select
                    id="usuario-rol"
                    className="form-select"
                    value={formulario.rol}
                    onChange={(evento) => cambiarCampo('rol', evento.target.value)}
                  >
                    {ROLES.map((item) => (
                      <option key={item.valor} value={item.valor}>
                        {item.etiqueta}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-12 col-md-4">
                  <label htmlFor="usuario-cliente" className="form-label">
                    Empresa (solo rol Cliente)
                  </label>
                  <select
                    id="usuario-cliente"
                    className="form-select"
                    value={formulario.clienteId}
                    disabled={formulario.rol !== 'CLIENTE'}
                    onChange={(evento) => cambiarCampo('clienteId', evento.target.value)}
                  >
                    <option value="">Sin empresa</option>
                    {clientes.map((cliente) => (
                      <option key={cliente.id} value={cliente.id}>
                        {cliente.empresa}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-12 col-md-4">
                  <label htmlFor="usuario-password" className="form-label">
                    {usuarioEditando !== null
                      ? 'Nueva contraseña (opcional)'
                      : 'Contraseña'}
                  </label>
                  <input
                    id="usuario-password"
                    type="password"
                    className="form-control"
                    autoComplete="new-password"
                    minLength={8}
                    maxLength={60}
                    value={formulario.password}
                    onChange={(evento) => cambiarCampo('password', evento.target.value)}
                  />
                  <div className="form-text">
                    Mínimo 8 caracteres. Se almacena con BCrypt.
                  </div>
                </div>

                {usuarioEditando !== null && (
                  <div className="col-12">
                    <div className="form-check">
                      <input
                        id="usuario-activo"
                        type="checkbox"
                        className="form-check-input"
                        checked={formulario.activo}
                        onChange={(evento) => cambiarCampo('activo', evento.target.checked)}
                      />
                      <label htmlFor="usuario-activo" className="form-check-label">
                        Cuenta activa (puede iniciar sesión)
                      </label>
                    </div>
                  </div>
                )}
              </div>

              <div className="d-flex gap-2 mt-4">
                <button type="submit" className="btn btn-primary" disabled={guardando}>
                  {guardando ? 'Guardando...' : 'Guardar usuario'}
                </button>
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={() => setMostrarFormulario(false)}
                >
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="card">
        <div className="card-body">
          <div className="row g-3 mb-3">
            <div className="col-12 col-md-7">
              <label htmlFor="buscar-usuario" className="form-label">
                Buscar por nombre o correo
              </label>
              <input
                id="buscar-usuario"
                type="search"
                className="form-control"
                value={busqueda}
                onChange={(evento) => setBusqueda(evento.target.value)}
              />
            </div>

            <div className="col-12 col-md-5">
              <label htmlFor="filtrar-rol" className="form-label">
                Rol
              </label>
              <select
                id="filtrar-rol"
                className="form-select"
                value={filtroRol}
                onChange={(evento) => setFiltroRol(evento.target.value)}
              >
                <option value="">Todos los roles</option>
                {ROLES.map((item) => (
                  <option key={item.valor} value={item.valor}>
                    {item.etiqueta}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="table-responsive">
            <table className="table table-hover align-middle">
              <thead>
                <tr>
                  <th>Nombre</th>
                  <th>Correo</th>
                  <th>Rol</th>
                  <th>Empresa</th>
                  <th>Estado</th>
                  <th>Creado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {usuarios.map((usuario) => (
                  <tr key={usuario.id}>
                    <td className="fw-semibold">
                      {usuario.nombre}
                      {sesion?.id === usuario.id && (
                        <span className="badge bg-info ms-2">Tú</span>
                      )}
                    </td>
                    <td>{usuario.email}</td>
                    <td>
                      <span className="badge bg-secondary">
                        {ROLES.find((item) => item.valor === usuario.rol)?.etiqueta ??
                          usuario.rol}
                      </span>
                    </td>
                    <td>{usuario.clienteNombre || '—'}</td>
                    <td>
                      <span className={`badge bg-${usuario.activo ? 'success' : 'secondary'}`}>
                        {usuario.activo ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td>{formatearFecha(usuario.fechaCreacion)}</td>
                    <td>
                      <div className="d-flex gap-2">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-primary"
                          onClick={() => abrirEdicion(usuario)}
                        >
                          Editar
                        </button>
                        {usuario.activo && sesion?.id !== usuario.id && (
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger"
                            onClick={() => desactivarUsuario(usuario)}
                          >
                            Desactivar
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {cargando && (
            <p className="text-secondary mb-0" role="status">
              Cargando usuarios...
            </p>
          )}

          {!cargando && usuarios.length === 0 && (
            <p className="alert alert-info mb-0" role="status">
              No se encontraron usuarios con los filtros seleccionados.
            </p>
          )}
        </div>
      </div>
    </main>
  )
}

export default Usuarios
