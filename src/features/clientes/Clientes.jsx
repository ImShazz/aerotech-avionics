import { useEffect, useState } from 'react'

import { clienteService } from '../../services/clienteService'
import {
  ESTADOS_CLIENTE,
  claseDe,
  etiquetaDe,
} from '../comunes/constantes'
import { EstadoBadge } from '../comunes/EstadoBadge'
import './Clientes.css'

const FORMULARIO_VACIO = {
  empresa: '',
  contacto: '',
  correo: '',
  telefono: '',
  pais: 'Chile',
  estado: 'ACTIVO',
}

function Clientes() {
  const [clientes, setClientes] = useState([])
  const [busqueda, setBusqueda] = useState('')
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [recarga, setRecarga] = useState(0)

  const [mostrarFormulario, setMostrarFormulario] = useState(false)
  const [clienteEditando, setClienteEditando] = useState(null)
  const [formulario, setFormulario] = useState(FORMULARIO_VACIO)
  const [guardando, setGuardando] = useState(false)

  useEffect(() => {
    let activo = true
    setCargando(true)
    setError('')

    const espera = setTimeout(() => {
      clienteService
        .listar({ q: busqueda.trim(), size: 100 })
        .then((data) => {
          if (activo) setClientes(data.contenido ?? [])
        })
        .catch((excepcion) => {
          if (activo) {
            setError(excepcion?.message || 'No fue posible cargar los clientes.')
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
  }, [busqueda, recarga])

  function abrirNuevo() {
    setClienteEditando(null)
    setFormulario(FORMULARIO_VACIO)
    setMostrarFormulario(true)
    setMensaje('')
  }

  function abrirEdicion(cliente) {
    setClienteEditando(cliente.id)
    setFormulario({
      empresa: cliente.empresa,
      contacto: cliente.contacto,
      correo: cliente.correo,
      telefono: cliente.telefono ?? '',
      pais: cliente.pais ?? '',
      estado: cliente.estado,
    })
    setMostrarFormulario(true)
    setMensaje('')
  }

  function cambiarCampo(campo, valor) {
    setFormulario((actual) => ({ ...actual, [campo]: valor }))
  }

  async function guardarCliente(evento) {
    evento.preventDefault()
    setError('')
    setMensaje('')

    if (!formulario.empresa.trim() || !formulario.contacto.trim() || !formulario.correo.trim()) {
      setError('Empresa, contacto y correo son obligatorios.')
      return
    }

    setGuardando(true)

    try {
      const datos = {
        empresa: formulario.empresa.trim(),
        contacto: formulario.contacto.trim(),
        correo: formulario.correo.trim(),
        telefono: formulario.telefono.trim() || null,
        pais: formulario.pais.trim() || null,
        estado: formulario.estado,
      }

      if (clienteEditando !== null) {
        await clienteService.actualizar(clienteEditando, datos)
        setMensaje('Cliente actualizado correctamente.')
      } else {
        await clienteService.crear(datos)
        setMensaje('Cliente registrado correctamente.')
      }

      setMostrarFormulario(false)
      setClienteEditando(null)
      setFormulario(FORMULARIO_VACIO)
      setRecarga((valor) => valor + 1)
    } catch (excepcion) {
      setError(excepcion?.message || 'No fue posible guardar el cliente.')
    } finally {
      setGuardando(false)
    }
  }

  async function eliminarCliente(cliente) {
    const confirmado = window.confirm(
      `¿Seguro que deseas eliminar a ${cliente.empresa}? Esta acción no se puede deshacer.`
    )
    if (!confirmado) return

    setError('')
    setMensaje('')

    try {
      await clienteService.eliminar(cliente.id)
      setMensaje(`Cliente ${cliente.empresa} eliminado.`)
      setRecarga((valor) => valor + 1)
    } catch (excepcion) {
      setError(
        excepcion?.message ||
          'No fue posible eliminar el cliente porque tiene registros asociados.'
      )
    }
  }

  return (
    <section className="container py-5 clientes-page">
      <div className="d-flex flex-wrap justify-content-between align-items-start gap-3 mb-4">
        <div>
          <h1 className="h2 mb-1">Gestión de Clientes</h1>
          <p className="text-secondary mb-0">
            Administración de empresas compradoras de AeroTech Avionics.
          </p>
        </div>

        <button type="button" className="btn btn-primary" onClick={abrirNuevo}>
          + Nuevo cliente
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
              {clienteEditando !== null ? 'Editar cliente' : 'Registrar nuevo cliente'}
            </h2>

            <form onSubmit={guardarCliente} noValidate>
              <div className="row g-3">
                <div className="col-12 col-md-6">
                  <label htmlFor="cliente-empresa" className="form-label">
                    Nombre de la empresa
                  </label>
                  <input
                    id="cliente-empresa"
                    type="text"
                    className="form-control"
                    maxLength={120}
                    value={formulario.empresa}
                    onChange={(evento) => cambiarCampo('empresa', evento.target.value)}
                  />
                </div>

                <div className="col-12 col-md-6">
                  <label htmlFor="cliente-contacto" className="form-label">
                    Nombre del contacto
                  </label>
                  <input
                    id="cliente-contacto"
                    type="text"
                    className="form-control"
                    maxLength={120}
                    value={formulario.contacto}
                    onChange={(evento) => cambiarCampo('contacto', evento.target.value)}
                  />
                </div>

                <div className="col-12 col-md-6">
                  <label htmlFor="cliente-correo" className="form-label">
                    Correo electrónico
                  </label>
                  <input
                    id="cliente-correo"
                    type="email"
                    className="form-control"
                    maxLength={150}
                    value={formulario.correo}
                    onChange={(evento) => cambiarCampo('correo', evento.target.value)}
                  />
                </div>

                <div className="col-12 col-md-6">
                  <label htmlFor="cliente-telefono" className="form-label">
                    Teléfono
                  </label>
                  <input
                    id="cliente-telefono"
                    type="text"
                    className="form-control"
                    maxLength={30}
                    value={formulario.telefono}
                    onChange={(evento) => cambiarCampo('telefono', evento.target.value)}
                  />
                </div>

                <div className="col-12 col-md-6">
                  <label htmlFor="cliente-pais" className="form-label">
                    País
                  </label>
                  <input
                    id="cliente-pais"
                    type="text"
                    className="form-control"
                    maxLength={60}
                    value={formulario.pais}
                    onChange={(evento) => cambiarCampo('pais', evento.target.value)}
                  />
                </div>

                <div className="col-12 col-md-6">
                  <label htmlFor="cliente-estado" className="form-label">
                    Estado
                  </label>
                  <select
                    id="cliente-estado"
                    className="form-select"
                    value={formulario.estado}
                    onChange={(evento) => cambiarCampo('estado', evento.target.value)}
                  >
                    {ESTADOS_CLIENTE.map((item) => (
                      <option key={item.valor} value={item.valor}>
                        {item.etiqueta}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="d-flex gap-2 mt-4">
                <button type="submit" className="btn btn-primary" disabled={guardando}>
                  {guardando ? 'Guardando...' : 'Guardar cliente'}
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

      <div className="card shadow-sm clientes-card">
        <div className="card-body">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
            <h2 className="h5 mb-0">Clientes registrados</h2>
            <span className="text-secondary small">{clientes.length} empresa(s)</span>
          </div>

          <div className="mb-3">
            <label htmlFor="buscar-cliente" className="form-label">
              Buscar empresa, contacto o correo
            </label>
            <input
              id="buscar-cliente"
              type="search"
              className="form-control"
              placeholder="Escribe el nombre de una empresa..."
              value={busqueda}
              onChange={(evento) => setBusqueda(evento.target.value)}
            />
          </div>

          <div className="table-responsive">
            <table className="table table-hover align-middle">
              <thead>
                <tr>
                  <th>Empresa</th>
                  <th>Contacto</th>
                  <th>Correo</th>
                  <th>Teléfono</th>
                  <th>País</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {clientes.map((cliente) => (
                  <tr key={cliente.id}>
                    <td className="fw-semibold">{cliente.empresa}</td>
                    <td>{cliente.contacto}</td>
                    <td>{cliente.correo}</td>
                    <td>{cliente.telefono || '—'}</td>
                    <td>{cliente.pais || '—'}</td>
                    <td>
                      <EstadoBadge valor={cliente.estado} lista={ESTADOS_CLIENTE} />
                    </td>
                    <td>
                      <div className="d-flex gap-2">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-primary"
                          onClick={() => abrirEdicion(cliente)}
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger"
                          onClick={() => eliminarCliente(cliente)}
                        >
                          Eliminar
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {!cargando && clientes.length === 0 && (
            <p className="alert alert-info mb-0" role="status">
              No se encontraron clientes con ese criterio de búsqueda.
            </p>
          )}

          {cargando && (
            <p className="text-secondary mb-0" role="status">
              Cargando clientes...
            </p>
          )}
        </div>
      </div>
    </section>
  )
}

export default Clientes
