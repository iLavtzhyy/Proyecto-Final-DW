import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { AlertCircle, CheckCircle, Clock, Edit3, FlaskConical, Plus } from 'lucide-react'
import { motion } from 'framer-motion'
import { Card, Modal, Button, Input, Select, Textarea, SearchBar, EmptyState } from '@/components/ui'
import { useRole } from '@/routes/ProtectedRoute'
import { mascotaService, usuarioService } from '@/services'
import { addPendingCharge } from '@/utils/billing'
import { formatCurrency } from '@/utils'
import type { MascotaList, VeterinarioList } from '@/types'
import toast from 'react-hot-toast'

const TIPOS = ['Hemograma completo', 'Quimica sanguinea', 'Urianalisis', 'Coprologico', 'Cultivo y antibiograma', 'Radiografia', 'Ecografia', 'Biopsia', 'Prueba alergenos', 'PCR']
const PRECIOS: Record<string, number> = {
  'Hemograma completo': 28,
  'Quimica sanguinea': 34,
  Urianalisis: 22,
  Coprologico: 20,
  'Cultivo y antibiograma': 45,
  Radiografia: 50,
  Ecografia: 55,
  Biopsia: 65,
  'Prueba alergenos': 70,
  PCR: 60,
}
const ESTADOS = ['Pendiente', 'Procesando', 'Listo', 'Cancelado']

type Examen = {
  id: number
  tipo: string
  mascota: string
  especie: string
  cliente: string
  vet: string
  fecha: string
  estado: string
  resultado: string
  urgente: boolean
  costo: number
}

const estadoConfig: Record<string, { color: string; icon: React.ReactNode }> = {
  Listo: { color: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400', icon: <CheckCircle className="h-3 w-3" /> },
  Procesando: { color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400', icon: <Clock className="h-3 w-3" /> },
  Pendiente: { color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400', icon: <Clock className="h-3 w-3" /> },
  Cancelado: { color: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400', icon: <AlertCircle className="h-3 w-3" /> },
}

const INITIAL: Examen[] = [
  { id: 1, tipo: 'Hemograma completo', mascota: 'Max', especie: 'Perro', cliente: 'Juan Perez', vet: 'Dra. Gonzalez', fecha: '2026-05-24', estado: 'Listo', resultado: 'Leucocitosis leve (15,200). Resto dentro de parametros normales.', urgente: false, costo: 28 },
  { id: 2, tipo: 'Quimica sanguinea', mascota: 'Luna', especie: 'Gato', cliente: 'Ana Torres', vet: 'Dr. Ramirez', fecha: '2026-05-24', estado: 'Procesando', resultado: '', urgente: true, costo: 34 },
  { id: 3, tipo: 'Ecografia', mascota: 'Bella', especie: 'Perro', cliente: 'Roberto Silva', vet: 'Dra. Gonzalez', fecha: '2026-05-23', estado: 'Listo', resultado: 'Sin masas abdominales. Rinones de tamano normal. Bazo homogeneo.', urgente: false, costo: 55 },
]

function readList<T>(value: unknown): T[] {
  if (Array.isArray(value)) return value as T[]
  if (!value || typeof value !== 'object') return []
  const response = value as { data?: T[]; Data?: T[] }
  return response.data ?? response.Data ?? []
}

function field<T = string>(value: unknown, camel: string, pascal: string, fallback = ''): T {
  const record = value as Record<string, unknown>
  return (record?.[camel] ?? record?.[pascal] ?? fallback) as T
}

function mascotaId(mascota: MascotaList) {
  return String(field<number>(mascota, 'id', 'Id', ''))
}

function mascotaLabel(mascota: MascotaList) {
  const nombre = field(mascota, 'nombre', 'Nombre')
  const cliente = field(mascota, 'nombreCliente', 'NombreCliente')
  const especie = field(mascota, 'especie', 'Especie')
  return `${nombre} - ${cliente} (${especie})`
}

function vetName(vet: VeterinarioList) {
  const nombreCompleto = field(vet, 'nombreCompleto', 'NombreCompleto')
  if (nombreCompleto) return nombreCompleto
  const nombre = field(vet, 'nombre', 'Nombre')
  const apellido = field(vet, 'apellido', 'Apellido')
  return `${nombre} ${apellido}`.trim() || field(vet, 'email', 'Email', 'Veterinario')
}

export function LaboratorioPage() {
  const { canCreate } = useRole()
  const [examenes, setExamenes] = useState<Examen[]>(INITIAL)
  const [search, setSearch] = useState('')
  const [estadoFilter, setEstadoFilter] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Examen | null>(null)
  const [form, setForm] = useState({ tipo: '', mascotaId: '', cliente: '', vet: '', fecha: '', urgente: false, costo: '', notas: '' })
  const [editForm, setEditForm] = useState({ estado: 'Pendiente', resultado: '', costo: '' })

  const { data: mascotasData, isLoading: loadingMascotas } = useQuery({
    queryKey: ['mascotas-laboratorio'],
    queryFn: () => mascotaService.getAll({ page: 1, pageSize: 200 }),
  })
  const mascotas = readList<MascotaList>(mascotasData)
  const { data: veterinariosData, isLoading: loadingVeterinarios } = useQuery({
    queryKey: ['veterinarios-laboratorio'],
    queryFn: usuarioService.getVeterinarios,
  })
  const veterinarios = readList<VeterinarioList>(veterinariosData)

  const filtered = examenes.filter(e => {
    const q = search.toLowerCase()
    return (!q || e.mascota.toLowerCase().includes(q) || e.tipo.toLowerCase().includes(q) || e.cliente.toLowerCase().includes(q)) &&
      (!estadoFilter || e.estado === estadoFilter)
  })

  const handleSave = () => {
    if (!form.tipo || !form.mascotaId) {
      toast.error('Selecciona tipo de examen y mascota')
      return
    }
    const mascota = mascotas.find(m => mascotaId(m) === form.mascotaId)
    if (!mascota) return toast.error('Selecciona una mascota registrada')

    const costo = Number(form.costo) || PRECIOS[form.tipo] || 0
    const examen: Examen = {
      id: Date.now(),
      tipo: form.tipo,
      mascota: field(mascota, 'nombre', 'Nombre'),
      especie: field(mascota, 'especie', 'Especie'),
      cliente: field(mascota, 'nombreCliente', 'NombreCliente'),
      vet: form.vet,
      fecha: form.fecha || new Date().toISOString().slice(0, 10),
      estado: 'Pendiente',
      resultado: form.notas,
      urgente: form.urgente,
      costo,
    }
    setExamenes(prev => [examen, ...prev])
    addPendingCharge({ cliente: examen.cliente, mascota: examen.mascota, desc: examen.tipo, precio: examen.costo, origen: 'Laboratorio' })
    toast.success('Examen solicitado y cargo agregado a facturacion')
    setModalOpen(false)
    setForm({ tipo: '', mascotaId: '', cliente: '', vet: '', fecha: '', urgente: false, costo: '', notas: '' })
  }

  const openEdit = (e: Examen) => {
    setEditing(e)
    setEditForm({ estado: e.estado, resultado: e.resultado, costo: String(e.costo) })
  }

  const saveEdit = () => {
    if (!editing) return
    setExamenes(prev => prev.map(e => e.id === editing.id ? { ...e, estado: editForm.estado, resultado: editForm.resultado, costo: Number(editForm.costo) || e.costo } : e))
    toast.success('Examen actualizado')
    setEditing(null)
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="page-title">Laboratorio</h1>
          <p className="page-subtitle">Examenes clinicos, resultados y cobros automaticos</p>
        </div>
        {canCreate && <Button icon={<Plus className="h-4 w-4" />} onClick={() => setModalOpen(true)}>Solicitar examen</Button>}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Kpi label="Total" value={String(examenes.length)} />
        <Kpi label="Listos" value={String(examenes.filter(e => e.estado === 'Listo').length)} tone="green" />
        <Kpi label="Procesando" value={String(examenes.filter(e => e.estado === 'Procesando').length)} tone="blue" />
        <Kpi label="Urgentes" value={String(examenes.filter(e => e.urgente).length)} tone="red" />
      </div>

      <div className="card flex flex-wrap gap-3 p-4">
        <SearchBar value={search} onChange={setSearch} placeholder="Buscar por mascota, cliente o examen..." className="min-w-48 flex-1" />
        <select value={estadoFilter} onChange={e => setEstadoFilter(e.target.value)} className="input-field w-44">
          <option value="">Todos</option>
          {ESTADOS.map(e => <option key={e} value={e}>{e}</option>)}
        </select>
      </div>

      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="card p-0"><EmptyState title="No se encontraron examenes" icon={<FlaskConical className="h-6 w-6" />} /></div>
        ) : filtered.map((e, i) => {
          const cfg = estadoConfig[e.estado] ?? estadoConfig.Pendiente
          return (
            <motion.div key={e.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
              <Card className="p-4 transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-amber-500/10">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400"><FlaskConical className="h-5 w-5" /></div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-bold text-slate-900 dark:text-white">{e.tipo}</p>
                        {e.urgente && <span className="rounded-lg bg-red-500/15 px-2 py-0.5 text-[10px] font-black text-red-400">URGENTE</span>}
                      </div>
                      <p className="text-xs text-slate-500">{e.mascota} - {e.cliente} - {e.fecha}</p>
                      <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{e.resultado || 'Resultado pendiente...'}</p>
                    </div>
                  </div>
                  <p className="font-black text-amber-500">{formatCurrency(e.costo)}</p>
                  <span className={`badge flex w-fit items-center gap-1 ${cfg.color}`}>{cfg.icon}{e.estado}</span>
                  <button onClick={() => openEdit(e)} className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-cyan-300" title="Editar examen"><Edit3 className="h-4 w-4" /></button>
                </div>
              </Card>
            </motion.div>
          )
        })}
      </div>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Solicitar examen" size="lg">
        <div className="space-y-4">
          <Select label="Tipo de examen *" value={form.tipo} onChange={e => setForm(f => ({ ...f, tipo: e.target.value, costo: String(PRECIOS[e.target.value] ?? '') }))}>
            <option value="">Seleccionar...</option>
            {TIPOS.map(t => <option key={t} value={t}>{t} - {formatCurrency(PRECIOS[t])}</option>)}
          </Select>
          <div className="grid gap-3 sm:grid-cols-2">
            <Select label="Mascota registrada *" value={form.mascotaId} onChange={e => {
              const mascota = mascotas.find(m => mascotaId(m) === e.target.value)
              setForm(f => ({ ...f, mascotaId: e.target.value, cliente: mascota ? field(mascota, 'nombreCliente', 'NombreCliente') : '' }))
            }}>
              <option value="">{loadingMascotas ? 'Cargando mascotas...' : 'Seleccionar mascota...'}</option>
              {!loadingMascotas && mascotas.length === 0 && <option value="" disabled>No hay mascotas registradas disponibles</option>}
              {mascotas.map(m => <option key={mascotaId(m)} value={mascotaId(m)}>{mascotaLabel(m)}</option>)}
            </Select>
            <Input label="Propietario" value={form.cliente} readOnly />
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <Select label="Veterinario" value={form.vet} onChange={e => setForm(f => ({ ...f, vet: e.target.value }))}>
              <option value="">{loadingVeterinarios ? 'Cargando veterinarios...' : 'Seleccionar veterinario...'}</option>
              {!loadingVeterinarios && veterinarios.length === 0 && <option value="" disabled>No hay veterinarios registrados disponibles</option>}
              {veterinarios.map(v => <option key={field(v, 'id', 'Id')} value={vetName(v)}>{vetName(v)}</option>)}
            </Select>
            <Input label="Fecha" type="date" value={form.fecha} onChange={e => setForm(f => ({ ...f, fecha: e.target.value }))} />
            <Input label="Costo ($)" type="number" step="0.01" value={form.costo} onChange={e => setForm(f => ({ ...f, costo: e.target.value }))} />
          </div>
          <Textarea label="Notas / resultado inicial" value={form.notas} onChange={e => setForm(f => ({ ...f, notas: e.target.value }))} />
          <label className="flex items-center gap-2 text-sm font-semibold text-red-400">
            <input type="checkbox" checked={form.urgente} onChange={e => setForm(f => ({ ...f, urgente: e.target.checked }))} />
            Marcar como urgente
          </label>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancelar</Button>
            <Button onClick={handleSave}>Solicitar</Button>
          </div>
        </div>
      </Modal>

      <Modal isOpen={!!editing} onClose={() => setEditing(null)} title="Editar examen" size="md">
        <div className="space-y-4">
          <Select label="Estado" value={editForm.estado} onChange={e => setEditForm(f => ({ ...f, estado: e.target.value }))}>
            {ESTADOS.map(e => <option key={e} value={e}>{e}</option>)}
          </Select>
          <Input label="Costo ($)" type="number" step="0.01" value={editForm.costo} onChange={e => setEditForm(f => ({ ...f, costo: e.target.value }))} />
          <Textarea label="Resultado" value={editForm.resultado} onChange={e => setEditForm(f => ({ ...f, resultado: e.target.value }))} rows={4} />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setEditing(null)}>Cancelar</Button>
            <Button onClick={saveEdit}>Guardar</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

function Kpi({ label, value, tone = 'default' }: { label: string; value: string; tone?: 'default' | 'green' | 'blue' | 'red' }) {
  const color = tone === 'green' ? 'text-green-500' : tone === 'blue' ? 'text-blue-500' : tone === 'red' ? 'text-red-500' : 'text-slate-900 dark:text-white'
  return <Card className="p-4 text-center"><p className={`text-2xl font-black ${color}`}>{value}</p><p className="text-xs text-slate-500">{label}</p></Card>
}
