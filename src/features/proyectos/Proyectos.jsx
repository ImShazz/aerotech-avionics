import { useEffect, useState } from 'react'

import { useAuth } from '../auth/AuthContext'
import { clienteService } from '../../services/clienteService'
import { proyectoService } from '../../services/proyectoService'
import {
  ESTADOS_PROYECTO,
  formatearFecha,
  formatearMoneda,
} from '../comunes/constantes'
import { EstadoBadge } from '../comunes/EstadoBadge'
import { Paginacion } from '../comunes/Paginacion'

const FORMULARIO_VACIO = {
  nombre: '',
  descripcion: '',
  clienteId: '',
  estado: 'PLANIFICACION',
  presupuesto: '',
  fechaInicio: '',
  fechaEntrega: '',
}

const TAMANIO_PAGINA = 10

function Proyectos() {
  const { usuario } = useAuth()
  const esInterno = !usuario || usuario.rol !== 'CLIENTE'

  const [proyectos, setProyectos] = useState([])
  const [clientes, setClientes] = useState([])
  const [pagina, setPagina] = useState(0)
  const [totalPaginas, setTotalPaginas] = useState(0)
  const [total, setTotal] = useState(0)
  const [busqueda, setBusqueda] = useState('')
  const [filtroEstado, setFiltroEstado] = useState('')
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [recarga, setRecarga] = useState(0)

  const [mostrarFormulario, setMostrarFormulario] = useState(false)
  const [proyectoEditando, setProyectoEditando] = useState(null)
  const [formulario, setFormulario] = useState(FORMULARIO_VACIO)
  const [guardando, setGuardando] = useState(false)

  useEffect(() => {
    if (!esInterno) return

    let activo = true

    clienteService
      .listar({ size: 100 })
      .then((data) => {
        if (activo) setClientes(data.contenido ?? [])
      })
      .catch(() => {
        if (activo) setClientes([])
      })

    return () => {
      activo = false
    }
  }, [esInterno])

  useEffect(() => {
    let activo = true
    setCargando(true)
    setError('')

    const espera = setTimeout(() => {
      proyectoService
        .listar({
          q: busqueda.trim(),
          estado: filtroEstado,
          page: pagina,
          size: TAMANIO_PAGINA,
        })
        .then((data) => {
          if (!activo) return
          setProyectos(data.contenido ?? [])
          setTotalPaginas(data.totalPaginas ?? 0)
          setTotal(data.totalElementos ?? 0)
        })
        .catch((excepcion) => {
          if (activo) {
            setError(excepcion?.message || 'No fue posible cargar los proyectos.')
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
  }, [busqueda, filtroEstado, pagina, recarga])

  function abrirNuevo() {
    setProyectoEditando(null)
    setFormulario(FORMULARIO_VACIO)
    setMostrarFormulario(true)
    setMensaje('')
  }

  function abrirEdicion(proyecto) {
    setProyectoEditando(proyecto.id)
    setFormulario({
      nombre: proyecto.nombre,
      descripcion: proyecto.descripcion ?? '',
      clienteId: String(proyecto.clienteId),
      estado: proyecto.estado,
      presupuesto: proyecto.presupuesto != null ? String(proyecto.presupuesto) : '',
      fechaInicio: proyecto.fechaInicio ?? '',
      fechaEntrega: proyecto.fechaEntrega ?? '',
    })
    setMostrarFormulario(true)
    setMensaje('')
  }

  function cambiarCampo(campo, valor) {
    setFormulario((actual) => ({ ...actual, [campo]: valor }))
  }

  async function guardarProyecto(evento) {
    evento.preventDefault()
    setError('')
    setMensaje('')

    if (!formulario.nombre.trim()) {
      setError('El nombre del proyecto es obligatorio.')
      return
    }

    if (!formulario.clienteId) {
      setError('Debes seleccionar la empresa cliente del proyecto.')
      return
    }

    if (
      formulario.fechaInicio &&
      formulario.fechaEntrega &&
      formulario.fechaEntrega < formulario.fechaInicio
    ) {
      setError('La fecha de entrega no puede ser anterior a la fecha de inicio.')
      return
    }

    setGuardando(true)

    try {
      const datos = {
        nombre: formulario.nombre.trim(),
        descripcion: formulario.descripcion.trim() || null,
        clienteId: Number(formulario.clienteId),
        estado: formulario.estado,
        presupuesto: formulario.presupuesto === '' ? null : Number(formulario.presupuesto),
        fechaInicio: formulario.fechaInicio || null,
        fechaEntrega: formulario.fechaEntrega || null,
      }

      if (proyectoEditando !== null) {
        await proyectoService.actualizar(proyectoEditando, datos)
        setMensaje('Proyecto actualizado correctamente.')
      } else {
        await proyectoService.crear(datos)
        setMensaje('Proyecto registrado correctamente.')
      }

      setMostrarFormulario(false)
      setProyectoEditando(null)
      setFormulario(FORMULARIO_VACIO)
      setRecarga((valor) => valor + 1)
    } catch (excepcion) {
      setError(excepcion?.message || 'No fue posible guardar el proyecto.')
    } finally {
      setGuardando(false)
    }
  }

  async function eliminarProyecto(proyecto) {
    const confirmado = window.confirm(
      `¿Seguro que deseas eliminar el proyecto "${proyecto.nombre}"?`
    )
    if (!confirmado) return

    setError('')
    setMensaje('')

    try {
      await proyectoService.eliminar(proyecto.id)
      setMensaje(`Proyecto "${proyecto.nombre}" eliminado.`)
      setRecarga((valor) => valor + 1)
    } catch (excepcion) {
      setError(excepcion?.message || 'No fue posible eliminar el proyecto.')
    }
  }

  return (
    <section className="container py-5">
      <div className="d-flex flex-wrap justify-content-between align-items-start gap-3 mb-4">
        <div>
          <h1 className="h2 mb-1">Gestión de Proyectos</h1>
          <p className="text-secondary mb-0">
            {esInterno
              ? 'Administración de proyectos aeronáuticos de AeroTech Avionics.'
              : 'Proyectos de integración de aviónica de tu empresa.'}
          </p>
        </div>

        {esInterno && (
          <button type="button" className="btn btn-primary" onClick={abrirNuevo}>
            + Nuevo proyecto
          </button>
        )}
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

      {mostrarFormulario && esInterno && (
        <div className="card mb-4">
          <div className="card-body">
            <h2 className="h5 mb-3">
              {proyectoEditando !== null ? 'Editar proyecto' : 'Registrar nuevo proyecto'}
            </h2>

            <form onSubmit={guardarProyecto} noValidate>
              <div className="row g-3">
                <div className="col-12 col-md-8">
                  <label htmlFor="nuevo-proyecto" className="form-label">
                    Nombre del proyecto
                  </label>
                  <input
                    id="nuevo-proyecto"
                    type="text"
                    className="form-control"
                    maxLength={160}
                    placeholder="Ej: Modernización de sistemas de navegación"
                    value={formulario.nombre}
                    onChange={(evento) => cambiarCampo('nombre', evento.target.value)}
                  />
                </div>

                <div className="col-12 col-md-4">
                  <label htmlFor="nuevo-cliente" className="form-label">
                    Empresa cliente
                  </label>
                  <select
                    id="nuevo-cliente"
                    className="form-select"
                    value={formulario.clienteId}
                    onChange={(evento) => cambiarCampo('clienteId', evento.target.value)}
                  >
                    <option value="">Selecciona una empresa</option>
                    {clientes.map((cliente) => (
                      <option key={cliente.id} value={cliente.id}>
                        {cliente.empresa}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-12">
                  <label htmlFor="nuevo-descripcion" className="form-label">
                    Descripción
                  </label>
                  <textarea
                    id="nuevo-descripcion"
                    className="form-control"
                    rows={2}
                    maxLength={600}
                    value={formulario.descripcion}
                    onChange={(evento) => cambiarCampo('descripcion', evento.target.value)}
                  />
                </div>

                <div className="col-12 col-md-3">
                  <label htmlFor="nuevo-estado" className="form-label">
                    Estado del proyecto
                  </label>
                  <select
                    id="nuevo-estado"
                    className="form-select"
                    value={formulario.estado}
                    onChange={(evento) => cambiarCampo('estado', evento.target.value)}
                  >
                    {ESTADOS_PROYECTO.map((item) => (
                      <option key={item.valor} value={item.valor}>
                        {item.etiqueta}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-12 col-md-3">
                  <label htmlFor="nuevo-presupuesto" className="form-label">
                    Presupuesto (CLP)
                  </label>
                  <input
                    id="nuevo-presupuesto"
                    type="number"
                    min="0"
                    step="0.01"
                    className="form-control"
                    value={formulario.presupuesto}
                    onChange={(evento) => cambiarCampo('presupuesto', evento.target.value)}
                  />
                </div>

                <div className="col-12 col-md-3">
                  <label htmlFor="nuevo-fecha-inicio" className="form-label">
                    Fecha de inicio
                  </label>
                  <input
                    id="nuevo-fecha-inicio"
                    type="date"
                    className="form-control"
                    value={formulario.fechaInicio}
                    onChange={(evento) => cambiarCampo('fechaInicio', evento.target.value)}
                  />
                </div>

                <div className="col-12 col-md-3">
                  <label htmlFor="nuevo-fecha-entrega" className="form-label">
                    Fecha de entrega
                  </label>
                  <input
                    id="nuevo-fecha-entrega"
                    type="date"
                    className="form-control"
                    value={formulario.fechaEntrega}
                    onChange={(evento) => cambiarCampo('fechaEntrega', evento.target.value)}
                  />
                </div>
              </div>

              <div className="d-flex gap-2 mt-4">
                <button type="submit" className="btn btn-primary" disabled={guardando}>
                  {guardando ? 'Guardando...' : 'Guardar proyecto'}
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

      <div className="card shadow-sm">
        <div className="card-body">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
            <h2 className="h5 mb-0">Proyectos registrados</h2>
            <span className="text-secondary small">{total} proyecto(s)</span>
          </div>

          <div className="row g-3 mb-3">
            <div className="col-12 col-md-6">
              <label htmlFor="buscar-proyecto" className="form-label">
                Buscar proyecto
              </label>
              <input
                id="buscar-proyecto"
                type="search"
                className="form-control"
                placeholder="Nombre o descripción"
                value={busqueda}
                onChange={(evento) => {
                  setBusqueda(evento.target.value)
                  setPagina(0)
                }}
              />
            </div>

            <div className="col-12 col-md-4">
              <label htmlFor="filtrar-proyecto-estado" className="form-label">
                Estado
              </label>
              <select
                id="filtrar-proyecto-estado"
                className="form-select"
                value={filtroEstado}
                onChange={(evento) => {
                  setFiltroEstado(evento.target.value)
                  setPagina(0)
                }}
              >
                <option value="">Todos los estados</option>
                {ESTADOS_PROYECTO.map((item) => (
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
                  <th>Proyecto</th>
                  <th>Cliente</th>
                  <th>Estado</th>
                  <th className="text-end">Presupuesto</th>
                  <th>Inicio</th>
                  <th>Entrega</th>
                  {esInterno && <th>Acciones</th>}
                </tr>
              </thead>

              <tbody>
                {proyectos.map((proyecto) => (
                  <tr key={proyecto.id}>
                    <td className="fw-semibold">{proyecto.nombre}</td>
                    <td>{proyecto.clienteNombre}</td>
                    <td>
                      <EstadoBadge valor={proyecto.estado} lista={ESTADOS_PROYECTO} />
                    </td>
                    <td className="text-end">
                      {proyecto.presupuesto != null
                        ? formatearMoneda(proyecto.presupuesto)
                        : '—'}
                    </td>
                    <td>{formatearFecha(proyecto.fechaInicio)}</td>
                    <td>{formatearFecha(proyecto.fechaEntrega)}</td>
                    {esInterno && (
                      <td>
                        <div className="d-flex gap-2">
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-primary"
                            onClick={() => abrirEdicion(proyecto)}
                          >
                            Editar
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger"
                            onClick={() => eliminarProyecto(proyecto)}
                          >
                            Eliminar
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {cargando && (
            <p className="text-secondary mb-0" role="status">
              Cargando proyectos...
            </p>
          )}

          {!cargando && proyectos.length === 0 && (
            <p className="alert alert-info mb-0" role="status">
              No se encontraron proyectos con los filtros seleccionados.
            </p>
          )}
        </div>
      </div>

      <Paginacion pagina={pagina} totalPaginas={totalPaginas} onCambiar={setPagina} />
    </section>
  )
}

export default Proyectos
