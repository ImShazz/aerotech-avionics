import { Routes, Route, Navigate } from 'react-router'

import Navbar from './components/layout/Navbar'
import Footer from './components/layout/Footer'
import ScrollToHash from './components/ScrollToHash'

import Home from './pages/Home/Home'
import Nosotros from './pages/Nosotros/Nosotros'
import Contacto from './pages/Contacto/Contacto'

import Tecnologias from './features/tecnologias/Tecnologias'
import Componentes from './features/componentes/Componentes'

import Dashboard from './features/admin/Dashboard'
import ReportesVentas from './features/admin/ReportesVentas'
import Clientes from './features/clientes/Clientes'
import Proyectos from './features/proyectos/Proyectos'
import Usuarios from './features/usuarios/Usuarios'

import { AuthProvider } from './features/auth/AuthContext'
import ProtectedRoute from './features/auth/ProtectedRoute'
import Login from './features/auth/Login'

import { CarritoProvider } from './features/catalogo/CarritoContext'
import Catalogo from './features/catalogo/Catalogo'
import Carrito from './features/pedidos/Carrito'
import Pedidos from './features/pedidos/Pedidos'

import './App.css'

function App() {
  return (
    <AuthProvider>
      <CarritoProvider>
        <ScrollToHash />

        <Navbar />

        <Routes>
          {/* Portal público */}
          <Route path="/" element={<Home />} />
          <Route path="/nosotros" element={<Nosotros />} />
          <Route path="/contacto" element={<Contacto />} />
          <Route path="/tecnologias" element={<Tecnologias />} />

          {/* Catálogo y sesión */}
          <Route path="/catalogo" element={<Catalogo />} />
          <Route path="/login" element={<Login />} />

          {/* Área autenticada (cualquier rol) */}
          <Route
            path="/carrito"
            element={
              <ProtectedRoute>
                <Carrito />
              </ProtectedRoute>
            }
          />
          <Route
            path="/pedidos"
            element={
              <ProtectedRoute>
                <Pedidos />
              </ProtectedRoute>
            }
          />
          <Route
            path="/proyectos"
            element={
              <ProtectedRoute>
                <Proyectos />
              </ProtectedRoute>
            }
          />

          {/* Panel interno: ADMIN y VENDEDOR */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute roles={['ADMIN', 'VENDEDOR']}>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/reportes"
            element={
              <ProtectedRoute roles={['ADMIN', 'VENDEDOR']}>
                <ReportesVentas />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/componentes"
            element={
              <ProtectedRoute roles={['ADMIN', 'VENDEDOR']}>
                <Componentes />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/proyectos"
            element={
              <ProtectedRoute roles={['ADMIN', 'VENDEDOR']}>
                <Proyectos />
              </ProtectedRoute>
            }
          />
          <Route
            path="/clientes"
            element={
              <ProtectedRoute roles={['ADMIN', 'VENDEDOR']}>
                <Clientes />
              </ProtectedRoute>
            }
          />

          {/* Administración de usuarios: solo ADMIN */}
          <Route
            path="/admin/usuarios"
            element={
              <ProtectedRoute roles={['ADMIN']}>
                <Usuarios />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>

        <Footer />
      </CarritoProvider>
    </AuthProvider>
  )
}

export default App
