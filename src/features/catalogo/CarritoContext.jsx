import { createContext, useContext, useEffect, useMemo, useState } from 'react'

import { TASA_IVA } from '../comunes/constantes'

const CLAVE = 'aerotech-carrito'

const CarritoContext = createContext({
  items: [],
  cantidadTotal: 0,
  subtotal: 0,
  impuesto: 0,
  total: 0,
  agregar: () => {},
  cambiarCantidad: () => {},
  quitar: () => {},
  vaciar: () => {},
})

function leerCarrito() {
  try {
    const guardado = sessionStorage.getItem(CLAVE)
    const datos = guardado ? JSON.parse(guardado) : []
    return Array.isArray(datos) ? datos : []
  } catch {
    return []
  }
}

export function CarritoProvider({ children }) {
  const [items, setItems] = useState(leerCarrito)

  useEffect(() => {
    try {
      sessionStorage.setItem(CLAVE, JSON.stringify(items))
    } catch {
      // El carrito funciona igual en memoria si sessionStorage no esta disponible.
    }
  }, [items])

  function agregar(componente, cantidad = 1) {
    setItems((actuales) => {
      const existente = actuales.find((item) => item.componente.id === componente.id)
      const stock = Number(componente.stock ?? 0)

      if (existente) {
        const nuevaCantidad = Math.min(existente.cantidad + cantidad, stock)
        return actuales.map((item) =>
          item.componente.id === componente.id
            ? { ...item, cantidad: nuevaCantidad }
            : item
        )
      }

      if (stock <= 0) return actuales
      return [...actuales, { componente, cantidad: Math.min(cantidad, stock) }]
    })
  }

  function cambiarCantidad(componenteId, cantidad) {
    setItems((actuales) =>
      actuales
        .map((item) => {
          if (item.componente.id !== componenteId) return item
          const stock = Number(item.componente.stock ?? 0)
          return { ...item, cantidad: Math.max(0, Math.min(cantidad, stock)) }
        })
        .filter((item) => item.cantidad > 0)
    )
  }

  function quitar(componenteId) {
    setItems((actuales) =>
      actuales.filter((item) => item.componente.id !== componenteId)
    )
  }

  function vaciar() {
    setItems([])
  }

  const valor = useMemo(() => {
    const subtotal = items.reduce(
      (suma, item) => suma + Number(item.componente.precio) * item.cantidad,
      0
    )
    const impuesto = Math.round(subtotal * TASA_IVA * 100) / 100

    return {
      items,
      cantidadTotal: items.reduce((suma, item) => suma + item.cantidad, 0),
      subtotal,
      impuesto,
      total: subtotal + impuesto,
      agregar,
      cambiarCantidad,
      quitar,
      vaciar,
    }
  }, [items])

  return (
    <CarritoContext.Provider value={valor}>{children}</CarritoContext.Provider>
  )
}

export function useCarrito() {
  return useContext(CarritoContext)
}

export default CarritoContext
