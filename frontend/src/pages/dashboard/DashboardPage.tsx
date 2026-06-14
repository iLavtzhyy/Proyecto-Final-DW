import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { format, parseISO } from 'date-fns'
import { es } from 'date-fns/locale'
import {
  Activity, AlertTriangle, ArrowRight, CalendarDays, CheckCircle, DollarSign,
  FlaskConical, HeartPulse, MessageCircle, PawPrint, Pill, Scissors,
  Stethoscope, Users
} from 'lucide-react'
import {
  Area, AreaChart, CartesianGrid, Cell, Legend, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis
} from 'recharts'
import { Card, SkeletonCard } from '@/components/ui'
import { AnimeCounter } from '@/components/ui/AnimeCard'
import { dashboardService } from '@/services'
import { estadoCitaConfig, formatCurrency, getEspecieEmoji } from '@/utils'
import { loadAnime } from '@/utils/anime'
import type { EstadoCita } from '@/types'

const COLORS = ['#0ea5e9', '#10b981', '#f59e0b', '#d946ef', '#ef4444', '#8b5cf6', '#06b6d4']
const WHATSAPP = '593989188046'

const ALERTAS = [
  { tipo: 'warning', msg: 'Rocky - vacuna antirrábica vence en 3 días', link: '/mascotas' },
  { tipo: 'warning', msg: 'Luna - control postoperatorio pendiente', link: '/citas' },
  { tipo: 'info', msg: '4 citas confirmadas para mañana', link: '/citas' },
  { tipo: 'error', msg: 'Metronidazol - stock bajo (3 unidades)', link: '/farmacia' },
]

const SERVICIOS = [
  { icon: <Stethoscope className="h-5 w-5" />, label: 'Consultas', color: 'text-blue-500', count: 284, to: '/consultas' },
  { icon: <Scissors className="h-5 w-5" />, label: 'Cirugías', color: 'text-purple-500', count: 42, to: '/cirugia' },
  { icon: <HeartPulse className="h-5 w-5" />, label: 'Vacunas', color: 'text-green-500', count: 156, to: '/mascotas' },
  { icon: <FlaskConical className="h-5 w-5" />, label: 'Laboratorio', color: 'text-amber-500', count: 89, to: '/laboratorio' },
  { icon: <Pill className="h-5 w-5" />, label: 'Farmacia', color: 'text-red-500', count: 201, to: '/farmacia' },
  { icon: <Activity className="h-5 w-5" />, label: 'Emergencias', color: 'text-rose-500', count: 18, to: '/consultas' },
]

export function DashboardPage() {
  const navigate = useNavigate()
  const kpiRef = useRef<HTMLDivElement>(null)
  const alertsRef = useRef<HTMLDivElement>(null)
  const servRef = useRef<HTMLDivElement>(null)
  const chartsRef = useRef<HTMLDivElement>(null)

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['dashboard'],
    queryFn: dashboardService.get,
    refetchInterval: 60_000,
    retry: 2,
  })

  useEffect(() => {
    if (isLoading || error) return

    loadAnime().then(anime => {
      if (!anime) return

      anime.timeline({ easing: 'easeOutCubic' })
        .add({
          targets: alertsRef.current ? Array.from(alertsRef.current.querySelectorAll('.alert-item')) : [],
          opacity: [0, 1],
          translateY: [-8, 0],
          delay: anime.stagger(45),
          duration: 260,
        })
        .add({
          targets: kpiRef.current ? Array.from(kpiRef.current.querySelectorAll('.kpi-card')) : [],
          opacity: [0, 1],
          scale: [0.97, 1],
          translateY: [12, 0],
          delay: anime.stagger(55),
          duration: 340,
        }, '-=80')
        .add({
          targets: servRef.current ? Array.from(servRef.current.querySelectorAll('.serv-card')) : [],
          opacity: [0, 1],
          translateY: [10, 0],
          delay: anime.stagger(40),
          duration: 300,
        }, '-=180')
        .add({
          targets: chartsRef.current ? Array.from(chartsRef.current.querySelectorAll('.chart-block')) : [],
          opacity: [0, 1],
          translateY: [14, 0],
          delay: anime.stagger(60),
          duration: 360,
        }, '-=160')
    })
  }, [isLoading, error, data])

  const openWA = () => {
    window.open(`https://wa.me/${WHATSAPP}?text=Hola,%20quisiera%20una%20consulta%20veterinaria`, '_blank')
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-red-100 bg-red-50 text-red-600 dark:border-red-800 dark:bg-red-900/20">
          <AlertTriangle className="h-8 w-8" />
        </div>
        <h3 className="text-lg font-bold text-slate-900 dark:text-white">Error al cargar el dashboard</h3>
        <p className="mt-2 max-w-sm text-sm text-slate-500 dark:text-slate-400">
          No se puede conectar con el backend. Asegúrate de que esté corriendo con
          <code className="ml-1 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs dark:bg-slate-700">dotnet run</code>
        </p>
        <button onClick={() => refetch()} className="btn-primary mt-5">
          Reintentar
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-2xl border border-cyan-100/80 bg-[linear-gradient(135deg,rgba(255,255,255,0.92)_0%,rgba(236,254,255,0.82)_52%,rgba(240,253,244,0.82)_100%)] shadow-[0_22px_55px_rgba(8,47,73,0.10)] ring-1 ring-white/80 backdrop-blur-xl dark:border-white/10 dark:bg-[linear-gradient(135deg,rgba(13,26,44,0.95)_0%,rgba(8,32,48,0.95)_100%)] dark:shadow-none dark:ring-0">
        <div className="grid gap-5 p-5 sm:p-6 lg:grid-cols-[1fr_auto] lg:items-center">
          <div>
            <span className="inline-flex rounded-full border border-cyan-500/25 bg-cyan-50 px-3 py-1 text-[11px] font-black uppercase tracking-wider text-cyan-800 shadow-sm dark:bg-cyan-500/10 dark:text-cyan-300">
              Centro operativo VetSphere
            </span>
            <h1 className="mt-3 text-3xl font-black tracking-tight text-slate-950 dark:text-white sm:text-4xl">Dashboard</h1>
            <p className="mt-1 text-sm font-medium capitalize text-slate-600 dark:text-slate-400">
              {format(new Date(), "EEEE d 'de' MMMM yyyy", { locale: es })}
            </p>
          </div>
          <button onClick={openWA} className="inline-flex items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-3 text-sm font-black text-white shadow-lg shadow-green-700/25 transition-all hover:-translate-y-0.5 hover:bg-green-500">
            <MessageCircle className="h-4 w-4" />
            Consultar por WhatsApp
          </button>
        </div>

        <div ref={alertsRef} className="grid grid-cols-1 gap-2 border-t border-cyan-100/80 bg-white/45 p-3 dark:border-white/10 dark:bg-white/[0.03] sm:grid-cols-2 xl:grid-cols-4">
          {ALERTAS.map(alerta => (
            <button
              key={alerta.msg}
              onClick={() => navigate(alerta.link)}
              className={`alert-item flex w-full items-center gap-2.5 rounded-xl border px-3.5 py-3 text-left text-xs font-bold transition-all hover:-translate-y-0.5 ${
                alerta.tipo === 'error'
                  ? 'border-red-200 bg-red-50 text-red-700 dark:border-red-500/25 dark:bg-red-500/10 dark:text-red-300'
                  : alerta.tipo === 'warning'
                    ? 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-300'
                    : 'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-500/25 dark:bg-blue-500/10 dark:text-blue-300'
              }`}
              style={{ opacity: 0 }}
            >
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{alerta.msg}</span>
            </button>
          ))}
        </div>
      </section>

      {isLoading ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
          {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      ) : data && (
        <>
          <div ref={kpiRef} className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
            {[
              { title: 'Clientes', value: data.totalClientes, sub: 'Propietarios', icon: <Users className="h-4 w-4" />, color: 'bg-blue-50 text-blue-600 dark:bg-blue-900/20 dark:text-blue-300', nav: '/clientes' },
              { title: 'Mascotas', value: data.totalMascotas, sub: 'Pacientes', icon: <PawPrint className="h-4 w-4" />, color: 'bg-green-50 text-green-600 dark:bg-green-900/20 dark:text-green-300', nav: '/mascotas' },
              { title: 'Citas hoy', value: data.totalCitasHoy, sub: `${data.citasPendientes} pend.`, icon: <CalendarDays className="h-4 w-4" />, color: 'bg-amber-50 text-amber-600 dark:bg-amber-900/20 dark:text-amber-300', nav: '/citas' },
              { title: 'Citas mes', value: data.totalCitasMes, sub: 'Este mes', icon: <Activity className="h-4 w-4" />, color: 'bg-teal-50 text-teal-600 dark:bg-teal-900/20 dark:text-teal-300', nav: null },
              { title: 'Completadas', value: data.citasCompletadas, sub: 'Histórico', icon: <CheckCircle className="h-4 w-4" />, color: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/20 dark:text-emerald-300', nav: null },
              { title: 'Ingresos mes', value: null, valueStr: formatCurrency(data.ingresosMes), sub: 'Facturado', icon: <DollarSign className="h-4 w-4" />, color: 'bg-purple-50 text-purple-600 dark:bg-purple-900/20 dark:text-purple-300', nav: '/facturacion' },
            ].map((kpi) => (
              <div
                key={kpi.title}
                onClick={kpi.nav ? () => navigate(kpi.nav) : undefined}
                className={`kpi-card card p-4 transition-all hover:-translate-y-0.5 ${kpi.nav ? 'cursor-pointer hover:shadow-lg hover:shadow-cyan-500/10' : ''}`}
                style={{ opacity: 0 }}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-500 dark:text-slate-400">{kpi.title}</p>
                    <p className="mt-0.5 truncate text-2xl font-black text-slate-900 dark:text-white">
                      {kpi.value !== null ? <AnimeCounter value={kpi.value} duration={900} /> : kpi.valueStr}
                    </p>
                    <p className="text-[10px] font-medium text-slate-400 dark:text-slate-500">{kpi.sub}</p>
                  </div>
                  <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${kpi.color}`}>
                    {kpi.icon}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div>
            <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Servicios de la clínica
            </h2>
            <div ref={servRef} className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
              {SERVICIOS.map((servicio, i) => (
                <button
                  key={servicio.label}
                  onClick={() => navigate(servicio.to)}
                  className="serv-card card group flex min-h-28 flex-col items-center justify-center gap-2 p-3 text-center transition-all hover:-translate-y-1 hover:shadow-[0_18px_35px_rgba(14,165,233,0.13)]"
                  style={{ opacity: 0 }}
                >
                  <div className={`${servicio.color} transition-transform group-hover:scale-110`}>{servicio.icon}</div>
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">{servicio.label}</p>
                  <p className="text-lg font-black text-slate-900 dark:text-white">
                    <AnimeCounter value={servicio.count} duration={850} delay={i * 60} />
                  </p>
                </button>
              ))}
            </div>
          </div>

          <div ref={chartsRef} className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <Card className="chart-block p-4 lg:col-span-2" style={{ opacity: 0 }}>
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300">Citas - últimos 7 días</h3>
                <button onClick={() => navigate('/citas')} className="flex items-center gap-1 text-xs text-primary-600 hover:underline dark:text-primary-400">
                  Ver todas <ArrowRight className="h-3 w-3" />
                </button>
              </div>
              <ResponsiveContainer width="100%" height={210}>
                <AreaChart data={data.citasPorSemana} margin={{ left: -15, right: 5 }}>
                  <defs>
                    <linearGradient id="citasGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.24} />
                      <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} opacity={0.45} />
                  <XAxis dataKey="dia" tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip contentStyle={{ background: '#0f172a', border: 'none', borderRadius: 8, fontSize: 12, color: '#f8fafc' }} />
                  <Area type="monotone" dataKey="total" stroke="#0ea5e9" strokeWidth={2.5} fill="url(#citasGrad)" name="Citas" />
                </AreaChart>
              </ResponsiveContainer>
            </Card>

            <Card className="chart-block p-4" style={{ opacity: 0 }}>
              <h3 className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-300">Pacientes por especie</h3>
              <ResponsiveContainer width="100%" height={210}>
                <PieChart>
                  <Pie data={data.mascotasPorEspecie} dataKey="total" nameKey="especie" cx="50%" cy="45%" innerRadius={45} outerRadius={72} paddingAngle={3}>
                    {data.mascotasPorEspecie.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={{ background: '#0f172a', border: 'none', borderRadius: 8, fontSize: 12, color: '#f8fafc' }} formatter={(v, n) => [`${v}`, n]} />
                  <Legend formatter={v => `${getEspecieEmoji(v)} ${v}`} iconSize={8} wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            </Card>
          </div>

          <Card className="p-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300">Próximas citas</h3>
              <button onClick={() => navigate('/citas')} className="flex items-center gap-1 text-xs text-primary-600 hover:underline dark:text-primary-400">
                Ver todas <ArrowRight className="h-3 w-3" />
              </button>
            </div>
            {data.proximasCitas.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-400">No hay citas próximas</p>
            ) : (
              <div className="space-y-1.5">
                {data.proximasCitas.map(cita => {
                  const cfg = estadoCitaConfig[cita.estado as EstadoCita]
                  return (
                    <div key={cita.id} className="flex items-center gap-2.5 rounded-lg p-2.5 transition-colors hover:bg-slate-50 dark:hover:bg-slate-700/30">
                      <div className="w-10 shrink-0 text-center">
                        <p className="text-xs font-bold text-primary-600 dark:text-primary-400">{format(parseISO(cita.fechaHora), 'HH:mm')}</p>
                        <p className="text-[10px] text-slate-400">{format(parseISO(cita.fechaHora), 'dd/MM', { locale: es })}</p>
                      </div>
                      <div className="h-7 w-px shrink-0 bg-slate-200 dark:bg-slate-600" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                          {getEspecieEmoji(cita.especieMascota ?? '')} {cita.nombreMascota}
                        </p>
                        <p className="truncate text-[10px] text-slate-500 dark:text-slate-400">{cita.nombreCliente}</p>
                      </div>
                      <span className={`badge shrink-0 text-[10px] ${cfg?.color}`}>{cfg?.label}</span>
                    </div>
                  )
                })}
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  )
}
