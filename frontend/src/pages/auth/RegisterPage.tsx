import { useEffect, useMemo, useRef, useState } from 'react'
import { useForm, type UseFormRegisterReturn } from 'react-hook-form'
import type { ReactNode } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  MailCheck,
  Send,
  ShieldCheck,
  Stethoscope,
  UserRound,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { loadAnime, stopAnimation } from '@/utils/anime'
import api from '@/services/api'

const schema = z.object({
  nombre: z.string().min(2, 'Minimo 2 caracteres'),
  apellido: z.string().min(2, 'Minimo 2 caracteres'),
  email: z.string().email('Email invalido'),
  password: z.string()
    .min(8, 'Minimo 8 caracteres')
    .regex(/[A-Z]/, 'Incluir una mayuscula')
    .regex(/[0-9]/, 'Incluir un numero')
    .regex(/[!@#$%^&*]/, 'Incluir un caracter especial (!@#$%^&*)'),
  confirmPassword: z.string(),
  rol: z.enum(['Veterinario', 'Recepcion']),
  telefono: z.string().optional(),
  mensaje: z.string().optional(),
}).refine(d => d.password === d.confirmPassword, {
  message: 'Las contrasenas no coinciden',
  path: ['confirmPassword'],
})

type RegisterForm = z.infer<typeof schema>

const fieldClass =
  'w-full rounded-lg border border-slate-600/50 bg-slate-950/45 px-3 py-2.5 text-sm text-white outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 placeholder:text-slate-500'

export function RegisterPage() {
  const [showPass, setShowPass] = useState(false)
  const [showPass2, setShowPass2] = useState(false)
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const [sentData, setSentData] = useState<{ nombre: string; rol: string } | null>(null)

  const pageRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<RegisterForm>({
    resolver: zodResolver(schema),
    defaultValues: { rol: 'Recepcion' },
  })

  const pass = watch('password') ?? ''
  const rolVal = watch('rol')

  const passChecks = useMemo(() => [
    { label: '8+ caracteres', ok: pass.length >= 8 },
    { label: 'Mayuscula', ok: /[A-Z]/.test(pass) },
    { label: 'Numero', ok: /[0-9]/.test(pass) },
    { label: 'Especial', ok: /[!@#$%^&*]/.test(pass) },
  ], [pass])

  useEffect(() => {
    let cancelled = false

    loadAnime().then(anime => {
      if (!anime || cancelled || !pageRef.current) return

      anime({
        targets: pageRef.current.querySelectorAll('.register-animate'),
        opacity: [0, 1],
        translateY: [16, 0],
        delay: anime.stagger(55),
        duration: 420,
        easing: 'easeOutCubic',
      })
    })

    return () => {
      cancelled = true
      if (pageRef.current) stopAnimation(pageRef.current.querySelectorAll('.register-animate'))
    }
  }, [])

  const onSubmit = async (data: RegisterForm) => {
    setLoading(true)

    try {
      await api.post('/auth/request-access', {
        nombre: data.nombre.trim(),
        apellido: data.apellido.trim(),
        email: data.email.trim(),
        rol: data.rol,
        telefono: data.telefono?.trim() || null,
        mensaje: data.mensaje?.trim() || null,
      })

      setSentData({ nombre: data.nombre.trim(), rol: data.rol })
      setSent(true)
      toast.success('Solicitud enviada correctamente')

      const anime = await loadAnime()
      if (anime && panelRef.current) {
        anime({
          targets: panelRef.current,
          opacity: [0, 1],
          translateY: [14, 0],
          duration: 420,
          easing: 'easeOutCubic',
        })
      }
    } catch {
      toast.error('No se pudo enviar la solicitud. Revisa el backend e intenta otra vez.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      ref={pageRef}
      className="min-h-screen bg-[radial-gradient(circle_at_top,#123458_0%,#071323_34%,#020617_78%)] px-4 py-8 text-white"
    >
      <div className="mx-auto flex min-h-[calc(100vh-4rem)] w-full max-w-6xl items-center">
        <div className="grid w-full gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
          <section className="register-animate space-y-6">
            <Link
              to="/login"
              className="inline-flex items-center gap-2 text-sm font-semibold text-slate-300 transition hover:text-cyan-300"
            >
              <ArrowLeft className="h-4 w-4" />
              Volver al inicio de sesion
            </Link>

            <div>
              <div className="mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-500 shadow-lg shadow-cyan-500/20">
                <Stethoscope className="h-7 w-7" />
              </div>
              <h1 className="text-4xl font-black tracking-normal md:text-5xl">
                Solicitud de acceso
              </h1>
              <p className="mt-4 max-w-xl text-base leading-7 text-slate-300">
                Completa tus datos para que administracion revise tu perfil y habilite el ingreso a VetSphere.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              {[
                { icon: ShieldCheck, title: 'Revision segura', text: 'Solo personal autorizado' },
                { icon: UserRound, title: 'Roles claros', text: 'Veterinario o recepcion' },
                { icon: MailCheck, title: 'Respuesta por correo', text: 'Aviso al aprobarse' },
              ].map(item => (
                <div key={item.title} className="rounded-lg border border-white/10 bg-white/[0.06] p-4">
                  <item.icon className="mb-3 h-5 w-5 text-cyan-300" />
                  <p className="text-sm font-bold">{item.title}</p>
                  <p className="mt-1 text-xs text-slate-400">{item.text}</p>
                </div>
              ))}
            </div>
          </section>

          <section ref={panelRef} className="register-animate rounded-lg border border-white/10 bg-slate-900/80 p-5 shadow-2xl shadow-black/30 backdrop-blur md:p-7">
            {sent && sentData ? (
              <div className="py-8 text-center">
                <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full border border-emerald-400/30 bg-emerald-500/15">
                  <CheckCircle2 className="h-10 w-10 text-emerald-300" />
                </div>
                <h2 className="text-2xl font-black">Solicitud enviada</h2>
                <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-300">
                  {sentData.nombre}, tu solicitud como{' '}
                  <span className="font-semibold text-cyan-300">
                    {sentData.rol === 'Recepcion' ? 'Recepcionista' : 'Veterinario'}
                  </span>{' '}
                  fue recibida. El administrador la revisara y te contactara por correo.
                </p>
                <Link
                  to="/login"
                  className="mt-7 inline-flex items-center justify-center rounded-lg bg-cyan-500 px-5 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-cyan-300"
                >
                  Ir al login
                </Link>
              </div>
            ) : (
              <>
                <div className="mb-5">
                  <p className="text-sm font-semibold uppercase tracking-[0.16em] text-cyan-300">Nuevo usuario</p>
                  <h2 className="mt-1 text-2xl font-black">Datos de la solicitud</h2>
                </div>

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                  <div>
                    <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-400">Rol solicitado</label>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {[
                        { value: 'Recepcion', title: 'Recepcionista', text: 'Agenda, clientes y caja' },
                        { value: 'Veterinario', title: 'Veterinario', text: 'Consultas e historiales' },
                      ].map(role => (
                        <label
                          key={role.value}
                          className={`cursor-pointer rounded-lg border p-4 transition ${
                            rolVal === role.value
                              ? 'border-cyan-400 bg-cyan-400/10 text-white'
                              : 'border-slate-700 bg-slate-950/25 text-slate-300 hover:border-slate-500'
                          }`}
                        >
                          <input {...register('rol')} type="radio" value={role.value} className="sr-only" />
                          <span className="block text-sm font-bold">{role.title}</span>
                          <span className="mt-1 block text-xs text-slate-400">{role.text}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Nombre" error={errors.nombre?.message}>
                      <input {...register('nombre')} className={fieldClass} placeholder="Maria" />
                    </Field>
                    <Field label="Apellido" error={errors.apellido?.message}>
                      <input {...register('apellido')} className={fieldClass} placeholder="Gonzalez" />
                    </Field>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Email" error={errors.email?.message}>
                      <input {...register('email')} type="email" className={fieldClass} placeholder="correo@email.com" />
                    </Field>
                    <Field label="Telefono">
                      <input {...register('telefono')} className={fieldClass} placeholder="+593 99 000 0000" />
                    </Field>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Contrasena" error={errors.password?.message}>
                      <PasswordInput
                        visible={showPass}
                        onToggle={() => setShowPass(v => !v)}
                        registration={register('password')}
                      />
                    </Field>
                    <Field label="Confirmar" error={errors.confirmPassword?.message}>
                      <PasswordInput
                        visible={showPass2}
                        onToggle={() => setShowPass2(v => !v)}
                        registration={register('confirmPassword')}
                      />
                    </Field>
                  </div>

                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {passChecks.map(check => (
                      <div
                        key={check.label}
                        className={`rounded-lg border px-3 py-2 text-xs font-semibold ${
                          check.ok
                            ? 'border-emerald-400/30 bg-emerald-500/10 text-emerald-300'
                            : 'border-slate-700 bg-slate-950/25 text-slate-500'
                        }`}
                      >
                        {check.label}
                      </div>
                    ))}
                  </div>

                  <Field label="Mensaje para el administrador">
                    <textarea
                      {...register('mensaje')}
                      rows={3}
                      className={`${fieldClass} resize-none`}
                      placeholder="Experiencia, disponibilidad o comentario adicional."
                    />
                  </Field>

                  <button
                    type="submit"
                    disabled={loading}
                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-cyan-500 px-5 py-3 text-sm font-black text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Enviando solicitud...
                      </>
                    ) : (
                      <>
                        <Send className="h-4 w-4" />
                        Enviar solicitud
                      </>
                    )}
                  </button>
                </form>
              </>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}

function Field({
  label,
  error,
  children,
}: {
  label: string
  error?: string
  children: ReactNode
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-400">{label}</span>
      {children}
      {error && <span className="mt-1 block text-xs font-semibold text-red-300">{error}</span>}
    </label>
  )
}

function PasswordInput({
  visible,
  onToggle,
  registration,
}: {
  visible: boolean
  onToggle: () => void
  registration: UseFormRegisterReturn
}) {
  return (
    <div className="relative">
      <input
        {...registration}
        type={visible ? 'text' : 'password'}
        className={`${fieldClass} pr-10`}
        placeholder="********"
      />
      <button
        type="button"
        onClick={onToggle}
        className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 transition hover:bg-white/10 hover:text-white"
        aria-label={visible ? 'Ocultar contrasena' : 'Mostrar contrasena'}
      >
        {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  )
}
