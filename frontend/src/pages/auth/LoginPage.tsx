import { useEffect, useRef, useState } from 'react'
import type { ClipboardEvent, KeyboardEvent, ReactNode } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  ArrowLeft,
  CalendarCheck,
  CheckCircle2,
  Eye,
  EyeOff,
  HeartPulse,
  KeyRound,
  Loader2,
  LockKeyhole,
  Mail,
  PawPrint,
  RefreshCw,
  Send,
  ShieldCheck,
  Stethoscope,
} from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { useAuthStore } from '@/store/authStore'
import type { UserRole } from '@/types'
import { getApiError } from '@/utils'
import { loadAnime, stopAnimation } from '@/utils/anime'
import api from '@/services/api'

const schema = z.object({
  email: z.string().email('Email invalido'),
  password: z.string().min(6, 'Minimo 6 caracteres'),
})

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

type LoginForm = z.infer<typeof schema>
type Step = 'credentials' | '2fa' | 'forgot' | 'reset'
type PendingAuth = {
  accessToken: string
  refreshToken: string
  expiresAt: string
  usuario: {
    id: number
    nombre: string
    apellido: string
    email: string
    rol: UserRole
  }
}

const inputClass =
  'w-full rounded-lg border border-slate-600/50 bg-slate-950/45 px-3.5 py-2.5 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20'

export function LoginPage() {
  const [step, setStep] = useState<Step>('credentials')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [pendingAuth, setPendingAuth] = useState<PendingAuth | null>(null)
  const [codeInputs, setCodeInputs] = useState(['', '', '', '', '', ''])
  const [resetEmail, setResetEmail] = useState('')
  const [resetCode, setResetCode] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [authMessage, setAuthMessage] = useState<{ type: 'error' | 'success' | 'info'; text: string } | null>(null)

  const { setAuth } = useAuthStore()
  const navigate = useNavigate()

  const pageRef = useRef<HTMLDivElement>(null)
  const brandRef = useRef<HTMLDivElement>(null)
  const cardRef = useRef<HTMLDivElement>(null)
  const clinicalLineRef = useRef<HTMLDivElement>(null)
  const inputRefs = useRef<(HTMLInputElement | null)[]>([])

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>({
    resolver: zodResolver(schema),
  })

  useEffect(() => {
    let cancelled = false

    loadAnime().then(anime => {
      if (!anime || cancelled || !pageRef.current) return

      anime({
        targets: pageRef.current.querySelectorAll('.vet-particle'),
        translateY: () => anime.random(-18, 18),
        translateX: () => anime.random(-12, 12),
        opacity: [0.08, 0.28, 0.08],
        scale: [0.9, 1.15, 0.9],
        duration: () => anime.random(3200, 5200),
        delay: anime.stagger(130),
        loop: true,
        direction: 'alternate',
        easing: 'easeInOutSine',
      })

      anime.timeline({ easing: 'easeOutCubic' })
        .add({
          targets: brandRef.current,
          opacity: [0, 1],
          translateY: [18, 0],
          duration: 460,
        })
        .add({
          targets: cardRef.current,
          opacity: [0, 1],
          translateY: [22, 0],
          scale: [0.98, 1],
          duration: 480,
        }, '-=220')
        .add({
          targets: '.login-animate',
          opacity: [0, 1],
          translateY: [10, 0],
          delay: anime.stagger(45),
          duration: 320,
        }, '-=260')

      if (clinicalLineRef.current) {
        anime({
          targets: clinicalLineRef.current,
          translateX: ['-55%', '55%'],
          opacity: [0.15, 0.75, 0.15],
          duration: 1800,
          loop: true,
          easing: 'easeInOutSine',
        })
      }
    })

    return () => {
      cancelled = true
      if (pageRef.current) stopAnimation(pageRef.current.querySelectorAll('.vet-particle, .login-animate'))
      if (clinicalLineRef.current) stopAnimation(clinicalLineRef.current)
    }
  }, [])

  const animateStep = async () => {
    const anime = await loadAnime()
    if (!anime || !cardRef.current) return

    anime({
      targets: cardRef.current.querySelectorAll('.step-animate'),
      opacity: [0, 1],
      translateY: [12, 0],
      delay: anime.stagger(45),
      duration: 300,
      easing: 'easeOutCubic',
    })
  }

  const shakeCard = async () => {
    const anime = await loadAnime()
    if (!anime || !cardRef.current) return

    anime({
      targets: cardRef.current,
      translateX: [0, -8, 8, -5, 5, 0],
      duration: 420,
      easing: 'easeInOutSine',
    })
  }

  const changeStep = async (next: Step) => {
    setAuthMessage(null)
    const anime = await loadAnime()
    if (anime && cardRef.current) {
      await anime({
        targets: cardRef.current.querySelectorAll('.step-animate'),
        opacity: [1, 0],
        translateY: [0, -8],
        duration: 180,
        easing: 'easeInCubic',
      }).finished
    }
    setStep(next)
    window.setTimeout(animateStep, 40)
  }

  const onSubmit = async (data: LoginForm) => {
    setLoading(true)
    setAuthMessage(null)

    try {
      const res = await api.post('/auth/login', data).then(r => r.data)
      setPendingAuth({
        accessToken: res.accessToken,
        refreshToken: res.refreshToken,
        usuario: res.usuario,
        expiresAt: res.expiresAt,
      })
      toast.success('Codigo de verificacion enviado al correo')
      await changeStep('2fa')
    } catch (err) {
      const message = getApiError(err) || 'Usuario o contrasena incorrectos'
      setAuthMessage({ type: 'error', text: message })
      toast.error(message)
      shakeCard()
    } finally {
      setLoading(false)
    }
  }

  const handleCodeInput = (i: number, val: string) => {
    if (!/^\d*$/.test(val)) return
    const next = [...codeInputs]
    next[i] = val.slice(-1)
    setCodeInputs(next)

    if (val && i < 5) inputRefs.current[i + 1]?.focus()
    if (!val && i > 0) inputRefs.current[i - 1]?.focus()
  }

  const handleCodePaste = (e: ClipboardEvent) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6)
    if (pasted.length !== 6) return

    setCodeInputs(pasted.split(''))
    inputRefs.current[5]?.focus()
  }

  const handleCodeKeyDown = (i: number, e: KeyboardEvent) => {
    if (e.key === 'Backspace' && !codeInputs[i] && i > 0) inputRefs.current[i - 1]?.focus()
    if (e.key === 'Enter' && codeInputs.join('').length === 6) verify2FA()
  }

  const verify2FA = async () => {
    const code = codeInputs.join('')
    if (code.length !== 6) {
      toast.error('Ingresa el codigo completo')
      return
    }
    if (!pendingAuth) return

    setLoading(true)
    try {
      await api.post('/auth/verify-2fa', { usuarioId: pendingAuth.usuario.id, code })

      const anime = await loadAnime()
      if (anime && cardRef.current) {
        await anime({
          targets: cardRef.current,
          scale: [1, 1.015, 1],
          duration: 280,
          easing: 'easeOutCubic',
        }).finished
      }

      setAuth(pendingAuth.usuario, pendingAuth.accessToken, pendingAuth.refreshToken)
      toast.success(`Bienvenido, ${pendingAuth.usuario.nombre}`)
      navigate('/dashboard')
    } catch {
      toast.error('Codigo incorrecto o expirado')
      const anime = await loadAnime()
      if (anime) {
        anime({
          targets: '.code-input',
          translateX: [0, -6, 6, -4, 4, 0],
          duration: 360,
          easing: 'easeInOutSine',
        })
      }
      setCodeInputs(['', '', '', '', '', ''])
      inputRefs.current[0]?.focus()
    } finally {
      setLoading(false)
    }
  }

  const requestPasswordReset = async () => {
    const email = resetEmail.trim().toLowerCase()
    if (!email) {
      toast.error('Ingresa tu correo')
      setAuthMessage({ type: 'error', text: 'Ingresa tu correo registrado.' })
      shakeCard()
      return
    }

    if (!emailRegex.test(email)) {
      toast.error('Ingresa un correo valido')
      setAuthMessage({ type: 'error', text: 'Ingresa un correo valido, por ejemplo nombre@correo.com.' })
      shakeCard()
      return
    }

    setLoading(true)
    try {
      await api.post('/auth/forgot-password', { email })
      toast.success('Codigo enviado al correo registrado')
      await changeStep('reset')
      setAuthMessage({ type: 'info', text: 'Revisa tu correo e ingresa el codigo de recuperacion.' })
    } catch (err) {
      const message = getApiError(err) || 'Correo no registrado.'
      setAuthMessage({ type: 'error', text: message })
      toast.error(message)
      shakeCard()
    } finally {
      setLoading(false)
    }
  }

  const resetPassword = async () => {
    if (!resetEmail || !resetCode || !newPassword || !confirmPassword) {
      toast.error('Completa todos los campos')
      return
    }

    setLoading(true)
    try {
      await api.post('/auth/reset-password', {
        email: resetEmail.trim(),
        code: resetCode,
        newPassword,
        confirmPassword,
      })
      toast.success('Contrasena actualizada. Ya puedes iniciar sesion')
      setAuthMessage({ type: 'success', text: 'Contrasena actualizada. Inicia sesion con tu nueva clave.' })
      setResetCode('')
      setNewPassword('')
      setConfirmPassword('')
      setStep('credentials')
      window.setTimeout(animateStep, 40)
    } catch (err) {
      const message = getApiError(err) || 'No se pudo cambiar la contrasena'
      setAuthMessage({ type: 'error', text: message })
      toast.error(message)
      shakeCard()
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      ref={pageRef}
      className="relative min-h-screen overflow-hidden bg-[radial-gradient(circle_at_20%_10%,#12456b_0%,#07172a_32%,#020617_78%)] px-4 py-7 text-white"
    >
      <div className="pointer-events-none absolute inset-0 opacity-80">
        <div className="vet-particle absolute left-[12%] top-[18%] h-2 w-2 rounded-full bg-cyan-300/30" />
        <div className="vet-particle absolute left-[76%] top-[16%] h-3 w-3 rounded-full bg-emerald-300/20" />
        <div className="vet-particle absolute left-[18%] top-[74%] h-2 w-2 rounded-full bg-sky-300/25" />
        <div className="vet-particle absolute left-[82%] top-[72%] h-2.5 w-2.5 rounded-full bg-cyan-200/20" />
        <div className="vet-particle absolute left-[52%] top-[12%] text-cyan-300/15">
          <PawPrint className="h-5 w-5" />
        </div>
        <div className="vet-particle absolute left-[9%] top-[48%] text-emerald-300/15">
          <HeartPulse className="h-6 w-6" />
        </div>
        <div className="vet-particle absolute left-[88%] top-[44%] text-sky-300/15">
          <Stethoscope className="h-6 w-6" />
        </div>
      </div>

      <div className="relative z-10 mx-auto grid min-h-[calc(100vh-3.5rem)] w-full max-w-6xl items-center gap-8 lg:grid-cols-[1fr_420px]">
        <section ref={brandRef} className="hidden opacity-100 lg:block">
          <div className="max-w-2xl">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-1 text-xs font-bold uppercase tracking-[0.18em] text-cyan-200">
              <ShieldCheck className="h-4 w-4" />
              Acceso clinico seguro
            </div>

            <h1 className="text-5xl font-black leading-tight tracking-normal xl:text-6xl">
              Vet<span className="text-cyan-300">Sphere</span>
              <span className="block text-3xl text-slate-300 xl:text-4xl">gestion veterinaria profesional</span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-7 text-slate-300">
              Controla pacientes, citas, historiales, reportes y usuarios desde un panel preparado para administracion, recepcion y veterinaria.
            </p>

            <div className="mt-8 grid max-w-xl grid-cols-3 gap-3">
              {[
                { icon: CalendarCheck, title: 'Agenda', text: 'Citas y turnos' },
                { icon: HeartPulse, title: 'Clinica', text: 'Historial medico' },
                { icon: PawPrint, title: 'Pacientes', text: 'Mascotas y clientes' },
              ].map(item => (
                <div key={item.title} className="login-animate rounded-lg border border-white/10 bg-white/[0.06] p-4 opacity-100 backdrop-blur">
                  <item.icon className="mb-3 h-5 w-5 text-cyan-300" />
                  <p className="text-sm font-black">{item.title}</p>
                  <p className="mt-1 text-xs text-slate-400">{item.text}</p>
                </div>
              ))}
            </div>

            <div className="mt-8 h-16 max-w-xl overflow-hidden rounded-lg border border-cyan-300/10 bg-slate-950/35">
              <div className="relative h-full">
                <div className="absolute inset-x-0 top-1/2 h-px bg-cyan-300/10" />
                <div ref={clinicalLineRef} className="absolute left-1/2 top-1/2 h-[2px] w-64 -translate-y-1/2 bg-gradient-to-r from-transparent via-cyan-300 to-transparent shadow-[0_0_18px_rgba(103,232,249,0.65)]" />
                <div className="absolute inset-0 flex items-center justify-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                  <HeartPulse className="h-4 w-4 text-cyan-300" />
                  monitoreo operativo en tiempo real
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto w-full max-w-[420px]">
          <div className="mb-6 text-center lg:hidden">
            <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-cyan-500 shadow-lg shadow-cyan-500/25">
              <Stethoscope className="h-8 w-8" />
            </div>
            <h1 className="text-3xl font-black">
              Vet<span className="text-cyan-300">Sphere</span>
            </h1>
            <p className="mt-1 text-xs text-slate-400">Sistema veterinario profesional</p>
          </div>

          <div ref={cardRef} className="rounded-lg border border-white/10 bg-slate-900/82 p-6 shadow-2xl shadow-black/35 backdrop-blur-xl md:p-7">
            <Header step={step} />
            {authMessage && <StatusMessage type={authMessage.type} text={authMessage.text} />}

            {step === 'credentials' && (
              <form onSubmit={handleSubmit(onSubmit)} className="step-animate space-y-4">
                <Field label="Email" error={errors.email?.message}>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                    <input
                      {...register('email')}
                      type="email"
                      autoComplete="email"
                      placeholder="correo@vetsphere.com"
                      className={`${inputClass} pl-9`}
                    />
                  </div>
                </Field>

                <Field label="Contrasena" error={errors.password?.message}>
                  <div className="relative">
                    <LockKeyhole className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                    <input
                      {...register('password')}
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      placeholder="********"
                      className={`${inputClass} px-9`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(v => !v)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 transition hover:bg-white/10 hover:text-white"
                      aria-label={showPassword ? 'Ocultar contrasena' : 'Mostrar contrasena'}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </Field>

                <button
                  type="submit"
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-cyan-500 px-5 py-3 text-sm font-black text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Verificando...
                    </>
                  ) : (
                    <>
                      Continuar
                      <Send className="h-4 w-4" />
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setResetEmail('')
                    changeStep('forgot')
                  }}
                  className="w-full text-center text-xs font-bold text-cyan-300 transition hover:text-cyan-100"
                >
                  Olvidaste tu contrasena?
                </button>

                <div className="border-t border-white/10 pt-4 text-center">
                  <div className="mb-3 flex items-center justify-center gap-2 text-xs text-slate-400">
                    <ShieldCheck className="h-4 w-4 text-emerald-300" />
                    Verificacion en 2 pasos habilitada
                  </div>
                  <p className="text-xs text-slate-500">
                    Sin acceso?{' '}
                    <Link to="/register" className="font-bold text-cyan-300 transition hover:text-cyan-100">
                      Solicitar cuenta
                    </Link>
                  </p>
                </div>
              </form>
            )}

            {step === '2fa' && (
              <div className="step-animate">
                <div className="mb-4 rounded-lg border border-cyan-300/20 bg-cyan-300/10 p-3 text-center">
                  <p className="text-xs font-semibold text-cyan-100">Codigo enviado al correo registrado</p>
                  <p className="mt-1 text-xs text-slate-400">{pendingAuth?.usuario.email}</p>
                </div>

                <div className="mb-5 flex justify-center gap-2" onPaste={handleCodePaste}>
                  {codeInputs.map((digit, i) => (
                    <input
                      key={i}
                      ref={el => { inputRefs.current[i] = el }}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={digit}
                      onChange={e => handleCodeInput(i, e.target.value)}
                      onKeyDown={e => handleCodeKeyDown(i, e)}
                      className="code-input h-12 w-11 rounded-lg border-2 border-slate-600/50 bg-slate-950/50 text-center text-xl font-black text-white outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20"
                    />
                  ))}
                </div>

                <button
                  onClick={verify2FA}
                  disabled={loading || codeInputs.join('').length !== 6}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-cyan-500 px-5 py-3 text-sm font-black text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Verificando...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      Verificar e ingresar
                    </>
                  )}
                </button>

                <button
                  onClick={() => {
                    setCodeInputs(['', '', '', '', '', ''])
                    changeStep('credentials')
                  }}
                  className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold text-slate-400 transition hover:bg-white/5 hover:text-white"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Volver a credenciales
                </button>
              </div>
            )}

            {step === 'forgot' && (
              <div className="step-animate space-y-4">
                <Field label="Correo registrado">
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                    <input
                      value={resetEmail}
                      onChange={e => setResetEmail(e.target.value)}
                      type="email"
                      placeholder="correo@vetsphere.com"
                      className={`${inputClass} pl-9`}
                    />
                  </div>
                </Field>

                <button
                  onClick={requestPasswordReset}
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-cyan-500 px-5 py-3 text-sm font-black text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
                  Enviar codigo de recuperacion
                </button>

                <BackButton onClick={() => changeStep('credentials')} label="Volver al login" />
              </div>
            )}

            {step === 'reset' && (
              <div className="step-animate space-y-3">
                <input
                  value={resetCode}
                  onChange={e => setResetCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="Codigo de 6 digitos"
                  className={inputClass}
                />
                <input
                  value={newPassword}
                  onChange={e => setNewPassword(e.target.value)}
                  type="password"
                  placeholder="Nueva contrasena"
                  className={inputClass}
                />
                <input
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  type="password"
                  placeholder="Confirmar contrasena"
                  className={inputClass}
                />

                <button
                  onClick={resetPassword}
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-cyan-500 px-5 py-3 text-sm font-black text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
                  Cambiar contrasena
                </button>

                <BackButton onClick={() => changeStep('forgot')} label="Enviar codigo otra vez" />
              </div>
            )}
          </div>

          <p className="mt-5 text-center text-xs text-slate-600">
            © {new Date().getFullYear()} VetSphere. Plataforma clinica veterinaria.
          </p>
        </section>
      </div>
    </div>
  )
}

function Header({ step }: { step: Step }) {
  const config = {
    credentials: {
      icon: Stethoscope,
      title: 'Acceso VetSphere',
      text: 'Ingresa a la consola de gestion veterinaria.',
    },
    '2fa': {
      icon: ShieldCheck,
      title: 'Verificacion segura',
      text: 'Confirma el codigo enviado por correo.',
    },
    forgot: {
      icon: KeyRound,
      title: 'Recuperar acceso',
      text: 'Solicita un codigo para restablecer tu contrasena.',
    },
    reset: {
      icon: LockKeyhole,
      title: 'Nueva contrasena',
      text: 'Completa el codigo recibido y define tu acceso.',
    },
  }[step]

  return (
    <div className="step-animate mb-6">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-lg border border-cyan-300/20 bg-cyan-300/10 p-3 text-cyan-200">
        <config.icon className="h-6 w-6" />
      </div>
      <h2 className="text-2xl font-black tracking-normal">{config.title}</h2>
      <p className="mt-1 text-sm text-slate-400">{config.text}</p>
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

function StatusMessage({ type, text }: { type: 'error' | 'success' | 'info'; text: string }) {
  const styles = {
    error: 'border-red-400/30 bg-red-500/10 text-red-100',
    success: 'border-emerald-400/30 bg-emerald-500/10 text-emerald-100',
    info: 'border-cyan-300/25 bg-cyan-300/10 text-cyan-100',
  }[type]

  return (
    <div className={`step-animate mb-4 rounded-lg border px-3 py-2 text-sm font-semibold ${styles}`}>
      {text}
    </div>
  )
}

function BackButton({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold text-slate-400 transition hover:bg-white/5 hover:text-white"
    >
      <ArrowLeft className="h-3.5 w-3.5" />
      {label}
    </button>
  )
}
