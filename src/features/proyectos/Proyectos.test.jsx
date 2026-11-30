import { describe, it, expect, vi, beforeEach } from 'vitest'
import '@testing-library/jest-dom/vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'

import Proyectos from './Proyectos'
import { proyectoService } from '../../services/proyectoService'
import { clienteService } from '../../services/clienteService'

vi.mock('../../services/proyectoService', () => ({
  proyectoService: {
    listar: vi.fn(),
    obtener: vi.fn(),
    crear: vi.fn(),
    actualizar: vi.fn(),
    eliminar: vi.fn(),
  },
}))

vi.mock('../../services/clienteService', () => ({
  clienteService: {
    listar: vi.fn(),
  },
}))

const PROYECTOS = [
  {
    id: 1,
    nombre: 'Modernización de aviónica',
    descripcion: 'Integración de nuevos sistemas',
    clienteId: 10,
    clienteNombre: 'AeroSur Ingeniería',
    estado: 'EN_EJECUCION',
    presupuesto: 150000000,
    fechaInicio: '2026-01-15',
    fechaEntrega: '2026-08-30',
  },
  {
    id: 2,
    nombre: 'Programa UAV Austral',
    descripcion: null,
    clienteId: 11,
    clienteNombre: 'Andes Aerospace',
    estado: 'PLANIFICACION',
    presupuesto: null,
    fechaInicio: null,
    fechaEntrega: null,
  },
]

function respuesta(contenido) {
  return {
    contenido,
    pagina: 0,
    tamanio: 10,
    totalElementos: contenido.length,
    totalPaginas: contenido.length > 0 ? 1 : 0,
  }
}

async function renderizar() {
  render(<Proyectos />)
  await screen.findByText('Modernización de aviónica')
}

describe('Gestión de Proyectos', () => {
  beforeEach(() => {
    clienteService.listar.mockResolvedValue(
      respuesta([
        { id: 10, empresa: 'AeroSur Ingeniería' },
        { id: 11, empresa: 'Andes Aerospace' },
      ])
    )
    proyectoService.listar.mockResolvedValue(respuesta(PROYECTOS))
    proyectoService.crear.mockResolvedValue({ id: 3 })
    proyectoService.actualizar.mockResolvedValue({ id: 1 })
    proyectoService.eliminar.mockResolvedValue(null)
  })

  it('muestra el título de gestión de proyectos', async () => {
    await renderizar()

    expect(
      screen.getByRole('heading', { name: /gestión de proyectos/i })
    ).toBeInTheDocument()
  })

  it('muestra los proyectos entregados por la API en la tabla', async () => {
    await renderizar()

    expect(screen.getByText('Modernización de aviónica')).toBeInTheDocument()
    expect(screen.getByText('Programa UAV Austral')).toBeInTheDocument()
    expect(screen.getAllByText('AeroSur Ingeniería').length).toBeGreaterThan(0)
    expect(proyectoService.listar).toHaveBeenCalled()
  })

  it('abre y cierra el formulario de nuevo proyecto', async () => {
    await renderizar()

    fireEvent.click(screen.getByRole('button', { name: /nuevo proyecto/i }))

    expect(screen.getByText(/registrar nuevo proyecto/i)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /cancelar/i }))

    expect(
      screen.queryByText(/registrar nuevo proyecto/i)
    ).not.toBeInTheDocument()
  })

  it('registra un nuevo proyecto mediante el servicio', async () => {
    await renderizar()

    fireEvent.click(screen.getByRole('button', { name: /nuevo proyecto/i }))

    fireEvent.change(screen.getByLabelText(/nombre del proyecto/i), {
      target: { value: 'Proyecto de prueba Vitest' },
    })

    fireEvent.change(screen.getByLabelText(/empresa cliente/i), {
      target: { value: '10' },
    })

    fireEvent.click(screen.getByRole('button', { name: /guardar proyecto/i }))

    await waitFor(() => {
      expect(proyectoService.crear).toHaveBeenCalledTimes(1)
    })

    expect(proyectoService.crear).toHaveBeenCalledWith(
      expect.objectContaining({
        nombre: 'Proyecto de prueba Vitest',
        clienteId: 10,
      })
    )
  })

  it('elimina un proyecto al confirmar', async () => {
    const confirmacion = vi.spyOn(window, 'confirm').mockReturnValue(true)

    await renderizar()

    fireEvent.click(screen.getAllByRole('button', { name: /eliminar/i })[0])

    await waitFor(() => {
      expect(proyectoService.eliminar).toHaveBeenCalledWith(1)
    })

    expect(confirmacion).toHaveBeenCalled()
  })

  it('permite seleccionar una empresa cliente registrada', async () => {
    await renderizar()

    fireEvent.click(screen.getByRole('button', { name: /nuevo proyecto/i }))

    expect(
      screen.getByRole('option', { name: 'Andes Aerospace' })
    ).toBeInTheDocument()

    const selector = screen.getByLabelText(/empresa cliente/i)
    fireEvent.change(selector, { target: { value: '11' } })

    expect(selector).toHaveValue('11')
  })
})
