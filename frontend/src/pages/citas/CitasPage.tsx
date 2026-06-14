import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Plus, CalendarDays, List, ChevronLeft, ChevronRight } from 'lucide-react'
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, parseISO, isToday } from 'date-fns'
import { es } from 'date-fns/locale'
import toast from 'react-hot-toast'
import { citaService, mascotaService, usuarioService } from '@/services'
import { useRole } from '@/routes/ProtectedRoute'
import { Button, Modal, Input, Select, Textarea, Badge, EmptyState, SearchBar, Pagination } from '@/components/ui'
import { estadoCitaConfig, getEspecieEmoji, getApiError, formatDateTime } from '@/utils'
import type { CreateCitaDto, EstadoCita } from '@/types'

const schema = z.object({
  fechaHora: z.string().min(1, 'Requerido'),
  motivo: z.string().min(1, 'Requerido'),
  observaciones: z.string().optional(),
  duracionMinutos: z.coerce.number().min(10).max(240),
  mascotaId: z.coerce.number().min(1, 'Seleccione una mascota'),
  veterinarioId: z.coerce.number().min(1, 'Seleccione un veterinario'),
})
type FormData = z.infer<typeof schema>

export function CitasPage() {
  const [view, setView] = useState<'list' | 'calendar'>('list')
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [estadoFilter, setEstadoFilter] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [calendarDate, setCalendarDate] = useState(new Date())
  const qc = useQueryClient()
  const { canCreate } = useRole()

  const { data, isLoading } = useQuery({
    queryKey: ['citas', page, search, estadoFilter],
    queryFn: () => citaService.getAll({ page, pageSize: 10, search, estado: estadoFilter || undefined }),
  })

  const { data: calendarCitas } = useQuery({
    queryKey: ['citas-calendario', calendarDate],
    queryFn: () => citaService.getCalendario(
      startOfMonth(calendarDate).toISOString(),
      endOfMonth(calendarDate).toISOString()
    ),
    enabled: view === 'calendar',
  })

  const { data: mascotas } = useQuery({
    queryKey: ['mascotas-all'],
    queryFn: () => mascotaService.getAll({ pageSize: 100 }),
  })

  const { data: veterinarios } = useQuery({
    queryKey: ['veterinarios'],
    queryFn: usuarioService.getVeterinarios,
  })

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { duracionMinutos: 30 },
  })

  const createMutation = useMutation({
    mutationFn: (dto: CreateCitaDto) => citaService.create(dto),
    onSuccess: () => {
      toast.success('Cita agendada exitosamente')
      qc.invalidateQueries({ queryKey: ['citas'] })
      qc.invalidateQueries({ queryKey: ['citas-calendario'] })
      setModalOpen(false); reset()
    },
    onError: (e) => toast.error(getApiError(e)),
  })

  const cambiarEstadoMutation = useMutation({
    mutationFn: ({ id, estado }: { id: number; estado: EstadoCita }) =>
      citaService.cambiarEstado(id, estado),
    onSuccess: () => {
      toast.success('Estado actualizado')
      qc.invalidateQueries({ queryKey: ['citas'] })
    },
    onError: (e) => toast.error(getApiError(e)),
  })

  const ESTADOS: EstadoCita[] = ['Pendiente', 'Confirmada', 'EnConsulta', 'Completada', 'Cancelada', 'NoShow']

  const onSubmit = (data: FormData) => createMutation.mutate(data)

  // Calendar helpers
  const daysInMonth = eachDayOfInterval({
    start: startOfMonth(calendarDate),
    end: endOfMonth(calendarDate),
  })

  const getCitasForDay = (day: Date) =>
    calendarCitas?.filter(c => isSameDay(parseISO(c.fechaHora), day)) ?? []

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="page-title">Citas</h1>
          <p className="page-subtitle">Agenda y gestión de citas médicas</p>
        </div>
        <div className="flex items-center gap-2">
          {/* View toggle */}
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-700 rounded-lg p-1">
            <button onClick={() => setView('list')}
              className={`p-1.5 rounded-md transition-colors ${view === 'list' ? 'bg-white dark:bg-slate-600 shadow-sm text-slate-900 dark:text-white' : 'text-slate-500'}`}>
              <List className="w-4 h-4" />
            </button>
            <button onClick={() => setView('calendar')}
              className={`p-1.5 rounded-md transition-colors ${view === 'calendar' ? 'bg-white dark:bg-slate-600 shadow-sm text-slate-900 dark:text-white' : 'text-slate-500'}`}>
              <CalendarDays className="w-4 h-4" />
            </button>
          </div>
          {canCreate && <Button icon={<Plus className="w-4 h-4" />} onClick={() => setModalOpen(true)}>Nueva Cita</Button>}
        </div>
      </div>

      {view === 'list' ? (
        <>
          {/* Filters */}
          <div className="card p-4 flex flex-wrap gap-3">
            <SearchBar value={search} onChange={(v) => { setSearch(v); setPage(1) }}
              placeholder="Buscar por mascota, cliente..." className="flex-1 min-w-48" />
            <select
              value={estadoFilter}
              onChange={e => { setEstadoFilter(e.target.value); setPage(1) }}
              className="input-field w-40"
            >
              <option value="">Todos los estados</option>
              {ESTADOS.map(e => (
                <option key={e} value={e}>{estadoCitaConfig[e].label}</option>
              ))}
            </select>
          </div>

          {/* Table */}
          <div className="card overflow-hidden p-0">
            <div className="table-container">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-700/50">
                    {['Fecha y Hora', 'Mascota', 'Propietario', 'Veterinario', 'Motivo', 'Estado', 'Acciones'].map(h => (
                      <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-slate-500
                                              dark:text-slate-400 uppercase tracking-wider whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                  {isLoading ? (
                    Array.from({ length: 5 }).map((_, i) => (
                      <tr key={i}>{Array.from({ length: 7 }).map((_, j) => (
                        <td key={j} className="px-4 py-3"><div className="h-4 bg-slate-200 dark:bg-slate-700 rounded animate-pulse" /></td>
                      ))}</tr>
                    ))
                  ) : data?.data.map(c => {
                    const cfg = estadoCitaConfig[c.estado as EstadoCita]
                    return (
                      <tr key={c.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
                        <td className="px-4 py-3 whitespace-nowrap">
                          <p className="text-xs font-semibold text-primary-600 dark:text-primary-400">
                            {format(parseISO(c.fechaHora), 'HH:mm')}
                          </p>
                          <p className="text-xs text-slate-500 capitalize">
                            {format(parseISO(c.fechaHora), 'EEE dd/MM/yy', { locale: es })}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <span className="font-medium text-slate-900 dark:text-white">
                            {getEspecieEmoji(c.especieMascota)} {c.nombreMascota}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{c.nombreCliente}</td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{c.nombreVeterinario}</td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-400 max-w-[150px] truncate">{c.motivo}</td>
                        <td className="px-4 py-3">
                          <span className={`badge ${cfg?.color}`}>{cfg?.label}</span>
                        </td>
                        <td className="px-4 py-3">
                          <select
                            defaultValue={c.estado}
                            onChange={e => cambiarEstadoMutation.mutate({ id: c.id, estado: e.target.value as EstadoCita })}
                            className="text-xs border border-slate-200 dark:border-slate-600 rounded-lg px-2 py-1
                                       bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 cursor-pointer"
                          >
                            {ESTADOS.map(e => (
                              <option key={e} value={e}>{estadoCitaConfig[e].label}</option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
              {!isLoading && data?.data.length === 0 && (
                <EmptyState title="No se encontraron citas"
                  description="Agenda una nueva cita para comenzar."
                  icon={<CalendarDays className="w-7 h-7" />}
                  action={<Button onClick={() => setModalOpen(true)} icon={<Plus className="w-4 h-4" />}>Nueva Cita</Button>} />
              )}
            </div>
            {data && data.totalPages > 1 && (
              <div className="px-4 border-t border-slate-100 dark:border-slate-700">
                <Pagination currentPage={data.currentPage} totalPages={data.totalPages}
                  totalItems={data.totalItems} pageSize={10} onPageChange={setPage} />
              </div>
            )}
          </div>
        </>
      ) : (
        /* Calendar view */
        <div className="card p-5">
          {/* Calendar nav */}
          <div className="flex items-center justify-between mb-5">
            <button onClick={() => setCalendarDate(d => new Date(d.getFullYear(), d.getMonth() - 1))}
              className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-500 transition-colors">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <h3 className="font-semibold text-slate-900 dark:text-white capitalize">
              {format(calendarDate, 'MMMM yyyy', { locale: es })}
            </h3>
            <button onClick={() => setCalendarDate(d => new Date(d.getFullYear(), d.getMonth() + 1))}
              className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-500 transition-colors">
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Day headers */}
          <div className="grid grid-cols-7 mb-2">
            {['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'].map(d => (
              <div key={d} className="text-center text-xs font-semibold text-slate-400 dark:text-slate-500 py-2">
                {d}
              </div>
            ))}
          </div>

          {/* Days grid */}
          <div className="grid grid-cols-7 gap-1">
            {/* Empty cells for day offset */}
            {Array.from({ length: startOfMonth(calendarDate).getDay() }).map((_, i) => (
              <div key={`empty-${i}`} />
            ))}

            {daysInMonth.map(day => {
              const dayCitas = getCitasForDay(day)
              return (
                <div key={day.toISOString()}
                  className={`min-h-[70px] p-1 rounded-lg border transition-colors
                    ${isToday(day)
                      ? 'border-primary-400 bg-primary-50 dark:bg-primary-900/20'
                      : 'border-slate-100 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/30'}`}
                >
                  <p className={`text-xs font-medium mb-1 w-5 h-5 rounded-full flex items-center justify-center
                    ${isToday(day)
                      ? 'bg-primary-600 text-white'
                      : 'text-slate-700 dark:text-slate-300'}`}>
                    {format(day, 'd')}
                  </p>
                  <div className="space-y-0.5">
                    {dayCitas.slice(0, 2).map(c => {
                      const cfg = estadoCitaConfig[c.estado as EstadoCita]
                      return (
                        <div key={c.id}
                          className={`text-[10px] px-1.5 py-0.5 rounded truncate ${cfg?.color}`}
                          title={`${format(parseISO(c.fechaHora), 'HH:mm')} - ${c.nombreMascota}`}>
                          {format(parseISO(c.fechaHora), 'HH:mm')} {c.nombreMascota}
                        </div>
                      )
                    })}
                    {dayCitas.length > 2 && (
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 px-1">
                        +{dayCitas.length - 2} más
                      </p>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Create Modal */}
      <Modal isOpen={modalOpen} onClose={() => { setModalOpen(false); reset() }}
        title="Nueva Cita" size="lg">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input label="Fecha y Hora *" type="datetime-local"
              error={errors.fechaHora?.message} {...register('fechaHora')} />
            <Input label="Duración (min)" type="number"
              error={errors.duracionMinutos?.message} {...register('duracionMinutos')} />
          </div>
          <Select label="Mascota *" error={errors.mascotaId?.message} {...register('mascotaId')}>
            <option value="">Seleccionar mascota...</option>
            {mascotas?.data.map(m => (
              <option key={m.id} value={m.id}>
                {getEspecieEmoji(m.especie)} {m.nombre} ({m.nombreCliente})
              </option>
            ))}
          </Select>
          <Select label="Veterinario *" error={errors.veterinarioId?.message} {...register('veterinarioId')}>
            <option value="">Seleccionar veterinario...</option>
            {veterinarios?.map(v => <option key={v.id} value={v.id}>{v.nombreCompleto}</option>)}
          </Select>
          <Input label="Motivo *" error={errors.motivo?.message}
            {...register('motivo')} placeholder="Motivo de la consulta..." />
          <Textarea label="Observaciones" {...register('observaciones')} placeholder="Notas adicionales..." />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" type="button" onClick={() => { setModalOpen(false); reset() }}>Cancelar</Button>
            <Button type="submit" loading={createMutation.isPending}>Agendar Cita</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
