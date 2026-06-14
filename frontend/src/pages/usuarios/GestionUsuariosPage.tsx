import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  UserPlus, Pencil, Shield, Stethoscope,
  Phone, Mail, Eye, EyeOff, CheckCircle, XCircle
} from 'lucide-react'
import { Navigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { useAuthStore } from '@/store/authStore'
import { usuarioService } from '@/services'
import api from '@/services/api'
import { Card, Modal, Button, Input, Select, Badge, Skeleton } from '@/components/ui'
import { getInitials, formatDate, getApiError } from '@/utils'

// ─── Esquema validación ───────────────────────────────────────────────────────
const crearSchema = z.object({
  nombre:   z.string().min(2, 'Mínimo 2 caracteres').max(100),
  apellido: z.string().min(2, 'Mínimo 2 caracteres').max(100),
  email:    z.string().email('Email inválido'),
  password: z.string()
    .min(8,  'Mínimo 8 caracteres')
    .regex(/[A-Z]/,    'Debe incluir una mayúscula')
    .regex(/[0-9]/,    'Debe incluir un número')
    .regex(/[!@#$%^&*]/, 'Debe incluir un carácter especial (!@#$%^&*)'),
  confirmPassword: z.string(),
  rol:      z.enum(['Admin','Veterinario','Recepcion'], { message: 'Selecciona un rol' }),
  telefono: z.string().optional(),
}).refine(d => d.password === d.confirmPassword, {
  message: 'Las contraseñas no coinciden',
  path: ['confirmPassword'],
})

type CrearForm = z.infer<typeof crearSchema>

// ─── Colores por rol ──────────────────────────────────────────────────────────
const rolConfig: Record<string,{ color:string; icon:React.ReactNode; label:string; perms:string[] }> = {
  Admin: {
    color: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
    icon: <Shield className="w-3.5 h-3.5"/>,
    label: 'Administrador',
    perms: ['Ver todo','Crear/Editar/Eliminar','Gestionar usuarios','Reportes completos','Facturación'],
  },
  Veterinario: {
    color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
    icon: <Stethoscope className="w-3.5 h-3.5"/>,
    label: 'Veterinario',
    perms: ['Ver todo','Registrar consultas médicas','Ver historial','Ver vacunas','Sin eliminación'],
  },
  Recepcion: {
    color: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
    icon: <Phone className="w-3.5 h-3.5"/>,
    label: 'Recepción',
    perms: ['Ver todo','Crear clientes y mascotas','Agendar citas','Eliminar pacientes','Sin consultas médicas'],
  },
}

export function GestionUsuariosPage() {
  const { user } = useAuthStore()

  const [modalOpen, setModalOpen]   = useState(false)
  const [showPass, setShowPass]     = useState(false)
  const [showPass2, setShowPass2]   = useState(false)
  const [editId, setEditId]         = useState<number | null>(null)
  const qc = useQueryClient()

  const { data: usuarios, isLoading } = useQuery({
    queryKey: ['usuarios'],
    queryFn: usuarioService.getAll,
  })

  const lista: any[] = Array.isArray(usuarios) ? usuarios : []

  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm<CrearForm>({
    resolver: zodResolver(crearSchema),
    defaultValues: { rol: 'Recepcion' },
  })
  const rolSeleccionado = watch('rol')

  // ── Crear usuario ─────────────────────────────────────────────────────────
  const crearMutation = useMutation({
    mutationFn: (data: CrearForm) =>
      api.post('/auth/register', {
        nombre: data.nombre, apellido: data.apellido,
        email: data.email, password: data.password,
        rol: data.rol, telefono: data.telefono,
      }).then(r => r.data),
    onSuccess: (_, data) => {
      toast.success(`✅ Usuario ${data.nombre} ${data.apellido} creado como ${rolConfig[data.rol].label}`)
      qc.invalidateQueries({ queryKey: ['usuarios'] })
      setModalOpen(false)
      reset()
    },
    onError: (e) => toast.error(getApiError(e)),
  })

  // ── Activar / Desactivar ──────────────────────────────────────────────────
  const toggleActivoMutation = useMutation({
    mutationFn: ({ id, isActive, nombre, apellido, telefono }: any) =>
      usuarioService.update(id, { nombre, apellido, telefono, isActive: !isActive }),
    onSuccess: () => {
      toast.success('Estado del usuario actualizado')
      qc.invalidateQueries({ queryKey: ['usuarios'] })
    },
    onError: (e) => toast.error(getApiError(e)),
  })

  const onSubmit = (data: CrearForm) => crearMutation.mutate(data)

  const closeModal = () => { setModalOpen(false); reset(); setEditId(null) }

  const adminCount = lista.filter((u:any) => u.rol === 'Admin').length
  const vetCount   = lista.filter((u:any) => u.rol === 'Veterinario').length
  const recepCount = lista.filter((u:any) => u.rol === 'Recepcion').length

  if (user?.rol !== 'Admin') return <Navigate to="/dashboard" replace />

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="page-title">Gestión de Usuarios</h1>
          <p className="page-subtitle">Crear y administrar cuentas del personal</p>
        </div>
        <Button icon={<UserPlus className="w-4 h-4"/>} onClick={() => setModalOpen(true)}>
          Nuevo Usuario
        </Button>
      </div>

      {/* Resumen por rol */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[
          { rol:'Admin',       count:adminCount, ...rolConfig.Admin },
          { rol:'Veterinario', count:vetCount,   ...rolConfig.Veterinario },
          { rol:'Recepcion',   count:recepCount, ...rolConfig.Recepcion },
        ].map(r => (
          <Card key={r.rol} className="p-4">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${r.color}`}>
                {r.icon}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-slate-900 dark:text-white">{r.label}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {r.perms.slice(0,2).join(' · ')}
                </p>
              </div>
              <div className="text-3xl font-black text-slate-900 dark:text-white">{r.count}</div>
            </div>
          </Card>
        ))}
      </div>

      {/* Lista de usuarios */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {isLoading
          ? Array.from({length:4}).map((_,i) => <Skeleton key={i} className="h-52 rounded-xl"/>)
          : lista.map((u:any) => {
              const cfg = rolConfig[u.rol] ?? rolConfig.Recepcion
              return (
                <Card key={u.id} className="p-4 hover:shadow-card-hover transition-shadow">
                  {/* Avatar */}
                  <div className="flex flex-col items-center text-center mb-4">
                    <div className="relative">
                      <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary-400
                                      to-primary-700 flex items-center justify-center
                                      text-white font-black text-xl mb-2 shadow-md">
                        {getInitials(`${u.nombre} ${u.apellido}`)}
                      </div>
                      <div className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2
                                       border-white dark:border-slate-800
                                       ${u.isActive ? 'bg-green-500' : 'bg-slate-400'}`}/>
                    </div>
                    <p className="font-bold text-slate-900 dark:text-white mt-1">
                      {u.nombre} {u.apellido}
                    </p>
                    <span className={`badge flex items-center gap-1 mt-1.5 ${cfg.color}`}>
                      {cfg.icon} {cfg.label}
                    </span>
                  </div>

                  {/* Info */}
                  <div className="space-y-1.5 text-xs text-slate-500 dark:text-slate-400">
                    <div className="flex items-center gap-1.5 truncate">
                      <Mail className="w-3 h-3 shrink-0"/> {u.email}
                    </div>
                    {u.telefono && (
                      <div className="flex items-center gap-1.5">
                        <Phone className="w-3 h-3 shrink-0"/> {u.telefono}
                      </div>
                    )}
                  </div>

                  {/* Permisos breves */}
                  <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-700">
                    <p className="text-[10px] font-semibold text-slate-400 dark:text-slate-500
                                  uppercase tracking-wider mb-1.5">Permisos</p>
                    <div className="flex flex-wrap gap-1">
                      {cfg.perms.slice(0,3).map(p => (
                        <span key={p} className="text-[9px] bg-slate-100 dark:bg-slate-700
                                                   text-slate-600 dark:text-slate-300
                                                   px-1.5 py-0.5 rounded-md">
                          {p}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Acciones */}
                  <div className="mt-3 flex items-center gap-2">
                    <Badge variant={u.isActive ? 'success' : 'danger'} className="flex-1 justify-center">
                      {u.isActive ? '● Activo' : '● Inactivo'}
                    </Badge>
                    {u.id !== user?.id && (
                      <button
                        onClick={() => toggleActivoMutation.mutate(u)}
                        className={`p-1.5 rounded-lg transition-colors text-xs font-medium
                          ${u.isActive
                            ? 'hover:bg-red-50 dark:hover:bg-red-900/20 text-slate-500 hover:text-red-600'
                            : 'hover:bg-green-50 dark:hover:bg-green-900/20 text-slate-500 hover:text-green-600'}`}
                        title={u.isActive ? 'Desactivar usuario' : 'Activar usuario'}
                      >
                        {u.isActive
                          ? <XCircle className="w-4 h-4"/>
                          : <CheckCircle className="w-4 h-4"/>}
                      </button>
                    )}
                  </div>
                </Card>
              )
            })
        }
      </div>

      {/* Modal crear usuario */}
      <Modal isOpen={modalOpen} onClose={closeModal}
        title="Crear Nuevo Usuario" size="lg">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">

          {/* Selector de rol visual */}
          <div>
            <p className="label">Rol del Usuario *</p>
            <div className="grid grid-cols-3 gap-2">
              {(['Admin','Veterinario','Recepcion'] as const).map(r => {
                const cfg = rolConfig[r]
                const selected = rolSeleccionado === r
                return (
                  <label key={r}
                    className={`cursor-pointer rounded-xl border-2 p-3 text-center transition-all
                      ${selected
                        ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                        : 'border-slate-200 dark:border-slate-600 hover:border-primary-300'}`}>
                    <input type="radio" value={r} {...register('rol')} className="sr-only"/>
                    <div className={`mx-auto w-8 h-8 rounded-lg flex items-center justify-center
                                     mb-1.5 ${cfg.color}`}>
                      {cfg.icon}
                    </div>
                    <p className={`text-xs font-bold ${selected ? 'text-primary-700 dark:text-primary-400' : 'text-slate-700 dark:text-slate-300'}`}>
                      {cfg.label}
                    </p>
                    <ul className="mt-1.5 space-y-0.5">
                      {cfg.perms.slice(0,2).map(p => (
                        <li key={p} className="text-[9px] text-slate-500 dark:text-slate-400 leading-tight">
                          · {p}
                        </li>
                      ))}
                    </ul>
                  </label>
                )
              })}
            </div>
            {errors.rol && <p className="mt-1 text-xs text-red-500">{errors.rol.message}</p>}
          </div>

          {/* Nombre y apellido */}
          <div className="grid grid-cols-2 gap-3">
            <Input label="Nombre *" error={errors.nombre?.message}
              {...register('nombre')} placeholder="María"/>
            <Input label="Apellido *" error={errors.apellido?.message}
              {...register('apellido')} placeholder="González"/>
          </div>

          {/* Email y teléfono */}
          <div className="grid grid-cols-2 gap-3">
            <Input label="Email *" type="email" error={errors.email?.message}
              {...register('email')} placeholder="maria@vetsphere.com"/>
            <Input label="Teléfono" {...register('telefono')} placeholder="+593-99-..."/>
          </div>

          {/* Contraseña */}
          <div className="grid grid-cols-2 gap-3">
            <div className="relative">
              <Input label="Contraseña *" type={showPass ? 'text' : 'password'}
                error={errors.password?.message}
                {...register('password')} placeholder="Mínimo 8 caracteres"/>
              <button type="button" onClick={() => setShowPass(v => !v)}
                className="absolute right-3 top-[34px] text-slate-400 hover:text-slate-600">
                {showPass ? <EyeOff className="w-4 h-4"/> : <Eye className="w-4 h-4"/>}
              </button>
            </div>
            <div className="relative">
              <Input label="Confirmar contraseña *" type={showPass2 ? 'text' : 'password'}
                error={errors.confirmPassword?.message}
                {...register('confirmPassword')} placeholder="Repetir contraseña"/>
              <button type="button" onClick={() => setShowPass2(v => !v)}
                className="absolute right-3 top-[34px] text-slate-400 hover:text-slate-600">
                {showPass2 ? <EyeOff className="w-4 h-4"/> : <Eye className="w-4 h-4"/>}
              </button>
            </div>
          </div>

          {/* Indicador requisitos contraseña */}
          <div className="bg-slate-50 dark:bg-slate-700/40 rounded-xl p-3">
            <p className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2">
              Requisitos de contraseña:
            </p>
            <div className="grid grid-cols-2 gap-1">
              {[
                { label:'8+ caracteres',        ok: (watch('password')?.length ?? 0) >= 8 },
                { label:'Una mayúscula (A-Z)',   ok: /[A-Z]/.test(watch('password') ?? '') },
                { label:'Un número (0-9)',       ok: /[0-9]/.test(watch('password') ?? '') },
                { label:'Carácter especial',     ok: /[!@#$%^&*]/.test(watch('password') ?? '') },
              ].map(r => (
                <div key={r.label} className="flex items-center gap-1.5 text-xs">
                  <div className={`w-1.5 h-1.5 rounded-full ${r.ok ? 'bg-green-500' : 'bg-slate-300 dark:bg-slate-600'}`}/>
                  <span className={r.ok ? 'text-green-600 dark:text-green-400' : 'text-slate-500 dark:text-slate-400'}>
                    {r.label}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" type="button" onClick={closeModal}>Cancelar</Button>
            <Button type="submit" loading={crearMutation.isPending}
              icon={<UserPlus className="w-4 h-4"/>}>
              Crear Usuario
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
