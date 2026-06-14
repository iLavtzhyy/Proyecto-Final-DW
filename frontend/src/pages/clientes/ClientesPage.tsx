import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Plus, Pencil, Trash2, Eye, Users } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { clienteService } from '@/services'
import {
  Button, Modal, Input, Textarea, SearchBar,
  Pagination, ConfirmDialog, Badge, EmptyState, Skeleton
} from '@/components/ui'
import { formatDate, getApiError } from '@/utils'
import { useRole } from '@/routes/ProtectedRoute'
import type { CreateClienteDto } from '@/types'

const schema = z.object({
  nombre: z.string().min(1, 'Requerido').max(100),
  apellido: z.string().min(1, 'Requerido').max(100),
  email: z.string().email('Email inválido'),
  telefono: z.string().optional(),
  direccion: z.string().optional(),
  ciudad: z.string().optional(),
  documentoIdentidad: z.string().optional(),
  notas: z.string().optional(),
})
type FormData = z.infer<typeof schema>

export function ClientesPage() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editId, setEditId] = useState<number | null>(null)
  const [deleteId, setDeleteId] = useState<number | null>(null)
  const navigate = useNavigate()
  const { canDelete, canCreate } = useRole()
  const qc = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['clientes', page, search],
    queryFn: () => clienteService.getAll({ page, pageSize: 10, search }),
  })

  const { register, handleSubmit, reset, setValue, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  })

  const createMutation = useMutation({
    mutationFn: (dto: CreateClienteDto) => clienteService.create(dto),
    onSuccess: () => {
      toast.success('Cliente creado exitosamente')
      qc.invalidateQueries({ queryKey: ['clientes'] })
      closeModal()
    },
    onError: (e) => toast.error(getApiError(e)),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, dto }: { id: number; dto: Partial<CreateClienteDto> }) =>
      clienteService.update(id, { ...dto, isActive: true }),
    onSuccess: () => {
      toast.success('Cliente actualizado')
      qc.invalidateQueries({ queryKey: ['clientes'] })
      closeModal()
    },
    onError: (e) => toast.error(getApiError(e)),
  })

  const deleteMutation = useMutation({
    mutationFn: clienteService.delete,
    onSuccess: () => {
      toast.success('Cliente eliminado')
      qc.invalidateQueries({ queryKey: ['clientes'] })
      setDeleteId(null)
    },
    onError: (e) => toast.error(getApiError(e)),
  })

  const openCreate = () => { reset(); setEditId(null); setModalOpen(true) }

  const openEdit = async (id: number) => {
    try {
      const c = await clienteService.getById(id)
      setValue('nombre', c.nombre)
      setValue('apellido', c.apellido)
      setValue('email', c.email)
      setValue('telefono', c.telefono ?? '')
      setValue('direccion', c.direccion ?? '')
      setValue('ciudad', c.ciudad ?? '')
      setValue('documentoIdentidad', c.documentoIdentidad ?? '')
      setValue('notas', c.notas ?? '')
      setEditId(id)
      setModalOpen(true)
    } catch (e) { toast.error(getApiError(e)) }
  }

  const closeModal = () => { setModalOpen(false); setEditId(null); reset() }

  const onSubmit = (data: FormData) => {
    if (editId) updateMutation.mutate({ id: editId, dto: data })
    else createMutation.mutate(data)
  }

  const isSaving = createMutation.isPending || updateMutation.isPending

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="page-title">Clientes</h1>
          <p className="page-subtitle">Gestión de propietarios de mascotas</p>
        </div>
        {canCreate && <Button icon={<Plus className="w-4 h-4" />} onClick={openCreate}>
          Nuevo Cliente
        </Button>}
      </div>

      {/* Toolbar */}
      <div className="card p-4">
        <SearchBar
          value={search}
          onChange={(v) => { setSearch(v); setPage(1) }}
          placeholder="Buscar por nombre, email, documento..."
          className="max-w-sm"
        />
      </div>

      {/* Table */}
      <div className="card overflow-hidden p-0">
        <div className="table-container">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-700/50">
                {['Cliente', 'Email', 'Teléfono', 'Ciudad', 'Mascotas', 'Estado', 'Registro', ''].map(h => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-slate-500
                                          dark:text-slate-400 uppercase tracking-wider whitespace-nowrap">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
              {isLoading
                ? Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i}>
                      {Array.from({ length: 8 }).map((_, j) => (
                        <td key={j} className="px-4 py-3">
                          <Skeleton className="h-4 w-full" />
                        </td>
                      ))}
                    </tr>
                  ))
                : data?.data.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-primary-100 dark:bg-primary-900/30
                                          flex items-center justify-center text-primary-700 dark:text-primary-400
                                          text-xs font-semibold shrink-0">
                            {c.nombreCompleto.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                          </div>
                          <span className="font-medium text-slate-900 dark:text-white">{c.nombreCompleto}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{c.email}</td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{c.telefono ?? '—'}</td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{c.ciudad ?? '—'}</td>
                      <td className="px-4 py-3">
                        <Badge variant="info">{c.totalMascotas} 🐾</Badge>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={c.isActive ? 'success' : 'danger'}>
                          {c.isActive ? 'Activo' : 'Inactivo'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {formatDate(c.createdAt)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1 justify-end">
                          <button
                            onClick={() => navigate(`/clientes/${c.id}`)}
                            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700
                                       text-slate-500 hover:text-primary-600 transition-colors"
                            title="Ver detalle"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => openEdit(c.id)}
                            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700
                                       text-slate-500 hover:text-primary-600 transition-colors"
                            title="Editar"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          {canDelete && <button
                            onClick={() => setDeleteId(c.id)}
                            className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20
                                       text-slate-500 hover:text-red-600 transition-colors"
                            title="Eliminar"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>}
                        </div>
                      </td>
                    </tr>
                  ))
              }
            </tbody>
          </table>
          {!isLoading && data?.data.length === 0 && (
            <EmptyState
              title="No se encontraron clientes"
              description="Intenta cambiar el término de búsqueda o crea un nuevo cliente."
              icon={<Users className="w-7 h-7" />}
              action={<Button onClick={openCreate} icon={<Plus className="w-4 h-4" />}>Nuevo Cliente</Button>}
            />
          )}
        </div>

        {data && data.totalPages > 1 && (
          <div className="px-4 border-t border-slate-100 dark:border-slate-700">
            <Pagination
              currentPage={data.currentPage}
              totalPages={data.totalPages}
              totalItems={data.totalItems}
              pageSize={10}
              onPageChange={setPage}
            />
          </div>
        )}
      </div>

      {/* Create/Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={closeModal}
        title={editId ? 'Editar Cliente' : 'Nuevo Cliente'}
        size="lg"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input label="Nombre *" error={errors.nombre?.message} {...register('nombre')} placeholder="Juan" />
            <Input label="Apellido *" error={errors.apellido?.message} {...register('apellido')} placeholder="Pérez" />
          </div>
          <Input label="Email *" type="email" error={errors.email?.message} {...register('email')} placeholder="juan@email.com" />
          <div className="grid grid-cols-2 gap-4">
            <Input label="Teléfono" {...register('telefono')} placeholder="+593-99-..." />
            <Input label="Ciudad" {...register('ciudad')} placeholder="Quito" />
          </div>
          <Input label="Dirección" {...register('direccion')} placeholder="Av. Amazonas N15-23" />
          <Input label="Documento de Identidad" {...register('documentoIdentidad')} placeholder="1712345678" />
          <Textarea label="Notas" {...register('notas')} placeholder="Observaciones adicionales..." />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" type="button" onClick={closeModal}>Cancelar</Button>
            <Button type="submit" loading={isSaving}>
              {editId ? 'Guardar Cambios' : 'Crear Cliente'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirm */}
      <ConfirmDialog
        isOpen={deleteId !== null}
        onClose={() => setDeleteId(null)}
        onConfirm={() => deleteId && deleteMutation.mutate(deleteId)}
        title="Eliminar Cliente"
        description="¿Estás seguro de que deseas eliminar este cliente? Esta acción no se puede deshacer."
        loading={deleteMutation.isPending}
      />
    </div>
  )
}
