import { useQuery } from '@tanstack/react-query'
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend,
  RadarChart, PolarGrid, PolarAngleAxis, Radar
} from 'recharts'
import { TrendingUp, TrendingDown, Award } from 'lucide-react'
import { dashboardService } from '@/services'
import { Card, SkeletonCard } from '@/components/ui'
import { formatCurrency, getEspecieEmoji } from '@/utils'

const COLORS = ['#0ea5e9','#d946ef','#10b981','#f59e0b','#ef4444','#8b5cf6']

const MOCK_INGRESOS = [
  { mes:'Ene', ingresos:1200, gastos:800 },
  { mes:'Feb', ingresos:1800, gastos:950 },
  { mes:'Mar', ingresos:1500, gastos:870 },
  { mes:'Abr', ingresos:2200, gastos:1100 },
  { mes:'May', ingresos:2800, gastos:1200 },
  { mes:'Jun', ingresos:2400, gastos:1050 },
]

const MOCK_SERVICIOS = [
  { servicio:'Consultas', total:284, ingresos:5680 },
  { servicio:'Cirugías',  total:42,  ingresos:8400 },
  { servicio:'Vacunas',   total:156, ingresos:2340 },
  { servicio:'Lab',       total:89,  ingresos:1780 },
  { servicio:'Farmacia',  total:201, ingresos:3015 },
]

const MOCK_RADAR = [
  { area:'Clientes',    valor:85 },
  { area:'Citas',       valor:72 },
  { area:'Ingresos',    valor:90 },
  { area:'Mascotas',    valor:68 },
  { area:'Cirugías',    valor:55 },
  { area:'Laboratorio', valor:60 },
]

const MOCK_TOP_VETS = [
  { nombre:'Dra. María González', citas:98, satisfaccion:98 },
  { nombre:'Dr. Carlos Ramírez',  citas:87, satisfaccion:95 },
]

export function EstadisticasPage() {
  const { data, isLoading } = useQuery({ queryKey:['dashboard'], queryFn:dashboardService.get })

  return (
    <div className="space-y-5">
      <div>
        <h1 className="page-title">Estadísticas</h1>
        <p className="page-subtitle">Análisis completo del rendimiento clínico</p>
      </div>

      {/* KPIs financieros */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label:'Ingresos Anuales',   value:formatCurrency(21100), trend:'+18%', up:true },
          { label:'Gasto Operacional',  value:formatCurrency(6970),  trend:'+5%',  up:false },
          { label:'Margen Neto',        value:'67%',                 trend:'+3%',  up:true },
          { label:'Ticket Promedio',    value:formatCurrency(46.80), trend:'+12%', up:true },
        ].map(k => (
          <Card key={k.label} className="p-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">{k.label}</p>
            <p className="text-xl font-bold text-slate-900 dark:text-white mt-1">{k.value}</p>
            <div className={`flex items-center gap-1 mt-1 text-xs font-medium
              ${k.up ? 'text-green-600 dark:text-green-400' : 'text-red-500 dark:text-red-400'}`}>
              {k.up ? <TrendingUp className="w-3 h-3"/> : <TrendingDown className="w-3 h-3"/>}
              {k.trend} vs año anterior
            </div>
          </Card>
        ))}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2 p-4">
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-4">
            💰 Ingresos vs Gastos (2026)
          </h3>
          <ResponsiveContainer width="100%" height={230}>
            <AreaChart data={MOCK_INGRESOS} margin={{ left:-15, right:5 }}>
              <defs>
                <linearGradient id="ingGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#0ea5e9" stopOpacity={0.2}/>
                  <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="gasGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#ef4444" stopOpacity={0.2}/>
                  <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.4} vertical={false}/>
              <XAxis dataKey="mes" tick={{ fontSize:10, fill:'#94a3b8' }} axisLine={false} tickLine={false}/>
              <YAxis tick={{ fontSize:10, fill:'#94a3b8' }} axisLine={false} tickLine={false} tickFormatter={v => `$${v}`}/>
              <Tooltip contentStyle={{ background:'#1e293b', border:'none', borderRadius:8, fontSize:11, color:'#f8fafc' }} formatter={v => [`$${v}`,'']}/>
              <Area type="monotone" dataKey="ingresos" stroke="#0ea5e9" strokeWidth={2} fill="url(#ingGrad)" name="Ingresos"/>
              <Area type="monotone" dataKey="gastos"   stroke="#ef4444" strokeWidth={2} fill="url(#gasGrad)" name="Gastos"/>
            </AreaChart>
          </ResponsiveContainer>
        </Card>

        <Card className="p-4">
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-4">🎯 Rendimiento</h3>
          <ResponsiveContainer width="100%" height={230}>
            <RadarChart data={MOCK_RADAR} cx="50%" cy="50%" outerRadius="70%">
              <PolarGrid stroke="#e2e8f0" opacity={0.5}/>
              <PolarAngleAxis dataKey="area" tick={{ fontSize:10, fill:'#94a3b8' }}/>
              <Radar name="Score" dataKey="valor" stroke="#0ea5e9" fill="#0ea5e9" fillOpacity={0.25} strokeWidth={2}/>
              <Tooltip contentStyle={{ background:'#1e293b', border:'none', borderRadius:8, fontSize:11, color:'#f8fafc' }}/>
            </RadarChart>
          </ResponsiveContainer>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-4">
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-4">📊 Servicios por Cantidad</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={MOCK_SERVICIOS} margin={{ left:-15, right:5 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.4}/>
              <XAxis dataKey="servicio" tick={{ fontSize:10, fill:'#94a3b8' }} axisLine={false} tickLine={false}/>
              <YAxis tick={{ fontSize:10, fill:'#94a3b8' }} axisLine={false} tickLine={false}/>
              <Tooltip contentStyle={{ background:'#1e293b', border:'none', borderRadius:8, fontSize:11, color:'#f8fafc' }}/>
              <Bar dataKey="total" fill="#d946ef" radius={[5,5,0,0]} maxBarSize={36} name="Cantidad"/>
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card className="p-4">
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-4">🐾 Pacientes por Especie</h3>
          {isLoading ? <SkeletonCard/> : (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={data?.mascotasPorEspecie ?? []} dataKey="total" nameKey="especie"
                  cx="50%" cy="50%" outerRadius={80} paddingAngle={3}>
                  {(data?.mascotasPorEspecie ?? []).map((_,i) => <Cell key={i} fill={COLORS[i % COLORS.length]}/>)}
                </Pie>
                <Tooltip contentStyle={{ background:'#1e293b', border:'none', borderRadius:8, fontSize:11, color:'#f8fafc' }} formatter={(v,n) => [`${v} mascotas`, n]}/>
                <Legend formatter={v => `${getEspecieEmoji(v)} ${v}`} iconSize={8} wrapperStyle={{ fontSize:11 }}/>
              </PieChart>
            </ResponsiveContainer>
          )}
        </Card>
      </div>

      {/* Top vets */}
      <Card className="p-4">
        <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-4 flex items-center gap-2">
          <Award className="w-4 h-4 text-amber-500"/> Top Veterinarios
        </h3>
        <div className="space-y-3">
          {MOCK_TOP_VETS.map((v,i) => (
            <div key={v.nombre} className="flex items-center gap-4 p-3 rounded-xl bg-slate-50 dark:bg-slate-700/40">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm shrink-0
                ${i===0 ? 'bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400'
                         : 'bg-slate-200 text-slate-600 dark:bg-slate-600 dark:text-slate-300'}`}>
                #{i+1}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-slate-900 dark:text-white">{v.nombre}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{v.citas} citas atendidas</p>
              </div>
              <div className="text-right shrink-0">
                <p className="text-sm font-bold text-green-600 dark:text-green-400">{v.satisfaccion}%</p>
                <p className="text-[10px] text-slate-400">satisfacción</p>
              </div>
              <div className="w-24 hidden sm:block">
                <div className="h-1.5 bg-slate-200 dark:bg-slate-600 rounded-full overflow-hidden">
                  <div className="h-full bg-green-500 rounded-full" style={{ width:`${v.satisfaccion}%` }}/>
                </div>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Tabla servicios */}
      <Card className="p-0 overflow-hidden">
        <div className="p-4 border-b border-slate-100 dark:border-slate-700">
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300">💵 Ingresos por Servicio</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-700/50">
                {['Servicio','Cantidad','Ingreso Total','Ticket Prom.','% del Total'].map(h => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
              {MOCK_SERVICIOS.map(s => {
                const tot = MOCK_SERVICIOS.reduce((a,x) => a+x.ingresos, 0)
                const pct = ((s.ingresos/tot)*100).toFixed(1)
                return (
                  <tr key={s.servicio} className="hover:bg-slate-50 dark:hover:bg-slate-700/30">
                    <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">{s.servicio}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{s.total}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{formatCurrency(s.ingresos)}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{formatCurrency(s.ingresos/s.total)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-1.5 bg-slate-200 dark:bg-slate-600 rounded-full overflow-hidden">
                          <div className="h-full bg-primary-500 rounded-full" style={{ width:`${pct}%` }}/>
                        </div>
                        <span className="text-xs text-slate-500 w-8 text-right">{pct}%</span>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
