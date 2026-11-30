export function EstadoBadge({ valor, lista, className = '' }) {
  const item = lista.find((elemento) => elemento.valor === valor)
  const etiqueta = item?.etiqueta ?? valor ?? '—'
  const clase = item?.clase ?? 'secondary'

  return (
    <span className={`badge bg-${clase} ${className}`.trim()}>
      {etiqueta}
    </span>
  )
}

export default EstadoBadge
