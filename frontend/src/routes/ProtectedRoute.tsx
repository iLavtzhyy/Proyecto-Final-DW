import { Navigate, Outlet } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import type { UserRole } from '@/types'

interface ProtectedRouteProps { allowedRoles?: UserRole[] }

export function ProtectedRoute({ allowedRoles }: ProtectedRouteProps) {
  const { isAuthenticated, user } = useAuthStore()
  if (!isAuthenticated) return <Navigate to="/login" replace />
  if (allowedRoles && user && !allowedRoles.includes(user.rol as UserRole))
    return <Navigate to="/dashboard" replace />
  return <Outlet />
}

export function PublicRoute() {
  const { isAuthenticated } = useAuthStore()
  return isAuthenticated ? <Navigate to="/dashboard" replace /> : <Outlet />
}

// ─── Role Hooks ────────────────────────────────────────────────────────────────
// ┌─────────────────────────────┬───────┬────────────┬──────────┐
// │ Acción                      │ Admin │ Veterinario│ Recepción│
// ├─────────────────────────────┼───────┼────────────┼──────────┤
// │ Ver todo                    │  ✅   │     ✅     │    ✅    │
// │ Crear clientes/citas/mascotas│  ✅   │     ❌     │    ✅    │
// │ Editar registros             │  ✅   │     ❌     │    ✅    │
// │ Eliminar registros           │  ✅   │     ❌     │    ✅    │
// │ Registrar consultas médicas  │  ✅   │     ✅     │    ❌    │
// │ Gestionar usuarios (CRUD)    │  ✅   │     ❌     │    ❌    │
// └─────────────────────────────┴───────┴────────────┴──────────┘

export function useRole() {
  const { user } = useAuthStore()
  const rol = (user?.rol ?? '') as string

  return {
    isAdmin:     rol === 'Admin',
    isVet:       rol === 'Veterinario',
    isRecepcion: rol === 'Recepcion',
    // Crear/editar/eliminar fichas clínicas
    canCreate:   rol === 'Admin' || rol === 'Recepcion',
    canEdit:     rol === 'Admin' || rol === 'Recepcion',
    canDelete:   rol === 'Admin' || rol === 'Recepcion',
    // Registrar consultas, historial y vacunas (Admin Y Veterinario)
    canAddHistorial: rol === 'Admin' || rol === 'Veterinario',
    canAddVacuna:    rol === 'Admin' || rol === 'Veterinario',
    // Solo Admin gestiona usuarios del sistema
    canManageUsers: rol === 'Admin',
    rol,
  }
}
