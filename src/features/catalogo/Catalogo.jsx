import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import {
  Compass,
  Radio,
  Gauge,
  Plane,
  Network,
  Shield,
  Search,
  ShoppingCart,
  PackageCheck,
  LoaderCircle,
} from 'lucide-react'

import { componenteService } from '../../services/componenteService'
import {
  CATEGORIAS,
  ESTADOS_COMPONENTE,
  claseDe,
  etiquetaDe,
  formatearMoneda,
} from '../comunes/constantes'
import { Paginacion } from '../comunes/Paginacion'
import { useCarrito } from './CarritoContext'
import './Catalogo.css'

const ICONOS = {
  NAVEGACION: Compass,
  COMUNICACIONES: Radio,
  INSTRUMENTACION: Gauge,
  UAV: Plane,
  CONECTIVIDAD: Network,
  DEFENSA: Shield,
}

const TAMANIO_PAGINA = 9

function Catalogo() {
  const { cantidadTotal, agregar, items } = useCarrito()

  const [componentes, setComponentes] = useState([])
  const [pagina, setPagina] = useState(0)
  const [totalPaginas, setTotalPaginas] = useState(0)
  const [total, setTotal] = useState(0)
  const [busqueda, setBusqueda] = useState('')
  const [categoria, setCategoria] = useState('')
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [agregado, setAgregado] = useState(null)
  const temporizador = useRef(null)

  useEffect(() => {
    let activo = true
    setCargando(true)
    setError('')

    const espera = setTimeout(() => {
      componenteService
        .listar({
          q: busqueda.trim(),
          categoria,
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
          if (!activo) return
          setError(
            excepcion?.message ||
              'No fue posible cargar el catálogo. Verifica que el backend esté en línea.'
          )
        })
        .finally(() => {
          if (activo) setCargando(false)
        })
    }, 250)

    return () => {
      activo = false
      clearTimeout(espera)
    }
  }, [busqueda, categoria, pagina])

  useEffect(() => {
    return () => clearTimeout(temporizador.current)
  }, [])

  function agregarAlCarrito(componente) {
    agregar(componente)
    setAgregado(componente.id)
    clearTimeout(temporizador.current)
    temporizador.current = setTimeout(() => setAgregado(null), 2000)
  }

  function cambiarBusqueda(evento) {
    setBusqueda(evento.target.value)
    setPagina(0)
  }

  function cambiarCategoria(evento) {
    setCategoria(evento.target.value)
    setPagina(0)
  }

  function cantidadEnCarrito(id) {
    return items.find((item) => item.componente.id === id)?.cantidad ?? 0
  }

  return (
    <main className="catalogo-page">
      <header className="catalogo-hero">
        <div className="container">
          <div className="catalogo-hero-contenido">
            <div>
              <span className="catalogo-etiqueta">CATÁLOGO CORPORATIVO</span>
              <h1>Equipamiento de aviónica certificado</h1>
              <p>
                Componentes de navegación, comunicaciones, instrumentación y
                defensa para programas aeronáuticos y plataformas UAV.
              </p>
            </div>

            <div className="catalogo-hero-acciones">
              <Link to="/carrito" className="btn btn-accent">
                <ShoppingCart size={18} aria-hidden="true" />
                Ver orden de compra
                <span className="catalogo-contador">{cantidadTotal}</span>
              </Link>
              <small>
                Precios en CLP · IVA 19% calculado en el servidor
              </small>
            </div>
          </div>
        </div>
      </header>

      <section className="container py-4 py-lg-5">
        <div className="catalogo-filtros">
          <div className="catalogo-buscador">
            <Search size={18} aria-hidden="true" />
            <input
              type="search"
              className="form-control"
              aria-label="Buscar componente"
              placeholder="Buscar por nombre, código o fabricante..."
              value={busqueda}
              onChange={cambiarBusqueda}
            />
          </div>

          <select
            className="form-select"
            aria-label="Filtrar por categoría"
            value={categoria}
            onChange={cambiarCategoria}
          >
            <option value="">Todas las categorías</option>
            {CATEGORIAS.map((item) => (
              <option key={item.valor} value={item.valor}>
                {item.etiqueta}
              </option>
            ))}
          </select>

          <span className="catalogo-total">
            {total} componente{total === 1 ? '' : 's'}
          </span>
        </div>

        {error && (
          <div className="alert alert-danger" role="alert">
            {error}
          </div>
        )}

        {cargando ? (
          <div className="text-center py-5" role="status">
            <LoaderCircle size={34} className="mb-2" aria-hidden="true" />
            <p className="text-secondary">Cargando catálogo...</p>
          </div>
        ) : (
          <div className="row g-4">
            {componentes.map((componente) => {
              const Icono = ICONOS[componente.categoria] ?? Compass
              const sinStock =
                componente.stock <= 0 ||
                componente.estado === 'AGOTADO' ||
                componente.estado === 'DESCONTINUADO'
              const enCarrito = cantidadEnCarrito(componente.id)

              return (
                <div className="col-12 col-md-6 col-xl-4" key={componente.id}>
                  <article className="catalogo-tarjeta">
                    <div className="catalogo-tarjeta-cabecera">
                      <span className="catalogo-icono">
                        <Icono size={24} strokeWidth={1.6} aria-hidden="true" />
                      </span>
                      <span className="catalogo-codigo">{componente.codigo}</span>
                      <span
                        className={`badge bg-${claseDe(ESTADOS_COMPONENTE, componente.estado)}`}
                      >
                        {etiquetaDe(ESTADOS_COMPONENTE, componente.estado)}
                      </span>
                    </div>

                    <h2>{componente.nombre}</h2>
                    <p className="catalogo-fabricante">
                      {componente.fabricante || 'Fabricante no informado'} ·{' '}
                      {etiquetaDe(CATEGORIAS, componente.categoria)}
                    </p>
                    <p className="catalogo-descripcion">
                      {componente.descripcion ||
                        'Componente de aviónica para integración en plataformas aéreas.'}
                    </p>

                    <div className="catalogo-pie">
                      <div>
                        <span className="catalogo-precio">
                          {formatearMoneda(componente.precio)}
                        </span>
                        <span
                          className={`catalogo-stock ${
                            componente.stockCritico ? 'text-danger' : ''
                          }`}
                        >
                          Stock: {componente.stock} unidad
                          {componente.stock === 1 ? '' : 'es'}
                        </span>
                      </div>

                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={sinStock}
                        onClick={() => agregarAlCarrito(componente)}
                      >
                        {agregado === componente.id ? (
                          <>
                            <PackageCheck size={16} aria-hidden="true" />
                            Agregado ({enCarrito})
                          </>
                        ) : (
                          <>
                            <ShoppingCart size={16} aria-hidden="true" />
                            {sinStock ? 'Sin stock' : 'Agregar'}
                          </>
                        )}
                      </button>
                    </div>
                  </article>
                </div>
              )
            })}
          </div>
        )}

        {!cargando && componentes.length === 0 && !error && (
          <div className="alert alert-info" role="status">
            No se encontraron componentes con los filtros seleccionados.
          </div>
        )}

        <Paginacion
          pagina={pagina}
          totalPaginas={totalPaginas}
          onCambiar={setPagina}
        />
      </section>
    </main>
  )
}

export default Catalogo
