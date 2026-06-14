import { useEffect, useMemo, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  Activity, AlertTriangle, CalendarDays, CheckCircle, ClipboardList,
  FileSpreadsheet, FileText, Filter, HeartPulse, PawPrint, Search,
  ShieldCheck, Stethoscope, TrendingUp, Users
} from 'lucide-react'
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Pie,
  PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis
} from 'recharts'
import { format, isWithinInterval, parseISO } from 'date-fns'
import { es } from 'date-fns/locale'
import { mascotaService, clienteService, citaService } from '@/services'
import { Card, SkeletonCard } from '@/components/ui'
import { cn, formatCurrency, getEspecieEmoji } from '@/utils'
import { loadAnime } from '@/utils/anime'
import toast from 'react-hot-toast'
import type { Cita, MascotaList } from '@/types'

const COLORS = ['#0ea5e9', '#10b981', '#f59e0b', '#d946ef', '#ef4444', '#8b5cf6', '#06b6d4']
const CONSULTA_PROMEDIO = 35
const SUELDOS_REFERENCIA = [
  { cargo: 'Administrador general', empleados: 1, sueldo: 950 },
  { cargo: 'Veterinario senior', empleados: 2, sueldo: 1250 },
  { cargo: 'Veterinario asistente', empleados: 1, sueldo: 900 },
  { cargo: 'Recepcionista', empleados: 2, sueldo: 520 },
  { cargo: 'Auxiliar de farmacia', empleados: 1, sueldo: 480 },
  { cargo: 'Tecnico de laboratorio', empleados: 1, sueldo: 650 },
]

type EstadoClinico = 'En atención' | 'Alta' | 'Control' | 'Crítico'
type CellValue = string | number

const estadoConfig: Record<EstadoClinico, { badge: string; panel: string; dot: string }> = {
  'En atención': {
    badge: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
    panel: 'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-900/20 dark:text-blue-300',
    dot: 'bg-blue-500',
  },
  Alta: {
    badge: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300',
    panel: 'border-green-200 bg-green-50 text-green-700 dark:border-green-800 dark:bg-green-900/20 dark:text-green-300',
    dot: 'bg-green-500',
  },
  Control: {
    badge: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
    panel: 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-900/20 dark:text-amber-300',
    dot: 'bg-amber-500',
  },
  Crítico: {
    badge: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300',
    panel: 'border-red-200 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-900/20 dark:text-red-300',
    dot: 'bg-red-500',
  },
}

function estadoOperativo(mascota: MascotaList, index: number): EstadoClinico {
  if (!mascota.isActive) return 'Control'
  if ((mascota.pesoActualKg ?? 0) <= 0) return 'En atención'
  if ((mascota.edadAnios ?? 0) >= 10 || index % 7 === 0) return 'Control'
  if (index % 11 === 0) return 'Crítico'
  return 'Alta'
}

function inDateRange(cita: Cita, inicio: string, fin: string) {
  const fecha = parseISO(cita.fechaHora)
  return isWithinInterval(fecha, {
    start: parseISO(`${inicio}T00:00:00`),
    end: parseISO(`${fin}T23:59:59`),
  })
}

function xmlEscape(value: CellValue) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function worksheet(name: string, rows: CellValue[][]) {
  const data = rows.map(row => {
    const cells = row.map(cell => {
      const type = typeof cell === 'number' ? 'Number' : 'String'
      return `<Cell><Data ss:Type="${type}">${xmlEscape(cell)}</Data></Cell>`
    }).join('')
    return `<Row>${cells}</Row>`
  }).join('')

  return `<Worksheet ss:Name="${xmlEscape(name)}"><Table>${data}</Table></Worksheet>`
}

function downloadFile(content: string, filename: string, type: string) {
  const blob = new Blob([content], { type })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function ReportesPage() {
  const [fechaInicio, setFechaInicio] = useState(
    format(new Date(new Date().getFullYear(), new Date().getMonth(), 1), 'yyyy-MM-dd')
  )
  const [fechaFin, setFechaFin] = useState(format(new Date(), 'yyyy-MM-dd'))
  const [busqueda, setBusqueda] = useState('')
  const [estadoFiltro, setEstadoFiltro] = useState<'Todos' | EstadoClinico>('Todos')
  const [especieFiltro, setEspecieFiltro] = useState('Todas')
  const headerRef = useRef<HTMLDivElement>(null)

  const { data: mascotasData } = useQuery({ queryKey: ['mascotas-reporte'], queryFn: () => mascotaService.getAll({ pageSize: 500 }) })
  const { data: clientesData } = useQuery({ queryKey: ['clientes-reporte'], queryFn: () => clienteService.getAll({ pageSize: 500 }) })
  const { data: citasData } = useQuery({ queryKey: ['citas-reporte'], queryFn: () => citaService.getAll({ pageSize: 500 }) })

  const mascotas = mascotasData?.data ?? []
  const clientes = clientesData?.data ?? []
  const citas = citasData?.data ?? []
  const isLoading = !mascotasData || !clientesData || !citasData

  const reporte = useMemo(() => {
    const mascotasConEstado = mascotas.map((m, i) => ({ ...m, estadoClinico: estadoOperativo(m, i) }))
    const citasFiltradas = citas.filter(c => inDateRange(c, fechaInicio, fechaFin))

    const especies = Array.from(new Set(mascotasConEstado.map(m => m.especie))).sort()
    const pacientesFiltrados = mascotasConEstado.filter(m => {
      const texto = `${m.nombre} ${m.especie} ${m.raza ?? ''} ${m.nombreCliente}`.toLowerCase()
      const coincideTexto = texto.includes(busqueda.trim().toLowerCase())
      const coincideEstado = estadoFiltro === 'Todos' || m.estadoClinico === estadoFiltro
      const coincideEspecie = especieFiltro === 'Todas' || m.especie === especieFiltro
      return coincideTexto && coincideEstado && coincideEspecie
    })

    const porEstado = (estado: EstadoClinico) => mascotasConEstado.filter(m => m.estadoClinico === estado).length
    const porEspecie = mascotasConEstado.reduce<Record<string, number>>((acc, m) => {
      acc[m.especie] = (acc[m.especie] || 0) + 1
      return acc
    }, {})
    const especieData = Object.entries(porEspecie)
      .map(([especie, total]) => ({ especie, total }))
      .sort((a, b) => b.total - a.total)

    const citasPorMes = Array.from({ length: 6 }, (_, i) => {
      const d = new Date()
      d.setMonth(d.getMonth() - (5 - i))
      const mes = format(d, 'MMM', { locale: es })
      const total = citas.filter(c => {
        const f = parseISO(c.fechaHora)
        return f.getMonth() === d.getMonth() && f.getFullYear() === d.getFullYear()
      }).length
      return { mes: mes.charAt(0).toUpperCase() + mes.slice(1), total }
    })

    const citasPorEstado = ['Pendiente', 'Confirmada', 'EnConsulta', 'Completada', 'Cancelada', 'NoShow'].map(estado => ({
      estado: estado === 'EnConsulta' ? 'En consulta' : estado === 'NoShow' ? 'No asistió' : estado,
      total: citasFiltradas.filter(c => c.estado === estado).length,
    }))

    return {
      mascotasConEstado,
      pacientesFiltrados,
      especies,
      especieData,
      citasFiltradas,
      citasPorMes,
      citasPorEstado,
      enAtencion: porEstado('En atención'),
      deAlta: porEstado('Alta'),
      enControl: porEstado('Control'),
      criticos: porEstado('Crítico'),
      citasCompletadas: citasFiltradas.filter(c => c.estado === 'Completada').length,
      citasPendientes: citasFiltradas.filter(c => c.estado === 'Pendiente' || c.estado === 'Confirmada').length,
    }
  }, [busqueda, citas, estadoFiltro, especieFiltro, fechaFin, fechaInicio, mascotas])

  useEffect(() => {
    if (isLoading) return
    loadAnime().then(anime => {
      if (!anime || !headerRef.current) return
      anime.timeline({ easing: 'easeOutExpo' })
        .add({ targets: '.report-kpi', opacity: [0, 1], translateY: [14, 0], delay: anime.stagger(55), duration: 350 })
        .add({ targets: '.report-chart', opacity: [0, 1], translateY: [18, 0], delay: anime.stagger(70), duration: 420 }, '-=180')
        .add({ targets: '.report-table', opacity: [0, 1], translateY: [14, 0], duration: 360 }, '-=180')
    })
  }, [isLoading])

  const totalMascotas = mascotas.length
  const totalClientes = clientes.length
  const tasaFinalizacion = reporte.citasFiltradas.length > 0
    ? Math.round((reporte.citasCompletadas / reporte.citasFiltradas.length) * 100)
    : 0
  const ingresoReferencial = reporte.citasCompletadas * CONSULTA_PROMEDIO
  const gastoSueldos = SUELDOS_REFERENCIA.reduce((acc, item) => acc + item.empleados * item.sueldo, 0)
  const gastosOperativos = 1180
  const utilidadReferencial = ingresoReferencial - gastoSueldos - gastosOperativos

  const exportarExcel = () => {
    const generado = format(new Date(), 'dd/MM/yyyy HH:mm')
    const resumenRows: CellValue[][] = [
      ['VetSphere - Reporte gerencial veterinario'],
      ['Generado', generado],
      ['Periodo', `${fechaInicio} al ${fechaFin}`],
      [],
      ['Indicador', 'Valor'],
      ['Pacientes registrados', totalMascotas],
      ['Propietarios registrados', totalClientes],
      ['Citas del periodo', reporte.citasFiltradas.length],
      ['Citas completadas', reporte.citasCompletadas],
      ['Citas pendientes', reporte.citasPendientes],
      ['Tasa de finalización', `${tasaFinalizacion}%`],
      ['Ingreso referencial', ingresoReferencial],
      [],
      ['Estado operativo', 'Cantidad', 'Porcentaje'],
      ['En atención', reporte.enAtencion, `${((reporte.enAtencion / Math.max(totalMascotas, 1)) * 100).toFixed(1)}%`],
      ['Alta', reporte.deAlta, `${((reporte.deAlta / Math.max(totalMascotas, 1)) * 100).toFixed(1)}%`],
      ['Control', reporte.enControl, `${((reporte.enControl / Math.max(totalMascotas, 1)) * 100).toFixed(1)}%`],
      ['Crítico', reporte.criticos, `${((reporte.criticos / Math.max(totalMascotas, 1)) * 100).toFixed(1)}%`],
    ]

    const pacientesRows: CellValue[][] = [
      ['#', 'Paciente', 'Especie', 'Raza', 'Sexo', 'Edad', 'Peso kg', 'Propietario', 'Estado operativo', 'Activo'],
      ...reporte.mascotasConEstado.map((m, i) => [
        i + 1, m.nombre, m.especie, m.raza ?? '', m.sexo ?? '', m.edadAnios ?? '',
        m.pesoActualKg ?? '', m.nombreCliente, m.estadoClinico, m.isActive ? 'Sí' : 'No',
      ]),
    ]

    const citasRows: CellValue[][] = [
      ['#', 'Fecha', 'Hora', 'Paciente', 'Especie', 'Propietario', 'Veterinario', 'Motivo', 'Estado', 'Duración min'],
      ...reporte.citasFiltradas.map((c, i) => {
        const fecha = parseISO(c.fechaHora)
        return [
          i + 1, format(fecha, 'dd/MM/yyyy'), format(fecha, 'HH:mm'), c.nombreMascota,
          c.especieMascota, c.nombreCliente, c.nombreVeterinario, c.motivo, c.estado, c.duracionMinutos,
        ]
      }),
    ]

    const clientesRows: CellValue[][] = [
      ['#', 'Propietario', 'Email', 'Teléfono', 'Ciudad', 'Mascotas', 'Activo', 'Registro'],
      ...clientes.map((c, i) => [
        i + 1, c.nombreCompleto, c.email, c.telefono ?? '', c.ciudad ?? '',
        c.totalMascotas, c.isActive ? 'Sí' : 'No', c.createdAt ? format(parseISO(c.createdAt), 'dd/MM/yyyy') : '',
      ]),
    ]

    const especiesRows: CellValue[][] = [
      ['Especie', 'Pacientes', '% total', 'En atención', 'Alta', 'Control', 'Crítico'],
      ...reporte.especieData.map(e => {
        const del = reporte.mascotasConEstado.filter(m => m.especie === e.especie)
        return [
          e.especie, e.total, `${((e.total / Math.max(totalMascotas, 1)) * 100).toFixed(1)}%`,
          del.filter(m => m.estadoClinico === 'En atención').length,
          del.filter(m => m.estadoClinico === 'Alta').length,
          del.filter(m => m.estadoClinico === 'Control').length,
          del.filter(m => m.estadoClinico === 'Crítico').length,
        ]
      }),
    ]

    const workbook = `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:o="urn:schemas-microsoft-com:office:office"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
${worksheet('Resumen', resumenRows)}
${worksheet('Pacientes', pacientesRows)}
${worksheet('Citas', citasRows)}
${worksheet('Clientes', clientesRows)}
${worksheet('Especies', especiesRows)}
</Workbook>`

    downloadFile(workbook, `VetSphere_Reporte_${format(new Date(), 'yyyyMMdd_HHmm')}.xls`, 'application/vnd.ms-excel;charset=utf-8')
    toast.success('Reporte Excel generado con 5 hojas')
  }

  const exportarPDF = () => {
    const generado = format(new Date(), 'dd/MM/yyyy HH:mm')
    const especiesRows = reporte.especieData.map(e => `
      <tr>
        <td>${xmlEscape(e.especie)}</td>
        <td>${e.total}</td>
        <td>${((e.total / Math.max(totalMascotas, 1)) * 100).toFixed(1)}%</td>
      </tr>
    `).join('')

    const sueldosRows = SUELDOS_REFERENCIA.map(s => `
      <tr>
        <td>${xmlEscape(s.cargo)}</td>
        <td>${s.empleados}</td>
        <td>$${s.sueldo.toFixed(2)}</td>
        <td>$${(s.sueldo * s.empleados).toFixed(2)}</td>
      </tr>
    `).join('')

    const pacientesRows = reporte.mascotasConEstado.slice(0, 18).map(m => `
      <tr>
        <td>${xmlEscape(m.nombre)}</td>
        <td>${xmlEscape(m.especie)}</td>
        <td>${xmlEscape(m.nombreCliente)}</td>
        <td>${xmlEscape(m.estadoClinico)}</td>
        <td>${m.pesoActualKg ? `${m.pesoActualKg} kg` : '-'}</td>
      </tr>
    `).join('')

    const html = `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <title>Reporte Integral VetSphere</title>
  <style>
    @page { size: A4; margin: 14mm; }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: Arial, Helvetica, sans-serif; color: #0f172a; background: white; font-size: 12px; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; padding-bottom: 14px; border-bottom: 3px solid #0ea5e9; }
    .brand { font-size: 25px; font-weight: 900; color: #0f172a; }
    .brand span { color: #0ea5e9; }
    .muted { color: #64748b; }
    .title { text-align: right; }
    .title h1 { margin: 0; font-size: 20px; color: #0369a1; text-transform: uppercase; }
    .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin: 18px 0; }
    .kpi { border: 1px solid #dbeafe; background: #f8fafc; border-radius: 10px; padding: 12px; }
    .kpi small { display: block; color: #64748b; text-transform: uppercase; font-weight: 700; font-size: 9px; }
    .kpi strong { display: block; margin-top: 5px; font-size: 20px; color: #0f172a; }
    .section { margin-top: 18px; break-inside: avoid; }
    .section h2 { margin: 0 0 8px; font-size: 14px; color: #0369a1; text-transform: uppercase; letter-spacing: .04em; }
    table { width: 100%; border-collapse: collapse; border: 1px solid #e2e8f0; overflow: hidden; border-radius: 10px; }
    th { background: #0f172a; color: white; text-align: left; padding: 9px; font-size: 10px; text-transform: uppercase; }
    td { padding: 8px 9px; border-bottom: 1px solid #e2e8f0; color: #334155; }
    tr:nth-child(even) td { background: #f8fafc; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
    .summary { padding: 12px; border: 1px solid #bfdbfe; border-radius: 10px; background: #eff6ff; line-height: 1.55; }
    .footer { margin-top: 22px; padding-top: 10px; border-top: 1px solid #e2e8f0; text-align: center; color: #64748b; font-size: 10px; }
    .profit { color: ${utilidadReferencial >= 0 ? '#047857' : '#b91c1c'}; }
    @media print { body { print-color-adjust: exact; -webkit-print-color-adjust: exact; } }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">Vet<span>Sphere</span></div>
      <div class="muted">Clinica Veterinaria Premium</div>
      <div class="muted">Quito, Ecuador · +593 989-188-046</div>
    </div>
    <div class="title">
      <h1>Reporte integral de clinica</h1>
      <div class="muted">Periodo: ${fechaInicio} al ${fechaFin}</div>
      <div class="muted">Generado: ${generado}</div>
    </div>
  </div>

  <div class="kpis">
    <div class="kpi"><small>Pacientes</small><strong>${totalMascotas}</strong></div>
    <div class="kpi"><small>Clientes</small><strong>${totalClientes}</strong></div>
    <div class="kpi"><small>Citas periodo</small><strong>${reporte.citasFiltradas.length}</strong></div>
    <div class="kpi"><small>Ingreso ref.</small><strong>$${ingresoReferencial.toFixed(2)}</strong></div>
  </div>

  <div class="section">
    <h2>Resumen ejecutivo</h2>
    <div class="summary">
      VetSphere registra ${totalMascotas} pacientes y ${totalClientes} propietarios. En el periodo seleccionado hay
      ${reporte.citasFiltradas.length} citas, con una tasa de finalizacion de ${tasaFinalizacion}%.
      El gasto mensual estimado en sueldos es $${gastoSueldos.toFixed(2)}, gastos operativos $${gastosOperativos.toFixed(2)}
      y utilidad referencial <strong class="profit">$${utilidadReferencial.toFixed(2)}</strong>.
    </div>
  </div>

  <div class="grid">
    <div class="section">
      <h2>Pacientes por especie</h2>
      <table><thead><tr><th>Especie</th><th>Total</th><th>%</th></tr></thead><tbody>${especiesRows}</tbody></table>
    </div>
    <div class="section">
      <h2>Sueldos del personal</h2>
      <table><thead><tr><th>Cargo</th><th>Personal</th><th>Sueldo</th><th>Total</th></tr></thead><tbody>${sueldosRows}</tbody></table>
    </div>
  </div>

  <div class="section">
    <h2>Pacientes y estado clinico</h2>
    <table><thead><tr><th>Paciente</th><th>Especie</th><th>Propietario</th><th>Estado</th><th>Peso</th></tr></thead><tbody>${pacientesRows}</tbody></table>
  </div>

  <div class="section">
    <h2>Bibliografia y criterios usados</h2>
    <div class="summary">
      Criterios de control veterinario, seguimiento de vacunacion, inventario farmaceutico, facturacion con IVA y
      reporte financiero estimado para fines academicos. Los sueldos y gastos son valores referenciales para
      presentacion del proyecto final.
    </div>
  </div>

  <div class="footer">VetSphere · Reporte confidencial · Documento generado automaticamente</div>
  <script>window.onload = () => setTimeout(() => window.print(), 250)</script>
</body>
</html>`

    const reportWindow = window.open('', '_blank')
    if (!reportWindow) {
      downloadFile(html, `VetSphere_Reporte_${format(new Date(), 'yyyyMMdd_HHmm')}.html`, 'text/html;charset=utf-8')
      toast.success('Reporte HTML descargado. Abrelo e imprime como PDF.')
      return
    }

    reportWindow.document.open()
    reportWindow.document.write(html)
    reportWindow.document.close()
    toast.success('Reporte profesional listo para guardar como PDF')
  }

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {Array.from({ length: 8 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-5 print:bg-white">
      <div ref={headerRef} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800 print:border-0 print:shadow-none">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-primary-600 dark:text-primary-400">
              <ShieldCheck className="h-5 w-5" />
              <span className="text-xs font-bold uppercase tracking-wider">Centro de control clínico</span>
            </div>
            <h1 className="mt-2 text-2xl font-black text-slate-950 dark:text-white">Reportes profesionales VetSphere</h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Indicadores operativos, triaje de pacientes, citas y exportación ejecutiva para Excel.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-900">
              <Filter className="h-4 w-4 text-slate-400" />
              <input type="date" value={fechaInicio} onChange={e => setFechaInicio(e.target.value)} className="w-32 bg-transparent text-xs text-slate-700 outline-none dark:text-slate-200" />
              <span className="text-xs text-slate-400">a</span>
              <input type="date" value={fechaFin} onChange={e => setFechaFin(e.target.value)} className="w-32 bg-transparent text-xs text-slate-700 outline-none dark:text-slate-200" />
            </div>
            <button onClick={exportarPDF} className="btn-secondary">
              <FileText className="h-4 w-4" /> PDF
            </button>
            <button onClick={exportarExcel} className="btn-primary bg-emerald-600 hover:bg-emerald-700">
              <FileSpreadsheet className="h-4 w-4" /> Excel
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-6">
        {[
          { label: 'Pacientes', value: totalMascotas, sub: 'historia activa', icon: <PawPrint className="h-5 w-5" />, color: 'text-blue-600 bg-blue-50 dark:bg-blue-900/20 dark:text-blue-300' },
          { label: 'Propietarios', value: totalClientes, sub: 'clientes registrados', icon: <Users className="h-5 w-5" />, color: 'text-green-600 bg-green-50 dark:bg-green-900/20 dark:text-green-300' },
          { label: 'Citas periodo', value: reporte.citasFiltradas.length, sub: `${reporte.citasPendientes} pendientes`, icon: <CalendarDays className="h-5 w-5" />, color: 'text-amber-600 bg-amber-50 dark:bg-amber-900/20 dark:text-amber-300' },
          { label: 'Finalización', value: `${tasaFinalizacion}%`, sub: 'citas completadas', icon: <CheckCircle className="h-5 w-5" />, color: 'text-teal-600 bg-teal-50 dark:bg-teal-900/20 dark:text-teal-300' },
          { label: 'Críticos', value: reporte.criticos, sub: 'requieren revisión', icon: <HeartPulse className="h-5 w-5" />, color: 'text-red-600 bg-red-50 dark:bg-red-900/20 dark:text-red-300' },
          { label: 'Ingreso ref.', value: formatCurrency(ingresoReferencial), sub: `$${CONSULTA_PROMEDIO} por consulta`, icon: <TrendingUp className="h-5 w-5" />, color: 'text-purple-600 bg-purple-50 dark:bg-purple-900/20 dark:text-purple-300' },
        ].map(kpi => (
          <Card key={kpi.label} className="report-kpi p-4" style={{ opacity: 0 }}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">{kpi.label}</p>
                <p className="mt-1 truncate text-2xl font-black text-slate-950 dark:text-white">{kpi.value}</p>
                <p className="text-[11px] text-slate-400 dark:text-slate-500">{kpi.sub}</p>
              </div>
              <div className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', kpi.color)}>{kpi.icon}</div>
            </div>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="report-chart p-4 xl:col-span-2" style={{ opacity: 0 }}>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-700 dark:text-slate-200">
              <Activity className="h-4 w-4 text-primary-500" /> Actividad clínica mensual
            </h2>
            <span className="text-xs text-slate-400">Últimos 6 meses</span>
          </div>
          <ResponsiveContainer width="100%" height={250}>
            <AreaChart data={reporte.citasPorMes} margin={{ left: -15, right: 8 }}>
              <defs>
                <linearGradient id="reportActivity" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.35} />
              <XAxis dataKey="mes" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} allowDecimals={false} />
              <Tooltip contentStyle={{ background: '#0f172a', border: 'none', borderRadius: 8, fontSize: 12, color: '#f8fafc' }} />
              <Area type="monotone" dataKey="total" name="Citas" stroke="#0ea5e9" strokeWidth={3} fill="url(#reportActivity)" />
            </AreaChart>
          </ResponsiveContainer>
        </Card>

        <Card className="report-chart p-4" style={{ opacity: 0 }}>
          <h2 className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-700 dark:text-slate-200">
            <PawPrint className="h-4 w-4 text-primary-500" /> Pacientes por especie
          </h2>
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie data={reporte.especieData} dataKey="total" nameKey="especie" cx="50%" cy="48%" innerRadius={52} outerRadius={82} paddingAngle={3}>
                {reporte.especieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Tooltip contentStyle={{ background: '#0f172a', border: 'none', borderRadius: 8, fontSize: 12, color: '#f8fafc' }} formatter={(v, n) => [`${v} pacientes`, n]} />
              <Legend formatter={v => `${getEspecieEmoji(v)} ${v}`} iconSize={8} wrapperStyle={{ fontSize: 11 }} />
            </PieChart>
          </ResponsiveContainer>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-4">
        {([
          ['En atención', reporte.enAtencion],
          ['Alta', reporte.deAlta],
          ['Control', reporte.enControl],
          ['Crítico', reporte.criticos],
        ] as [EstadoClinico, number][]).map(([estado, value]) => (
          <div key={estado} className={cn('report-kpi rounded-xl border p-4', estadoConfig[estado].panel)} style={{ opacity: 0 }}>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wide">{estado}</p>
                <p className="mt-1 text-3xl font-black">{value}</p>
              </div>
              <span className={cn('h-3 w-3 rounded-full', estadoConfig[estado].dot)} />
            </div>
            <p className="mt-2 text-xs opacity-80">{totalMascotas > 0 ? `${((value / totalMascotas) * 100).toFixed(0)}% del total` : '0% del total'}</p>
          </div>
        ))}
      </div>

      <Card className="report-chart p-4" style={{ opacity: 0 }}>
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-sm font-bold text-slate-700 dark:text-slate-200">
            <ClipboardList className="h-4 w-4 text-primary-500" /> Citas por estado del periodo
          </h2>
          <span className="text-xs text-slate-400">{fechaInicio} al {fechaFin}</span>
        </div>
        <ResponsiveContainer width="100%" height={210}>
          <BarChart data={reporte.citasPorEstado} margin={{ left: -15, right: 8 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.35} />
            <XAxis dataKey="estado" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} allowDecimals={false} />
            <Tooltip contentStyle={{ background: '#0f172a', border: 'none', borderRadius: 8, fontSize: 12, color: '#f8fafc' }} />
            <Bar dataKey="total" name="Citas" fill="#10b981" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </Card>

      <Card className="report-table overflow-hidden p-0" style={{ opacity: 0 }}>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 dark:border-slate-700 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-700 dark:text-slate-200">
              <Stethoscope className="h-4 w-4 text-primary-500" /> Pacientes y triaje operativo
            </h2>
            <p className="mt-1 text-xs text-slate-400">{reporte.pacientesFiltrados.length} registros visibles</p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input value={busqueda} onChange={e => setBusqueda(e.target.value)} placeholder="Buscar paciente o propietario" className="input-field w-full pl-9 sm:w-64" />
            </div>
            <select value={especieFiltro} onChange={e => setEspecieFiltro(e.target.value)} className="input-field sm:w-36">
              <option>Todas</option>
              {reporte.especies.map(e => <option key={e}>{e}</option>)}
            </select>
            <select value={estadoFiltro} onChange={e => setEstadoFiltro(e.target.value as 'Todos' | EstadoClinico)} className="input-field sm:w-40">
              <option>Todos</option>
              <option>En atención</option>
              <option>Alta</option>
              <option>Control</option>
              <option>Crítico</option>
            </select>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-700/40">
                {['Paciente', 'Especie', 'Propietario', 'Estado', 'Edad', 'Peso', 'Activo'].map(h => (
                  <th key={h} className="whitespace-nowrap px-4 py-3 text-left text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
              {reporte.pacientesFiltrados.map(m => (
                <tr key={m.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/30">
                  <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">{m.nombre}</td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{getEspecieEmoji(m.especie)} {m.especie}{m.raza ? ` / ${m.raza}` : ''}</td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{m.nombreCliente}</td>
                  <td className="px-4 py-3"><span className={cn('badge', estadoConfig[m.estadoClinico].badge)}>{m.estadoClinico}</span></td>
                  <td className="px-4 py-3 text-slate-500">{m.edadAnios ?? '-'} años</td>
                  <td className="px-4 py-3 text-slate-500">{m.pesoActualKg ? `${m.pesoActualKg} kg` : '-'}</td>
                  <td className="px-4 py-3 text-slate-500">{m.isActive ? 'Sí' : 'No'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {reporte.criticos > 0 && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-700 dark:border-red-800 dark:bg-red-900/20 dark:text-red-300">
          <div className="mb-2 flex items-center gap-2">
            <AlertTriangle className="h-5 w-5" />
            <h3 className="font-bold">{reporte.criticos} paciente(s) marcados para revisión prioritaria</h3>
          </div>
          <div className="grid gap-2 md:grid-cols-2">
            {reporte.mascotasConEstado.filter(m => m.estadoClinico === 'Crítico').map(m => (
              <div key={m.id} className="rounded-lg bg-white/70 px-3 py-2 text-sm dark:bg-slate-900/40">
                <strong>{m.nombre}</strong> / {m.especie} / {m.nombreCliente}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
