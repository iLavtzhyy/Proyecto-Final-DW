import { useParams, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, Mail, Phone, MapPin, PawPrint, Plus } from 'lucide-react'
import { clienteService, mascotaService } from '@/services'
import { Button, Badge, Skeleton, EmptyState } from '@/components/ui'
import { formatDate, getEspecieEmoji } from '@/utils'

export function ClienteDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const clienteId = Number(id)

  const { data: cliente, isLoading } = useQuery({
    queryKey: ['cliente', clienteId],
    queryFn: () => clienteService.getById(clienteId),
    enabled: !!clienteId,
  })

  const { data: mascotas } = useQuery({
    queryKey: ['mascotas', clienteId],
    queryFn: () => mascotaService.getAll({ clienteId }),
    enabled: !!clienteId,
  })

  if (isLoading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-60 w-full" />
      </div>
    )
  }

  if (!cliente) return <p className="text-slate-500">Cliente no encontrado.</p>

  return (
    <div className="space-y-5">
      {/* Back + header */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate(-1)}
          className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-500 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div>
          <h1 className="page-title">{cliente.nombreCompleto}</h1>
          <p className="page-subtitle">Detalle del propietario</p>
        </div>
      </div>

      {/* Info card */}
      <div className="card p-5">
        <div className="flex items-start justify-between flex-wrap gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-primary-100 dark:bg-primary-900/30
                            flex items-center justify-center text-primary-700 dark:text-primary-400
                            text-2xl font-bold">
              {cliente.nombreCompleto.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
            </div>
            <div>
              <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
                {cliente.nombreCompleto}
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                CI: {cliente.documentoIdentidad ?? 'No registrado'}
              </p>
              <Badge variant={cliente.isActive ? 'success' : 'danger'} className="mt-1">
                {cliente.isActive ? 'Activo' : 'Inactivo'}
              </Badge>
            </div>
          </div>
          <p className="text-xs text-slate-400 dark:text-slate-500">
            Registrado el {formatDate(cliente.createdAt)}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-5 pt-5 border-t border-slate-100 dark:border-slate-700">
          <div className="flex items-center gap-2.5 text-sm">
            <Mail className="w-4 h-4 text-slate-400 shrink-0" />
            <span className="text-slate-700 dark:text-slate-300 truncate">{cliente.email}</span>
          </div>
          {cliente.telefono && (
            <div className="flex items-center gap-2.5 text-sm">
              <Phone className="w-4 h-4 text-slate-400 shrink-0" />
              <span className="text-slate-700 dark:text-slate-300">{cliente.telefono}</span>
            </div>
          )}
          {(cliente.direccion || cliente.ciudad) && (
            <div className="flex items-center gap-2.5 text-sm">
              <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
              <span className="text-slate-700 dark:text-slate-300 truncate">
                {[cliente.direccion, cliente.ciudad].filter(Boolean).join(', ')}
              </span>
            </div>
          )}
        </div>

        {cliente.notas && (
          <div className="mt-4 p-3 rounded-xl bg-slate-50 dark:bg-slate-700/50">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Notas</p>
            <p className="text-sm text-slate-700 dark:text-slate-300">{cliente.notas}</p>
          </div>
        )}
      </div>

      {/* Mascotas */}
      <div className="card p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-slate-900 dark:text-white flex items-center gap-2">
            <PawPrint className="w-4 h-4 text-primary-500" />
            Mascotas ({mascotas?.data.length ?? 0})
          </h3>
          <Button
            size="sm"
            icon={<Plus className="w-3.5 h-3.5" />}
            onClick={() => navigate('/mascotas')}
          >
            Agregar
          </Button>
        </div>

        {mascotas?.data.length === 0 ? (
          <EmptyState
            title="Sin mascotas registradas"
            description="Este cliente aún no tiene mascotas."
            icon={<PawPrint className="w-6 h-6" />}
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {mascotas?.data.map(m => (
              <button
                key={m.id}
                onClick={() => navigate(`/mascotas/${m.id}`)}
                className="flex items-center gap-3 p-3.5 rounded-xl border border-slate-100
                           dark:border-slate-700 hover:border-primary-300 dark:hover:border-primary-600
                           hover:shadow-card-hover transition-all text-left group"
              >
                <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-700 flex items-center
                                justify-center text-xl shrink-0">
                  {getEspecieEmoji(m.especie)}
                </div>
                <div className="min-w-0">
                  <p className="font-medium text-slate-900 dark:text-white text-sm group-hover:text-primary-600
                                dark:group-hover:text-primary-400 transition-colors truncate">
                    {m.nombre}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {m.especie} {m.raza ? `· ${m.raza}` : ''}
                  </p>
                  {m.pesoActualKg && (
                    <p className="text-xs text-slate-400 dark:text-slate-500">{m.pesoActualKg} kg</p>
                  )}
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
