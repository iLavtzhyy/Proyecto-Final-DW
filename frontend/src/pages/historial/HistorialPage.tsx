import { useParams, Navigate } from 'react-router-dom'

// Redirect to mascota detail with historial tab pre-selected
export function HistorialPage() {
  const { mascotaId } = useParams<{ mascotaId: string }>()
  return <Navigate to={`/mascotas/${mascotaId}`} replace />
}
