import { useState, useEffect, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Plus, PawPrint, Grid3X3, List, Search } from 'lucide-react'
import toast from 'react-hot-toast'
import { mascotaService, clienteService } from '@/services'
import {
  Button, Modal, Input, Select, Textarea,
  Pagination, ConfirmDialog, EmptyState, Skeleton
} from '@/components/ui'
import { AnimeMascotCard } from '@/components/ui/AnimeMascotCard'
import { PetAvatar } from '@/components/ui/PetAvatar'
import { getApiError } from '@/utils'
import { useRole } from '@/routes/ProtectedRoute'
import { loadAnime } from '@/utils/anime'
import type { CreateMascotaDto } from '@/types'

const schema = z.object({
  nombre:              z.string().min(1, 'Requerido'),
  especie:             z.string().min(1, 'Requerido'),
  raza:                z.string().optional(),
  sexo:                z.string().min(1, 'Requerido'),
  fechaNacimiento:     z.string().optional(),
  pesoActualKg:        z.coerce.number().positive().optional().or(z.literal('')),
  colorPelaje:         z.string().optional(),
  esterilizado:        z.boolean().default(false),
  alergias:            z.string().optional(),
  enfermedadesCronicas:z.string().optional(),
  observaciones:       z.string().optional(),
  clienteId:           z.coerce.number().min(1, 'Selecciona propietario'),
})
type FormData = z.infer<typeof schema>

const ESPECIES = ['Perro','Gato','Ave','Conejo','Reptil','Otro']

export function MascotasPage() {
  const [page, setPage]         = useState(1)
  const [search, setSearch]     = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')
  const [modalOpen, setModalOpen] = useState(false)
  const [editId, setEditId]     = useState<number | null>(null)
  const [deleteId, setDeleteId] = useState<number | null>(null)
  const qc                      = useQueryClient()
  const { canDelete, canCreate } = useRole()

  // Refs para animaciones
  const headerRef   = useRef<HTMLDivElement>(null)
  const toolbarRef  = useRef<HTMLDivElement>(null)
  const searchRef   = useRef<HTMLInputElement>(null)

  // Debounce search
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 350)
    return () => clearTimeout(t)
  }, [search])

  // ── Entrada de página con Anime.js timeline ───────────────────────────────
  useEffect(() => {
    loadAnime().then(anime => {
      if (!anime) return
      const tl = anime.timeline({ easing: 'easeOutExpo' })
      tl.add({ targets: headerRef.current,  opacity: [0,1], translateY: [-12,0], duration: 400 })
        .add({ targets: toolbarRef.current, opacity: [0,1], translateY: [-8,0],  duration: 350 }, '-=200')
    })
  }, [])

  // ── Animación al cambiar entre grid/list ──────────────────────────────────
  const handleViewToggle = async (mode: 'grid' | 'list') => {
    const anime = await loadAnime()
    if (anime) {
      const items = document.querySelectorAll('.mascota-item')
      await anime({ targets: Array.from(items), opacity: [1, 0], translateY: [0, -10], duration: 180, easing: 'easeInQuad' }).finished
    }
    setViewMode(mode)
  }

  const { data, isLoading } = useQuery({
    queryKey: ['mascotas', page, debouncedSearch],
    queryFn: () => mascotaService.getAll({ page, pageSize: 12, search: debouncedSearch }),
  })

  const { data: clientes } = useQuery({
    queryKey: ['clientes-all'],
    queryFn: () => clienteService.getAll({ pageSize: 200 }),
  })

  const { register, handleSubmit, reset, setValue, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { esterilizado: false },
  })

  const createMutation = useMutation({
    mutationFn: (dto: CreateMascotaDto) => mascotaService.create(dto),
    onSuccess: async () => {
      toast.success('Mascota registrada exitosamente')
      qc.invalidateQueries({ queryKey: ['mascotas'] })
      closeModal()
      // Animar nueva card cuando aparezca
      await new Promise(r => setTimeout(r, 100))
      const anime = await loadAnime()
      if (anime) {
        const cards = document.querySelectorAll('.mascota-item')
        const last = cards[cards.length - 1]
        if (last) {
          anime({ targets: last, scale: [1.08, 1], duration: 500, easing: 'easeOutElastic(1,.6)' })
        }
      }
    },
    onError: (e) => toast.error(getApiError(e)),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, dto }: { id: number; dto: Partial<CreateMascotaDto> }) =>
      mascotaService.update(id, { ...dto, isActive: true }),
    onSuccess: () => { toast.success('Mascota actualizada'); qc.invalidateQueries({ queryKey: ['mascotas'] }); closeModal() },
    onError: (e) => toast.error(getApiError(e)),
  })

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      // Animar salida antes de eliminar
      const el = document.querySelector(`[data-mascota-id="${id}"]`)
      if (el) {
        const anime = await loadAnime()
        if (anime) {
          await anime({ targets: el, opacity: [1,0], scale: [1,0.8], duration: 300, easing: 'easeInBack' }).finished
        }
      }
      return mascotaService.delete(id)
    },
    onSuccess: () => { toast.success('Mascota eliminada'); qc.invalidateQueries({ queryKey: ['mascotas'] }); setDeleteId(null) },
    onError: (e) => toast.error(getApiError(e)),
  })

  const openCreate = () => { reset({ esterilizado: false }); setEditId(null); setModalOpen(true) }

  const openEdit = async (id: number) => {
    try {
      const m = await mascotaService.getById(id)
      setValue('nombre', m.nombre); setValue('especie', m.especie)
      setValue('raza', m.raza ?? ''); setValue('sexo', m.sexo)
      setValue('fechaNacimiento', m.fechaNacimiento ? m.fechaNacimiento.split('T')[0] : '')
      setValue('pesoActualKg', m.pesoActualKg ?? '')
      setValue('colorPelaje', m.colorPelaje ?? ''); setValue('esterilizado', m.esterilizado)
      setValue('alergias', m.alergias ?? ''); setValue('enfermedadesCronicas', m.enfermedadesCronicas ?? '')
      setValue('observaciones', m.observaciones ?? ''); setValue('clienteId', m.clienteId)
      setEditId(id); setModalOpen(true)
    } catch (e) { toast.error(getApiError(e)) }
  }

  const closeModal = () => { setModalOpen(false); setEditId(null); reset() }

  const onSubmit = (data: FormData) => {
    const dto: CreateMascotaDto = {
      ...data,
      pesoActualKg: data.pesoActualKg ? Number(data.pesoActualKg) : undefined,
    }
    if (editId) updateMutation.mutate({ id: editId, dto })
    else createMutation.mutate(dto)
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div ref={headerRef} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        style={{ opacity: 0 }}>
        <div>
          <h1 className="page-title">Mascotas</h1>
          <p className="page-subtitle">
            {data ? `${data.totalItems} pacientes registrados` : 'Gestión de pacientes veterinarios'}
          </p>
        </div>
        {canCreate && (
          <Button icon={<Plus className="w-4 h-4"/>} onClick={openCreate}>
            Nueva Mascota
          </Button>
        )}
      </div>

      {/* Toolbar */}
      <div ref={toolbarRef} className="card p-3 flex flex-wrap items-center gap-3"
        style={{ opacity: 0 }}>
        {/* Search con animación de foco */}
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400"/>
          <input
            ref={searchRef}
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1) }}
            placeholder="Buscar por nombre, especie, raza, propietario..."
            className="input-field pl-9 w-full"
            onFocus={async () => {
              const anime = await loadAnime()
              if (anime && searchRef.current) {
                anime({ targets: searchRef.current, scale: [1, 1.01, 1], duration: 300, easing: 'easeOutElastic(1,.8)' })
              }
            }}
          />
        </div>

        {/* View toggle */}
        <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-700 rounded-lg p-1">
          <button onClick={() => handleViewToggle('grid')}
            className={`p-1.5 rounded-md transition-colors ${viewMode==='grid' ? 'bg-white dark:bg-slate-600 shadow-sm text-slate-900 dark:text-white' : 'text-slate-500'}`}>
            <Grid3X3 className="w-4 h-4"/>
          </button>
          <button onClick={() => handleViewToggle('list')}
            className={`p-1.5 rounded-md transition-colors ${viewMode==='list' ? 'bg-white dark:bg-slate-600 shadow-sm text-slate-900 dark:text-white' : 'text-slate-500'}`}>
            <List className="w-4 h-4"/>
          </button>
        </div>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {Array.from({ length: 10 }).map((_, i) => (
            <Skeleton key={i} className="h-44 rounded-xl"/>
          ))}
        </div>
      ) : !data?.data.length ? (
        <div className="card p-0">
          <EmptyState
            title="No se encontraron mascotas"
            description={debouncedSearch ? 'Intenta con otro término de búsqueda.' : 'Registra la primera mascota.'}
            icon={<PawPrint className="w-7 h-7"/>}
            action={canCreate ? <Button onClick={openCreate} icon={<Plus className="w-4 h-4"/>}>Nueva Mascota</Button> : undefined}
          />
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {data.data.map((m, i) => (
            <div key={m.id} data-mascota-id={m.id} className="mascota-item">
              <AnimeMascotCard
                mascota={m}
                index={i}
                onEdit={openEdit}
                onDelete={setDeleteId}
                canDelete={canDelete}
              />
            </div>
          ))}
        </div>
      ) : (
        /* List view */
        <div className="card overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-700/50">
                  {['Mascota','Especie','Propietario','Sexo','Edad','Peso','Estado','Acciones'].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-slate-500
                                            dark:text-slate-400 uppercase tracking-wider whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                {data.data.map((m, i) => (
                  <tr key={m.id} data-mascota-id={m.id}
                    className="mascota-item hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <PetAvatar especie={m.especie} fotoUrl={m.fotoUrl} nombre={m.nombre} className="h-8 w-8 shrink-0 rounded-lg" />
                        <span className="font-medium text-slate-900 dark:text-white">{m.nombre}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                      {m.especie}{m.raza ? ` · ${m.raza}` : ''}
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{m.nombreCliente}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{m.sexo}</td>
                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400">
                      {m.edadAnios != null ? `${m.edadAnios}a` : '—'}
                    </td>
                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400">
                      {m.pesoActualKg ? `${m.pesoActualKg} kg` : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`badge ${m.isActive ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'}`}>
                        {m.isActive ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <button onClick={() => window.location.href = `/mascotas/${m.id}`}
                          className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-500 hover:text-primary-600 transition-colors">
                          <Search className="w-3.5 h-3.5"/>
                        </button>
                        <button onClick={() => openEdit(m.id)}
                          className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-500 hover:text-primary-600 transition-colors">
                          <List className="w-3.5 h-3.5"/>
                        </button>
                        {canDelete && (
                          <button onClick={() => setDeleteId(m.id)}
                            className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 text-slate-500 hover:text-red-600 transition-colors">
                            <span className="text-xs">✕</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Pagination */}
      {data && data.totalPages > 1 && (
        <div className="card p-4">
          <Pagination currentPage={data.currentPage} totalPages={data.totalPages}
            totalItems={data.totalItems} pageSize={12} onPageChange={setPage}/>
        </div>
      )}

      {/* Modal crear/editar */}
      <Modal isOpen={modalOpen} onClose={closeModal}
        title={editId ? 'Editar Mascota' : 'Nueva Mascota'} size="xl">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input label="Nombre *" error={errors.nombre?.message} {...register('nombre')} placeholder="Max"/>
            <Select label="Especie *" error={errors.especie?.message} {...register('especie')}>
              <option value="">Seleccionar...</option>
              {ESPECIES.map(e => <option key={e} value={e}>{e}</option>)}
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input label="Raza" {...register('raza')} placeholder="Labrador, Persa..."/>
            <Select label="Sexo *" error={errors.sexo?.message} {...register('sexo')}>
              <option value="">Seleccionar...</option>
              <option value="Macho">Macho</option>
              <option value="Hembra">Hembra</option>
            </Select>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <Input label="Fecha Nacimiento" type="date" {...register('fechaNacimiento')}/>
            <Input label="Peso (kg)" type="number" step="0.1" {...register('pesoActualKg')} placeholder="12.5"/>
            <Input label="Color/Pelaje" {...register('colorPelaje')} placeholder="Negro, Dorado..."/>
          </div>
          <Select label="Propietario *" error={errors.clienteId?.message} {...register('clienteId')}>
            <option value="">Seleccionar propietario...</option>
            {clientes?.data.map(c => <option key={c.id} value={c.id}>{c.nombreCompleto}</option>)}
          </Select>
          <div className="grid grid-cols-2 gap-4">
            <Textarea label="Alergias" {...register('alergias')} placeholder="Ninguna conocida..." rows={2}/>
            <Textarea label="Enfermedades Crónicas" {...register('enfermedadesCronicas')} placeholder="Ninguna..." rows={2}/>
          </div>
          <Textarea label="Observaciones" {...register('observaciones')} placeholder="Notas adicionales..." rows={2}/>
          <div className="flex items-center gap-2">
            <input type="checkbox" id="esterilizado" {...register('esterilizado')}
              className="w-4 h-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500"/>
            <label htmlFor="esterilizado" className="text-sm text-slate-700 dark:text-slate-300">
              Esterilizado/Castrado
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" type="button" onClick={closeModal}>Cancelar</Button>
            <Button type="submit" loading={createMutation.isPending || updateMutation.isPending}>
              {editId ? 'Guardar Cambios' : 'Registrar Mascota'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog isOpen={deleteId !== null} onClose={() => setDeleteId(null)}
        onConfirm={() => deleteId && deleteMutation.mutate(deleteId)}
        title="Eliminar Mascota" description="¿Estás seguro de que deseas eliminar esta mascota?"
        loading={deleteMutation.isPending}/>
    </div>
  )
}
