import { useEffect, useState } from 'react'

import { componenteService } from '../../services/componenteService'
import {
  CATEGORIAS,
  ESTADOS_COMPONENTE,
  formatearMoneda,
} from '../comunes/constantes'
import { EstadoBadge } from '../comunes/EstadoBadge'
import { Paginacion } from '../comunes/Paginacion'
import './Componentes.css'

const FORMULARIO_VACIO = {
  codigo: '',
  nombre: '',
  categoria: 'NAVEGACION',
  descripcion: '',
  fabricante: '',
  precio: '',
  stock: '0',
  stockMinimo: '0',
  estado: 'DISPONIBLE',
}

const TAMANIO_PAGINA = 10

function Componentes() {
  const [componentes, setComponentes] = useState([])
  const [pagina, setPagina] = useState(0)
  const [totalPaginas, setTotalPaginas] = useState(0)
  const [total, setTotal] = useState(0)
  const [busqueda, setBusqueda] = useState('')
  const [filtroCategoria, setFiltroCategoria] = useState('')
  const [filtroEstado, setFiltroEstado] = useState('')
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [recarga, setRecarga] = useState(0)

  const [mostrarFormulario, setMostrarFormulario] = useState(false)
  const [idEnEdicion, setIdEnEdicion] = useState(null)
  const [formulario, setFormulario] = useState(FORMULARIO_VACIO)
  const [guardando, setGuardando] = useState(false)

  useEffect(() => {
    let activo = true
    setCargando(true)
    setError('')

    const espera = setTimeout(() => {
      componenteService
        .listar({
          q: busqueda.trim(),
          categoria: filtroCategoria,
          estado: filtroEstado,
          page: pagina,
          size: TAMANIO_PAGINA,
        })
        .then((data) => {
          if (!activo) return
          setComponentes(data.contenido ?? [])
          setTotalPaginas(data.totalPaginas ?? 0)
          setTotal(data.totalElementos ?? 0)
        })
        .catch((excepcion) => {
          if (activo) {
            setError(excepcion?.message || 'No fue posible cargar los componentes.')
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
  }, [busqueda, filtroCategoria, filtroEstado, pagina, recarga])

  function abrirNuevo() {
    setIdEnEdicion(null)
    setFormulario(FORMULARIO_VACIO)
    setMostrarFormulario(true)
    setMensaje('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function abrirEdicion(componente) {
    setIdEnEdicion(componente.id)
    setFormulario({
      codigo: componente.codigo,
      nombre: componente.nombre,
      categoria: componente.categoria,
      descripcion: componente.descripcion ?? '',
      fabricante: componente.fabricante ?? '',
      precio: String(componente.precio),
      stock: String(componente.stock),
      stockMinimo: String(componente.stockMinimo),
      estado: componente.estado,
    })
    setMostrarFormulario(true)
    setMensaje('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function cambiarCampo(campo, valor) {
    setFormulario((actual) => ({ ...actual, [campo]: valor }))
  }

  function limpiarFiltros() {
    setBusqueda('')
    setFiltroCategoria('')
    setFiltroEstado('')
    setPagina(0)
  }

  async function guardarComponente(evento) {
    evento.preventDefault()
    setError('')
    setMensaje('')

    const precio = Number(formulario.precio)
    const stock = Number(formulario.stock)
    const stockMinimo = Number(formulario.stockMinimo)

    if (!formulario.codigo.trim() || !formulario.nombre.trim()) {
      setError('El código y el nombre del componente son obligatorios.')
      return
    }

    if (!Number.isFinite(precio) || precio <= 0) {
      setError('El precio debe ser mayor que cero.')
      return
    }

    if (!Number.isInteger(stock) || stock < 0 || !Number.isInteger(stockMinimo) || stockMinimo < 0) {
      setError('El stock y el stock mínimo deben ser números enteros mayores o iguales a cero.')
      return
    }

    setGuardando(true)

    try {
      const datos = {
        codigo: formulario.codigo.trim(),
        nombre: formulario.nombre.trim(),
        categoria: formulario.categoria,
        descripcion: formulario.descripcion.trim() || null,
        fabricante: formulario.fabricante.trim() || null,
        precio,
        stock,
        stockMinimo,
        estado: formulario.estado,
      }

      if (idEnEdicion !== null) {
        await componenteService.actualizar(idEnEdicion, datos)
        setMensaje('Componente actualizado correctamente.')
      } else {
        await componenteService.crear(datos)
        setMensaje('Componente registrado correctamente.')
      }

      setMostrarFormulario(false)
      setIdEnEdicion(null)
      setFormulario(FORMULARIO_VACIO)
      setRecarga((valor) => valor + 1)
    } catch (excepcion) {
      setError(excepcion?.message || 'No fue posible guardar el componente.')
    } finally {
      setGuardando(false)
    }
  }

  async function eliminarComponente(componente) {
    const confirmado = window.confirm(
      `¿Seguro que deseas eliminar ${componente.nombre}? Si tiene pedidos asociados no se podrá eliminar.`
    )
    if (!confirmado) return

    setError('')
    setMensaje('')

    try {
      await componenteService.eliminar(componente.id)
      setMensaje(`Componente ${componente.nombre} eliminado.`)
      setRecarga((valor) => valor + 1)
    } catch (excepcion) {
      setError(
        excepcion?.message ||
          'No fue posible eliminar el componente. Considera marcarlo como DESCONTINUADO.'
      )
    }
  }

  return (
    <main className="container py-5">
      <div className="d-flex flex-wrap justify-content-between align-items-start gap-3 mb-4">
        <div>
          <h1 className="h2 mb-1">Gestión de componentes</h1>
          <p className="text-secondary mb-0">
            Administración del catálogo de componentes electrónicos aeronáuticos.
          </p>
        </div>

        <button type="button" className="btn btn-primary" onClick={abrirNuevo}>
          + Registrar componente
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
        <section id="formulario-componentes" className="card mb-5">
          <div className="card-body">
            <h2 className="h4 mb-4">
              {idEnEdicion !== null ? 'Editar componente' : 'Registrar componente'}
            </h2>

            <form onSubmit={guardarComponente} noValidate>
              <div className="row g-3">
                <div className="col-12 col-md-3">
                  <label htmlFor="componente-codigo" className="form-label">
                    Código
                  </label>
                  <input
                    id="componente-codigo"
                    type="text"
                    className="form-control"
                    maxLength={30}
                    placeholder="NAV-1001"
                    value={formulario.codigo}
                    onChange={(evento) => cambiarCampo('codigo', evento.target.value)}
                  />
                </div>

                <div className="col-12 col-md-9">
                  <label htmlFor="componente-nombre" className="form-label">
                    Nombre del componente
                  </label>
                  <input
                    id="componente-nombre"
                    type="text"
                    className="form-control"
                    maxLength={140}
                    placeholder="Ejemplo: Unidad de referencia inercial IRS-900"
                    value={formulario.nombre}
                    onChange={(evento) => cambiarCampo('nombre', evento.target.value)}
                  />
                </div>

                <div className="col-12 col-md-4">
                  <label htmlFor="componente-categoria" className="form-label">
                    Categoría
                  </label>
                  <select
                    id="componente-categoria"
                    className="form-select"
                    value={formulario.categoria}
                    onChange={(evento) => cambiarCampo('categoria', evento.target.value)}
                  >
                    {CATEGORIAS.map((item) => (
                      <option key={item.valor} value={item.valor}>
                        {item.etiqueta}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-12 col-md-4">
                  <label htmlFor="componente-fabricante" className="form-label">
                    Fabricante
                  </label>
                  <input
                    id="componente-fabricante"
                    type="text"
                    className="form-control"
                    maxLength={100}
                    value={formulario.fabricante}
                    onChange={(evento) => cambiarCampo('fabricante', evento.target.value)}
                  />
                </div>

                <div className="col-12 col-md-4">
                  <label htmlFor="componente-estado" className="form-label">
                    Estado
                  </label>
                  <select
                    id="componente-estado"
                    className="form-select"
                    value={formulario.estado}
                    onChange={(evento) => cambiarCampo('estado', evento.target.value)}
                  >
                    {ESTADOS_COMPONENTE.map((item) => (
                      <option key={item.valor} value={item.valor}>
                        {item.etiqueta}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-12">
                  <label htmlFor="componente-descripcion" className="form-label">
                    Descripción
                  </label>
                  <textarea
                    id="componente-descripcion"
                    className="form-control"
                    rows={2}
                    maxLength={600}
                    value={formulario.descripcion}
                    onChange={(evento) => cambiarCampo('descripcion', evento.target.value)}
                  />
                </div>

                <div className="col-12 col-md-4">
                  <label htmlFor="componente-precio" className="form-label">
                    Precio unitario (CLP)
                  </label>
                  <input
                    id="componente-precio"
                    type="number"
                    min="0.01"
                    step="0.01"
                    className="form-control"
                    value={formulario.precio}
                    onChange={(evento) => cambiarCampo('precio', evento.target.value)}
                  />
                </div>

                <div className="col-12 col-md-4">
                  <label htmlFor="componente-stock" className="form-label">
                    Stock disponible
                  </label>
                  <input
                    id="componente-stock"
                    type="number"
                    min="0"
                    step="1"
                    className="form-control"
                    value={formulario.stock}
                    onChange={(evento) => cambiarCampo('stock', evento.target.value)}
                  />
                </div>

                <div className="col-12 col-md-4">
                  <label htmlFor="componente-stock-minimo" className="form-label">
                    Stock mínimo
                  </label>
                  <input
                    id="componente-stock-minimo"
                    type="number"
                    min="0"
                    step="1"
                    className="form-control"
                    value={formulario.stockMinimo}
                    onChange={(evento) => cambiarCampo('stockMinimo', evento.target.value)}
                  />
                </div>
              </div>

              <div className="d-flex gap-2 mt-4">
                <button type="submit" className="btn btn-primary" disabled={guardando}>
                  {guardando
                    ? 'Guardando...'
                    : idEnEdicion !== null
                      ? 'Guardar cambios'
                      : 'Registrar componente'}
                </button>
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={() => {
                    setMostrarFormulario(false)
                    setIdEnEdicion(null)
                    setFormulario(FORMULARIO_VACIO)
                  }}
                >
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </section>
      )}

      <section className="card mb-4" aria-label="Filtros de componentes">
        <div className="card-body">
          <h2 className="h5 mb-3">Buscar y filtrar componentes</h2>

          <div className="row g-3">
            <div className="col-12 col-md-4">
              <label htmlFor="buscar-componente" className="form-label">
                Buscar
              </label>
              <input
                id="buscar-componente"
                type="search"
                className="form-control"
                placeholder="Nombre, código o fabricante"
                value={busqueda}
                onChange={(evento) => {
                  setBusqueda(evento.target.value)
                  setPagina(0)
                }}
              />
            </div>

            <div className="col-12 col-md-4">
              <label htmlFor="filtrar-categoria" className="form-label">
                Categoría
              </label>
              <select
                id="filtrar-categoria"
                className="form-select"
                value={filtroCategoria}
                onChange={(evento) => {
                  setFiltroCategoria(evento.target.value)
                  setPagina(0)
                }}
              >
                <option value="">Todas las categorías</option>
                {CATEGORIAS.map((item) => (
                  <option key={item.valor} value={item.valor}>
                    {item.etiqueta}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-12 col-md-4">
              <label htmlFor="filtrar-estado" className="form-label">
                Estado
              </label>
              <select
                id="filtrar-estado"
                className="form-select"
                value={filtroEstado}
                onChange={(evento) => {
                  setFiltroEstado(evento.target.value)
                  setPagina(0)
                }}
              >
                <option value="">Todos los estados</option>
                {ESTADOS_COMPONENTE.map((item) => (
                  <option key={item.valor} value={item.valor}>
                    {item.etiqueta}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-outline-secondary mt-3"
            onClick={limpiarFiltros}
          >
            Limpiar filtros
          </button>
        </div>
      </section>

      <section aria-label="Listado de componentes">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h2 className="h4 mb-0">Componentes registrados</h2>
          <span className="text-secondary">{total} resultado(s)</span>
        </div>

        <div className="table-responsive">
          <table className="table table-striped table-hover align-middle">
            <thead>
              <tr>
                <th scope="col">Código</th>
                <th scope="col">Nombre</th>
                <th scope="col">Categoría</th>
                <th scope="col">Fabricante</th>
                <th scope="col" className="text-end">Precio</th>
                <th scope="col" className="text-center">Stock</th>
                <th scope="col">Estado</th>
                <th scope="col">Acciones</th>
              </tr>
            </thead>

            <tbody>
              {componentes.map((componente) => (
                <tr key={componente.id}>
                  <td>
                    <code>{componente.codigo}</code>
                  </td>
                  <td>{componente.nombre}</td>
                  <td>
                    {CATEGORIAS.find((item) => item.valor === componente.categoria)
                      ?.etiqueta ?? componente.categoria}
                  </td>
                  <td>{componente.fabricante || '—'}</td>
                  <td className="text-end">{formatearMoneda(componente.precio)}</td>
                  <td className="text-center">
                    <span className={componente.stockCritico ? 'text-danger fw-bold' : ''}>
                      {componente.stock}
                    </span>
                  </td>
                  <td>
                    <EstadoBadge valor={componente.estado} lista={ESTADOS_COMPONENTE} />
                  </td>
                  <td>
                    <div className="d-flex gap-2">
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-primary"
                        onClick={() => abrirEdicion(componente)}
                      >
                        Editar
                      </button>

                      <button
                        type="button"
                        className="btn btn-sm btn-outline-danger"
                        onClick={() => eliminarComponente(componente)}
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

        {cargando && (
          <p className="text-secondary" role="status">
            Cargando componentes...
          </p>
        )}

        {!cargando && componentes.length === 0 && (
          <p role="status" className="alert alert-info">
            No se encontraron componentes con los filtros seleccionados.
          </p>
        )}
      </section>

      <Paginacion pagina={pagina} totalPaginas={totalPaginas} onCambiar={setPagina} />
    </main>
  )
}

export default Componentes
