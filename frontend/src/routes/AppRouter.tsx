import { Routes, Route, Navigate } from 'react-router-dom'
import { ProtectedRoute, PublicRoute } from './ProtectedRoute'
import { AppLayout } from '@/layouts/AppLayout'

// Auth
import { LoginPage }    from '@/pages/auth/LoginPage'
import { RegisterPage } from '@/pages/auth/RegisterPage'

// Core
import { DashboardPage }    from '@/pages/dashboard/DashboardPage'
import { EstadisticasPage } from '@/pages/estadisticas/EstadisticasPage'
import { ReportesPage }     from '@/pages/reportes/ReportesPage'
import { PerfilPage }       from '@/pages/perfil/PerfilPage'

// Gestión
import { ClientesPage }      from '@/pages/clientes/ClientesPage'
import { ClienteDetailPage } from '@/pages/clientes/ClienteDetailPage'
import { MascotasPage }      from '@/pages/mascotas/MascotasPage'
import { MascotaDetailPage } from '@/pages/mascotas/MascotaDetailPage'
import { CitasPage }         from '@/pages/citas/CitasPage'

// Clínica
import { ConsultasPage }   from '@/pages/consultas/ConsultasPage'
import { CirugiaPage }     from '@/pages/cirugia/CirugiaPage'
import { LaboratorioPage } from '@/pages/laboratorio/LaboratorioPage'
import { FarmaciaPage }    from '@/pages/farmacia/FarmaciaPage'
import { HistorialPage }   from '@/pages/historial/HistorialPage'

// Admin
import { FacturacionPage }      from '@/pages/facturacion/FacturacionPage'
import { UsuariosPage }         from '@/pages/usuarios/UsuariosPage'
import { GestionUsuariosPage }  from '@/pages/usuarios/GestionUsuariosPage'
import { SolicitudesPage }       from '@/pages/usuarios/SolicitudesPage'

export function AppRouter() {
  return (
    <Routes>
      {/* Public */}
      <Route element={<PublicRoute />}>
        <Route path="/login"    element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>

      {/* Protected */}
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/dashboard"    element={<DashboardPage />} />
          <Route path="/estadisticas" element={<EstadisticasPage />} />
          <Route path="/perfil"       element={<PerfilPage />} />
          <Route path="/reportes"     element={<ReportesPage />} />

          <Route path="/clientes"     element={<ClientesPage />} />
          <Route path="/clientes/:id" element={<ClienteDetailPage />} />
          <Route path="/mascotas"     element={<MascotasPage />} />
          <Route path="/mascotas/:id" element={<MascotaDetailPage />} />
          <Route path="/citas"        element={<CitasPage />} />

          <Route path="/consultas"            element={<ConsultasPage />} />
          <Route path="/cirugia"              element={<CirugiaPage />} />
          <Route path="/laboratorio"          element={<LaboratorioPage />} />
          <Route path="/farmacia"             element={<FarmaciaPage />} />
          <Route path="/historial/:mascotaId" element={<HistorialPage />} />

          <Route path="/facturacion"       element={<FacturacionPage />} />
          <Route path="/reportes"          element={<ReportesPage />} />
          <Route path="/usuarios"          element={<UsuariosPage />} />
          <Route path="/gestion-usuarios"  element={<GestionUsuariosPage />} />
          <Route path="/solicitudes"       element={<SolicitudesPage />} />
        </Route>
      </Route>

      <Route path="/"  element={<Navigate to="/dashboard" replace />} />
      <Route path="*"  element={<Navigate to="/dashboard" replace />} />
    </Routes>
  )
}
