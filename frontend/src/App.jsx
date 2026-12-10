import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAuth0 } from '@auth0/auth0-react'
import Layout from './components/layout/Layout'
import Dashboard from './pages/Dashboard'
import Entries from './pages/Entries'
import Exits from './pages/Exits'
import Lots from './pages/Lots'
import Farmers from './pages/Farmers'
import Traders from './pages/Traders'
import Products from './pages/Products'
import LoginPage from './pages/LoginPage'
import NoAccess from './pages/NoAccess'
import Expenses from './pages/Expenses'
import Reports from './pages/Reports'
import { useRole } from './services/roles'

function ProtectedRoute({ children }) {
  const { isAuthenticated, isLoading } = useAuth0()
  const { hasAccess } = useRole()

  if (isLoading) {
    return (
      <div className="loading-screen">
        <div className="loading-spinner" />
        <span>Cargando...</span>
      </div>
    )
  }

  if (!isAuthenticated) return <Navigate to="/login" replace />
  // Estar autenticado no basta: hace falta uno de los dos roles de la bodega
  return hasAccess ? children : <NoAccess />
}

function OwnerOnly({ children }) {
  const { isOwner } = useRole()
  return isOwner ? children : <Navigate to="/" replace />
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <Layout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Dashboard />} />
          <Route path="entradas" element={<Entries />} />
          <Route path="salidas" element={<Exits />} />
          <Route path="inventario" element={<Lots />} />
          <Route path="lotes" element={<Navigate to="/inventario" replace />} />
          <Route path="gastos" element={<Expenses />} />
          <Route path="reportes" element={<OwnerOnly><Reports /></OwnerOnly>} />
          <Route path="cosecheros" element={<Farmers />} />
          <Route path="negociantes" element={<Traders />} />
          <Route path="productos" element={<Products />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}