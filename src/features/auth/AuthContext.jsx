import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'

import { configurarApi, setAccessToken } from '../../services/api'
import { authService } from '../../services/authService'

/**
 * Sesion del portal AeroTech.
 *
 * El access token JWT vive solo en memoria (nunca en localStorage).
 * El refresh token vive en una cookie HttpOnly manejada por Spring,
 * por lo que al recargar la pagina se reconstruye la sesion con
 * POST /api/tienda/sesion/refresh.
 */
const AuthContext = createContext({
  usuario: null,
  cargando: false,
  iniciarSesion: async () => {},
  cerrarSesion: async () => {},
  tieneRol: () => false,
})

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null)
  const [cargando, setCargando] = useState(true)
  const refrescoPromesa = useRef(null)

  const limpiarSesion = useCallback(() => {
    setAccessToken(null)
    setUsuario(null)
  }, [])

  useEffect(() => {
    configurarApi({
      onRefresh: async () => {
        const data = await authService.refresh()
        if (data?.accessToken) setAccessToken(data.accessToken)
        if (data?.usuario) setUsuario(data.usuario)
        return Boolean(data?.accessToken)
      },
      onUnauthorized: limpiarSesion,
    })
  }, [limpiarSesion])

  useEffect(() => {
    // En desarrollo StrictMode monta el efecto dos veces. Compartimos la
    // misma promesa de refresh para no rotar el token dos veces (deteccion
    // de reuso) y para que el segundo montaje tambien cierre "cargando".
    if (!refrescoPromesa.current) {
      // Una visita sin cookie es anónima y el servidor responde 401.
      refrescoPromesa.current = authService.refresh().catch(() => null)
    }

    let activo = true

    refrescoPromesa.current
      .then((data) => {
        if (activo && data?.accessToken) setAccessToken(data.accessToken)
        if (activo && data?.usuario) setUsuario(data.usuario)
      })
      .finally(() => {
        if (activo) setCargando(false)
      })

    return () => {
      activo = false
    }
  }, [])

  const iniciarSesion = useCallback(async (email, password) => {
    const data = await authService.login(email, password)
    if (data?.accessToken) setAccessToken(data.accessToken)
    setUsuario(data.usuario)
    return data.usuario
  }, [])

  const cerrarSesion = useCallback(async () => {
    try {
      await authService.logout()
    } finally {
      limpiarSesion()
    }
  }, [limpiarSesion])

  const valor = useMemo(
    () => ({
      usuario,
      cargando,
      iniciarSesion,
      cerrarSesion,
      tieneRol: (...roles) => Boolean(usuario && roles.includes(usuario.rol)),
      esInterno: Boolean(usuario && usuario.rol !== 'CLIENTE'),
    }),
    [usuario, cargando, iniciarSesion, cerrarSesion]
  )

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>
}

export function useAuth() {
  return useContext(AuthContext)
}

export default AuthContext
