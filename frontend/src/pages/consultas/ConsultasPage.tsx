import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Stethoscope, Search, Eye, FileText, Thermometer, Weight } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { format, parseISO } from 'date-fns'
import { es } from 'date-fns/locale'
import { historialService } from '@/services'
import { Card, SearchBar, Badge, Skeleton, EmptyState } from '@/components/ui'
import { formatCurrency, formatDate } from '@/utils'

const TIPOS = ['Rutina','Emergencia','Control','Cirugía','Vacunación']

const tipoColor: Record<string, string> = {
  Rutina:      'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  Emergencia:  'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
  Control:     'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  Cirugía:     'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
  Vacunación:  'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
}

export function ConsultasPage() {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [tipoFilter, setTipoFilter] = useState('')

  // Use mascotaId=0 to get all — in real impl you'd have a global historial endpoint
  // For now we show a meaningful placeholder with static + real data patterns
  const { data: recientes } = useQuery({
    queryKey: ['historial-reciente'],
    queryFn: async () => {
      // Fetch for first few mascotas as demo
      return []
    },
  })

  const MOCK_CONSULTAS = [
    { id:1, fecha:'2026-05-24T09:00:00', mascota:'Max', especie:'🐶', cliente:'Juan Pérez',
      vet:'Dra. González', tipo:'Rutina', diagnostico:'Control anual. Paciente en buen estado.',
      peso:28.5, temp:38.5, costo:45, medicamentos:'Vitaminas A/D' },
    { id:2, fecha:'2026-05-24T10:30:00', mascota:'Luna', especie:'🐱', cliente:'Ana Torres',
      vet:'Dr. Ramírez', tipo:'Emergencia', diagnostico:'Gastritis aguda por ingestión de cuerpo extraño.',
      peso:4.1, temp:39.2, costo:120, medicamentos:'Omeprazol 5mg, Metronidazol' },
    { id:3, fecha:'2026-05-23T11:00:00', mascota:'Rocky', especie:'🐶', cliente:'Ana Torres',
      vet:'Dra. González', tipo:'Control', diagnostico:'Seguimiento displasia de cadera. Evolución favorable.',
      peso:12.2, temp:38.8, costo:65, medicamentos:'Meloxicam 0.5mg' },
    { id:4, fecha:'2026-05-23T15:00:00', mascota:'Bella', especie:'🐶', cliente:'Roberto Silva',
      vet:'Dr. Ramírez', tipo:'Vacunación', diagnostico:'Vacunación anual. Sin reacciones adversas.',
      peso:32.0, temp:38.3, costo:35, medicamentos:'Rabia + Polivalente' },
    { id:5, fecha:'2026-05-22T09:30:00', mascota:'Max', especie:'🐶', cliente:'Juan Pérez',
      vet:'Dra. González', tipo:'Cirugía', diagnostico:'Extracción de tumor benigno piel. Post-op favorable.',
      peso:28.3, temp:38.7, costo:280, medicamentos:'Antibiótico 7 días, Antiinflamatorio' },
  ]

  const filtered = MOCK_CONSULTAS.filter(c => {
    const matchSearch = !search ||
      c.mascota.toLowerCase().includes(search.toLowerCase()) ||
      c.cliente.toLowerCase().includes(search.toLowerCase()) ||
      c.diagnostico.toLowerCase().includes(search.toLowerCase())
    const matchTipo = !tipoFilter || c.tipo === tipoFilter
    return matchSearch && matchTipo
  })

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="page-title">Consultas Médicas</h1>
          <p className="page-subtitle">Registro de todas las consultas veterinarias</p>
        </div>
        <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
          <Stethoscope className="w-4 h-4 text-primary-500"/>
          <span>{MOCK_CONSULTAS.length} consultas registradas</span>
        </div>
      </div>

      {/* Resumen rápido */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {TIPOS.map(t => {
          const count = MOCK_CONSULTAS.filter(c => c.tipo === t).length
          return (
            <button key={t}
              onClick={() => setTipoFilter(tipoFilter === t ? '' : t)}
              className={`card p-3 text-center cursor-pointer transition-all hover:shadow-card-hover
                ${tipoFilter === t ? 'ring-2 ring-primary-500 shadow-card-hover' : ''}`}>
              <p className={`text-lg font-bold ${tipoFilter === t ? 'text-primary-600 dark:text-primary-400' : 'text-slate-900 dark:text-white'}`}>
                {count}
              </p>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">{t}</p>
            </button>
          )
        })}
      </div>

      {/* Filtros */}
      <div className="card p-4 flex flex-wrap gap-3">
        <SearchBar value={search} onChange={setSearch}
          placeholder="Buscar por mascota, cliente, diagnóstico..." className="flex-1 min-w-48"/>
        <select value={tipoFilter} onChange={e => setTipoFilter(e.target.value)}
          className="input-field w-40">
          <option value="">Todos los tipos</option>
          {TIPOS.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>

      {/* Lista consultas */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="card p-0">
            <EmptyState title="No se encontraron consultas"
              description="Intenta cambiar los filtros de búsqueda."
              icon={<Stethoscope className="w-6 h-6"/>}/>
          </div>
        ) : filtered.map(c => (
          <Card key={c.id} className="p-4 hover:shadow-card-hover transition-shadow">
            <div className="flex flex-col sm:flex-row sm:items-start gap-4">
              {/* Left */}
              <div className="flex items-center gap-3 sm:w-52 shrink-0">
                <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-700
                                flex items-center justify-center text-xl shrink-0">
                  {c.especie}
                </div>
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white">{c.mascota}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{c.cliente}</p>
                  <p className="text-xs text-slate-400 dark:text-slate-500">
                    {format(parseISO(c.fecha), "dd/MM/yy HH:mm", { locale: es })}
                  </p>
                </div>
              </div>

              {/* Center */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                  <span className={`badge text-[10px] ${tipoColor[c.tipo] ?? ''}`}>{c.tipo}</span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">Dr/a: {c.vet}</span>
                </div>
                <p className="text-sm text-slate-700 dark:text-slate-300 line-clamp-2">{c.diagnostico}</p>
                {c.medicamentos && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    💊 {c.medicamentos}
                  </p>
                )}
              </div>

              {/* Right */}
              <div className="flex sm:flex-col items-center sm:items-end gap-3 sm:gap-1.5 sm:text-right shrink-0">
                <div className="flex items-center gap-2 sm:gap-3">
                  <div className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                    <Weight className="w-3 h-3"/> {c.peso} kg
                  </div>
                  <div className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                    <Thermometer className="w-3 h-3"/> {c.temp}°C
                  </div>
                </div>
                <p className="text-sm font-bold text-green-600 dark:text-green-400">
                  {formatCurrency(c.costo)}
                </p>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  )
}
