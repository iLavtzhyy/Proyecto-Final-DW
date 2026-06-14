import { ChangeEvent, useEffect, useRef, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { BookOpen, Camera, CheckCircle2, Mail, Phone, Save, ShieldCheck, UploadCloud, UserCircle } from 'lucide-react'
import toast from 'react-hot-toast'
import { Card, Button, Input, Textarea, SkeletonCard } from '@/components/ui'
import { usuarioService } from '@/services'
import { useAuthStore } from '@/store/authStore'
import { getInitials } from '@/utils'
import { loadAnime } from '@/utils/anime'

type PerfilUsuario = {
  id: number
  nombre: string
  apellido: string
  nombreCompleto: string
  email: string
  rol: string
  telefono?: string
  especialidad?: string
  biografia?: string
  fotoUrl?: string
  isActive: boolean
}

const API_ROOT = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1').replace('/api/v1', '')

const BIBLIOGRAFIA = [
  'American Veterinary Medical Association. Principles of Veterinary Medical Ethics.',
  'Merck Veterinary Manual. Clinical reference for small animal practice.',
  'WSAVA Global Nutrition Committee. Nutritional assessment guidelines.',
  'AAHA. Preventive healthcare guidelines for dogs and cats.',
  'Normativa sanitaria local aplicable a centros veterinarios y manejo de historias clinicas.',
]

export function PerfilPage() {
  const { user, setAuth, accessToken, refreshToken } = useAuthStore()
  const queryClient = useQueryClient()
  const pageRef = useRef<HTMLDivElement>(null)
  const [form, setForm] = useState({
    nombre: '',
    apellido: '',
    telefono: '',
    especialidad: '',
    biografia: '',
  })

  const { data: perfil, isLoading } = useQuery<PerfilUsuario>({
    queryKey: ['perfil-me'],
    queryFn: () => usuarioService.me(),
  })

  useEffect(() => {
    if (!perfil) return
    setForm({
      nombre: perfil.nombre ?? '',
      apellido: perfil.apellido ?? '',
      telefono: perfil.telefono ?? '',
      especialidad: perfil.especialidad ?? '',
      biografia: perfil.biografia ?? '',
    })
  }, [perfil])

  useEffect(() => {
    if (isLoading) return
    loadAnime().then(anime => {
      if (!anime || !pageRef.current) return
      anime({
        targets: pageRef.current.querySelectorAll('.profile-animate'),
        opacity: [0, 1],
        translateY: [14, 0],
        delay: anime.stagger(55),
        duration: 360,
        easing: 'easeOutCubic',
      })
    })
  }, [isLoading])

  const photoUrl = perfil?.fotoUrl ? `${API_ROOT}${perfil.fotoUrl}` : ''

  const handlePhoto = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    try {
      const res = await usuarioService.uploadMyPhoto(file)
      await queryClient.invalidateQueries({ queryKey: ['perfil-me'] })
      toast.success('Foto subida al servidor')
      if (user && accessToken && refreshToken && res.usuario) {
        setAuth({ ...user, nombre: res.usuario.nombre, apellido: res.usuario.apellido }, accessToken, refreshToken)
      }
    } catch {
      toast.error('No se pudo subir la foto')
    }
  }

  const save = async () => {
    if (!perfil) return
    try {
      const updated = await usuarioService.updateMe({
        nombre: form.nombre,
        apellido: form.apellido,
        telefono: form.telefono,
        especialidad: form.especialidad,
        biografia: form.biografia,
        isActive: perfil.isActive,
      })
      await queryClient.invalidateQueries({ queryKey: ['perfil-me'] })
      if (user && accessToken && refreshToken) {
        setAuth({ ...user, nombre: updated.nombre, apellido: updated.apellido }, accessToken, refreshToken)
      }
      toast.success('Perfil guardado en la base de datos')
    } catch {
      toast.error('No se pudo guardar el perfil')
    }
  }

  if (isLoading) {
    return <div className="grid gap-5 lg:grid-cols-[360px_1fr]"><SkeletonCard /><SkeletonCard /></div>
  }

  return (
    <div ref={pageRef} className="space-y-5">
      <div className="profile-animate flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="page-title">Mi perfil profesional</h1>
          <p className="page-subtitle">Datos reales guardados en el backend y foto subida al servidor</p>
        </div>
        <Button icon={<Save className="w-4 h-4" />} onClick={save}>Guardar perfil</Button>
      </div>

      <div className="grid gap-5 lg:grid-cols-[360px_1fr]">
        <Card className="profile-animate overflow-hidden p-0" style={{ opacity: 0 }}>
          <div className="bg-gradient-to-br from-cyan-500 to-slate-900 p-6 text-white">
            <div className="relative mx-auto h-36 w-36">
              {photoUrl ? (
                <img src={photoUrl} alt="Foto de perfil" className="h-36 w-36 rounded-2xl border-4 border-white/30 object-cover shadow-xl" />
              ) : (
                <div className="flex h-36 w-36 items-center justify-center rounded-2xl border-4 border-white/30 bg-white/15 text-4xl font-black shadow-xl">
                  {perfil ? getInitials(perfil.nombreCompleto) : 'VS'}
                </div>
              )}
              <label className="absolute -bottom-3 left-1/2 flex -translate-x-1/2 cursor-pointer items-center gap-2 rounded-lg bg-white px-3 py-2 text-xs font-bold text-slate-900 shadow-lg">
                <Camera className="h-4 w-4" />
                Subir foto
                <input type="file" accept="image/*" onChange={handlePhoto} className="hidden" />
              </label>
            </div>

            <div className="mt-8 text-center">
              <h2 className="text-2xl font-black">{form.nombre} {form.apellido}</h2>
              <p className="text-sm text-cyan-100">{perfil?.rol}</p>
              <p className="mt-1 text-xs text-white/70">{form.especialidad || 'Sin especialidad registrada'}</p>
            </div>
          </div>

          <div className="space-y-3 p-5">
            <Info icon={<Mail className="h-4 w-4" />} label="Correo" value={perfil?.email ?? ''} />
            <Info icon={<Phone className="h-4 w-4" />} label="Telefono" value={form.telefono || 'No registrado'} />
            <Info icon={<ShieldCheck className="h-4 w-4" />} label="Rol del sistema" value={perfil?.rol ?? ''} />
          </div>
        </Card>

        <div className="space-y-5">
          <Card className="profile-animate p-5" style={{ opacity: 0 }}>
            <div className="mb-4 flex items-center gap-2">
              <UserCircle className="h-5 w-5 text-primary-500" />
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">Datos editables</h2>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <Input label="Nombre" value={form.nombre} onChange={e => setForm(f => ({ ...f, nombre: e.target.value }))} />
              <Input label="Apellido" value={form.apellido} onChange={e => setForm(f => ({ ...f, apellido: e.target.value }))} />
              <Input label="Telefono" value={form.telefono} onChange={e => setForm(f => ({ ...f, telefono: e.target.value }))} />
              <Input label="Especialidad / area" value={form.especialidad} onChange={e => setForm(f => ({ ...f, especialidad: e.target.value }))} />
            </div>
            <div className="mt-3">
              <Textarea label="Presentacion profesional" value={form.biografia} onChange={e => setForm(f => ({ ...f, biografia: e.target.value }))} rows={4} />
            </div>
          </Card>

          <Card className="profile-animate p-5" style={{ opacity: 0 }}>
            <div className="mb-4 flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-primary-500" />
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">Bibliografia del proyecto</h2>
            </div>
            <div className="space-y-2">
              {BIBLIOGRAFIA.map((item, index) => (
                <div key={item} className="flex gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm dark:border-slate-700 dark:bg-slate-900/40">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-500/10 text-xs font-black text-primary-500">{index + 1}</span>
                  <span className="text-slate-700 dark:text-slate-300">{item}</span>
                </div>
              ))}
            </div>
          </Card>

          <Card className="profile-animate p-5" style={{ opacity: 0 }}>
            <div className="flex items-start gap-3">
              <div className="rounded-lg bg-emerald-500/10 p-3 text-emerald-500"><CheckCircle2 className="h-6 w-6" /></div>
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">Estado del perfil</h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Perfil sincronizado con SQL Server mediante la API de VetSphere.
                </p>
                <div className="mt-3 flex items-center gap-2 text-xs text-slate-400">
                  <UploadCloud className="h-4 w-4" />
                  Las fotos se almacenan en el servidor en uploads/perfiles.
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}

function Info({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 rounded-lg bg-slate-50 p-3 dark:bg-slate-900/40">
      <div className="text-primary-500">{icon}</div>
      <div className="min-w-0">
        <p className="text-xs text-slate-500">{label}</p>
        <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{value}</p>
      </div>
    </div>
  )
}
