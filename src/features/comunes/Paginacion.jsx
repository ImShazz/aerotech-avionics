export function Paginacion({ pagina, totalPaginas, onCambiar }) {
  if (!totalPaginas || totalPaginas <= 1) return null

  const paginas = []
  const desde = Math.max(0, pagina - 2)
  const hasta = Math.min(totalPaginas - 1, pagina + 2)

  for (let indice = desde; indice <= hasta; indice += 1) {
    paginas.push(indice)
  }

  return (
    <nav aria-label="Paginación" className="mt-4">
      <ul className="pagination justify-content-center mb-0">
        <li className={`page-item ${pagina === 0 ? 'disabled' : ''}`}>
          <button
            type="button"
            className="page-link"
            onClick={() => onCambiar(pagina - 1)}
            disabled={pagina === 0}
          >
            Anterior
          </button>
        </li>

        {paginas.map((indice) => (
          <li
            key={indice}
            className={`page-item ${indice === pagina ? 'active' : ''}`}
          >
            <button
              type="button"
              className="page-link"
              onClick={() => onCambiar(indice)}
            >
              {indice + 1}
            </button>
          </li>
        ))}

        <li className={`page-item ${pagina >= totalPaginas - 1 ? 'disabled' : ''}`}>
          <button
            type="button"
            className="page-link"
            onClick={() => onCambiar(pagina + 1)}
            disabled={pagina >= totalPaginas - 1}
          >
            Siguiente
          </button>
        </li>
      </ul>
    </nav>
  )
}

export default Paginacion
