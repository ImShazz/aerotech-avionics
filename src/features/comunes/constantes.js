export const CATEGORIAS = [
  { valor: 'NAVEGACION', etiqueta: 'Navegación' },
  { valor: 'COMUNICACIONES', etiqueta: 'Comunicaciones' },
  { valor: 'INSTRUMENTACION', etiqueta: 'Instrumentación' },
  { valor: 'UAV', etiqueta: 'UAV' },
  { valor: 'CONECTIVIDAD', etiqueta: 'Conectividad' },
  { valor: 'DEFENSA', etiqueta: 'Defensa' },
]

export const ESTADOS_COMPONENTE = [
  { valor: 'DISPONIBLE', etiqueta: 'Disponible', clase: 'success' },
  { valor: 'EN_MANTENIMIENTO', etiqueta: 'En mantenimiento', clase: 'warning' },
  { valor: 'AGOTADO', etiqueta: 'Agotado', clase: 'secondary' },
  { valor: 'DESCONTINUADO', etiqueta: 'Descontinuado', clase: 'dark' },
]

export const ESTADOS_PEDIDO = [
  { valor: 'PENDIENTE', etiqueta: 'Pendiente', clase: 'warning' },
  { valor: 'APROBADO', etiqueta: 'Aprobado', clase: 'info' },
  { valor: 'ENVIADO', etiqueta: 'Enviado', clase: 'primary' },
  { valor: 'ENTREGADO', etiqueta: 'Entregado', clase: 'success' },
  { valor: 'RECHAZADO', etiqueta: 'Rechazado', clase: 'danger' },
  { valor: 'CANCELADO', etiqueta: 'Cancelado', clase: 'secondary' },
  { valor: 'DEVUELTO', etiqueta: 'Devuelto', clase: 'dark' },
]

export const ESTADOS_DEVOLUCION = [
  { valor: 'SOLICITADA', etiqueta: 'Solicitada', clase: 'warning' },
  { valor: 'APROBADA', etiqueta: 'Aprobada', clase: 'info' },
  { valor: 'RECHAZADA', etiqueta: 'Rechazada', clase: 'danger' },
  { valor: 'COMPLETADA', etiqueta: 'Completada', clase: 'success' },
]

export const ESTADOS_PROYECTO = [
  { valor: 'PLANIFICACION', etiqueta: 'Planificación', clase: 'info' },
  { valor: 'EN_EJECUCION', etiqueta: 'En ejecución', clase: 'primary' },
  { valor: 'FINALIZADO', etiqueta: 'Finalizado', clase: 'success' },
  { valor: 'CANCELADO', etiqueta: 'Cancelado', clase: 'secondary' },
]

export const ESTADOS_CLIENTE = [
  { valor: 'ACTIVO', etiqueta: 'Activo', clase: 'success' },
  { valor: 'INACTIVO', etiqueta: 'Inactivo', clase: 'secondary' },
]

export const ROLES = [
  { valor: 'ADMIN', etiqueta: 'Administrador' },
  { valor: 'VENDEDOR', etiqueta: 'Vendedor' },
  { valor: 'CLIENTE', etiqueta: 'Cliente' },
]

export const TASA_IVA = 0.19

export function etiquetaDe(lista, valor) {
  return lista.find((item) => item.valor === valor)?.etiqueta ?? valor ?? '—'
}

export function claseDe(lista, valor) {
  return lista.find((item) => item.valor === valor)?.clase ?? 'secondary'
}

export function formatearMoneda(valor) {
  const numero = Number(valor ?? 0)
  return new Intl.NumberFormat('es-CL', {
    style: 'currency',
    currency: 'CLP',
    maximumFractionDigits: 0,
  }).format(numero)
}

export function formatearFecha(valor) {
  if (!valor) return '—'
  const fecha = new Date(valor)
  if (Number.isNaN(fecha.getTime())) return '—'
  return new Intl.DateTimeFormat('es-CL', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(fecha)
}

export function formatearFechaHora(valor) {
  if (!valor) return '—'
  const fecha = new Date(valor)
  if (Number.isNaN(fecha.getTime())) return '—'
  return new Intl.DateTimeFormat('es-CL', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(fecha)
}
