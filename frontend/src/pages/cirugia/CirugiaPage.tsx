import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { AlertCircle, Calendar, CheckCircle, Clock, FileText, Plus, Scissors } from 'lucide-react'
import { motion } from 'framer-motion'
import { Card, Modal, Button, Input, Select, Textarea, SearchBar, EmptyState } from '@/components/ui'
import { useRole } from '@/routes/ProtectedRoute'
import { mascotaService, usuarioService } from '@/services'
import { addPendingCharge } from '@/utils/billing'
import { formatCurrency } from '@/utils'
import type { MascotaList, VeterinarioList } from '@/types'
import toast from 'react-hot-toast'

const TIPOS = ['Esterilizacion', 'Castracion', 'Extraccion dental', 'Cirugia ortopedica', 'Cirugia abdominal', 'Tumor/biopsia', 'Cesarea', 'Otro']
const ESTADOS = ['Programada', 'Preparacion', 'En proceso', 'Recuperacion', 'Completada', 'Cancelada']
const PRECIOS: Record<string, number> = {
  Esterilizacion: 280,
  Castracion: 200,
  'Extraccion dental': 150,
  'Cirugia ortopedica': 420,
  'Cirugia abdominal': 380,
  'Tumor/biopsia': 180,
  Cesarea: 350,
  Otro: 120,
}

const estadoConfig: Record<string, { color: string; icon: React.ReactNode }> = {
  Programada: { color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400', icon: <Calendar className="h-3 w-3" /> },
  Preparacion: { color: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400', icon: <Clock className="h-3 w-3" /> },
  'En proceso': { color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400', icon: <Clock className="h-3 w-3" /> },
  Recuperacion: { color: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-400', icon: <Clock className="h-3 w-3" /> },
  Completada: { color: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400', icon: <CheckCircle className="h-3 w-3" /> },
  Cancelada: { color: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400', icon: <AlertCircle className="h-3 w-3" /> },
}

interface Cirugia {
  id: number
  tipo: string
  mascota: string
  especie: string
  cliente: string
  vet: string
  fecha: string
  duracion: number
  estado: string
  anestesia: string
  notas: string
  costo: number
}

const INITIAL: Cirugia[] = [
  { id: 1, tipo: 'Esterilizacion', mascota: 'Luna', especie: 'Gato', cliente: 'Ana Torres', vet: 'Dra. Maria Gonzalez', fecha: '2026-05-23', duracion: 45, estado: 'Completada', anestesia: 'General', notas: 'Sin complicaciones. Alta a las 3h.', costo: 280 },
  { id: 2, tipo: 'Extraccion dental', mascota: 'Max', especie: 'Perro', cliente: 'Juan Perez', vet: 'Dr. Carlos Ramirez', fecha: '2026-05-22', duracion: 60, estado: 'Completada', anestesia: 'General', notas: '3 piezas extraidas. Antibiotico 7 dias.', costo: 150 },
  { id: 3, tipo: 'Cirugia ortopedica', mascota: 'Bella', especie: 'Perro', cliente: 'Roberto Silva', vet: 'Dra. Maria Gonzalez', fecha: '2026-05-28', duracion: 120, estado: 'Programada', anestesia: 'General + Epidural', notas: 'Displasia de cadera izquierda.', costo: 420 },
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

export function CirugiaPage() {
  const { canCreate } = useRole()
  const [cirugias, setCirugias] = useState<Cirugia[]>(INITIAL)
  const [search, setSearch] = useState('')
  const [estadoFilter, setEstadoFilter] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [estadoId, setEstadoId] = useState<number | null>(null)
  const [nuevoEstado, setNuevoEstado] = useState('')
  const [form, setForm] = useState({ tipo: '', mascotaId: '', cliente: '', vet: '', fecha: '', duracion: '60', anestesia: 'General', notas: '', costo: '' })

  const { data: mascotasData, isLoading: loadingMascotas } = useQuery({
    queryKey: ['mascotas-cirugia'],
    queryFn: () => mascotaService.getAll({ page: 1, pageSize: 200 }),
  })
  const mascotas = readList<MascotaList>(mascotasData)
  const { data: veterinariosData, isLoading: loadingVeterinarios } = useQuery({
    queryKey: ['veterinarios-cirugia'],
    queryFn: usuarioService.getVeterinarios,
  })
  const veterinarios = readList<VeterinarioList>(veterinariosData)

  const filtered = cirugias.filter(c => {
    const q = search.toLowerCase()
    return (!q || c.mascota.toLowerCase().includes(q) || c.tipo.toLowerCase().includes(q) || c.cliente.toLowerCase().includes(q)) &&
      (!estadoFilter || c.estado === estadoFilter)
  })

  const totalCosto = cirugias.filter(c => c.estado === 'Completada').reduce((acc, c) => acc + c.costo, 0)

  const handleSave = () => {
    if (!form.tipo || !form.mascotaId || !form.fecha) {
      toast.error('Completa tipo de cirugia, mascota y fecha')
      return
    }
    const mascota = mascotas.find(m => mascotaId(m) === form.mascotaId)
    if (!mascota) {
      toast.error('Selecciona una mascota registrada')
      return
    }

    const costo = Number(form.costo) || PRECIOS[form.tipo] || 0
    const nueva: Cirugia = {
      id: Date.now(),
      tipo: form.tipo,
      mascota: field(mascota, 'nombre', 'Nombre'),
      especie: field(mascota, 'especie', 'Especie'),
      cliente: field(mascota, 'nombreCliente', 'NombreCliente'),
      vet: form.vet,
      fecha: form.fecha,
      duracion: Number(form.duracion) || 60,
      estado: 'Programada',
      anestesia: form.anestesia,
      notas: form.notas,
      costo,
    }

    setCirugias(prev => [nueva, ...prev])
    addPendingCharge({ cliente: nueva.cliente, mascota: nueva.mascota, desc: nueva.tipo, precio: nueva.costo, origen: 'Cirugia' })
    toast.success('Cirugia programada y agregada a facturacion')
    setModalOpen(false)
    setForm({ tipo: '', mascotaId: '', cliente: '', vet: '', fecha: '', duracion: '60', anestesia: 'General', notas: '', costo: '' })
  }

  const handleCambiarEstado = () => {
    if (!nuevoEstado || !estadoId) return
    setCirugias(prev => prev.map(c => c.id === estadoId ? { ...c, estado: nuevoEstado } : c))
    toast.success('Estado actualizado')
    setEstadoId(null)
    setNuevoEstado('')
  }

  const exportarPDF = (c: Cirugia) => {
    const iva = c.costo * 0.12
    const total = c.costo + iva
    const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<title>Reporte Cirugia - ${c.mascota}</title>
<style>
  @page{size:A4;margin:14mm}
  *{box-sizing:border-box}
  body{font-family:Arial,Helvetica,sans-serif;margin:0;color:#102033;background:#fff;font-size:12px}
  .sheet{min-height:100vh;position:relative}
  .top{display:flex;justify-content:space-between;gap:24px;align-items:flex-start;border-bottom:4px solid #0ea5e9;padding-bottom:16px}
  .brand{display:flex;gap:12px;align-items:center}
  .logo{width:48px;height:48px;border-radius:14px;background:#0ea5e9;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:22px}
  .brand h1{margin:0;font-size:28px;line-height:1;color:#0f172a}
  .brand h1 span{color:#0ea5e9}
  .muted{color:#64748b}
  .doc{text-align:right}
  .doc h2{margin:0 0 6px;font-size:18px;letter-spacing:.04em;color:#0f172a}
  .pill{display:inline-block;border-radius:999px;background:#ecfeff;color:#0369a1;border:1px solid #bae6fd;padding:5px 10px;font-weight:700;font-size:11px}
  .section{margin-top:18px}
  .section-title{font-size:12px;font-weight:900;letter-spacing:.08em;text-transform:uppercase;color:#0369a1;margin:0 0 8px}
  .grid{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}
  .box{border:1px solid #dbe5f0;border-radius:12px;padding:11px;background:#fbfdff;min-height:62px}
  .box.w2{grid-column:span 2}.box.w4{grid-column:span 4}
  .label{font-size:9px;text-transform:uppercase;letter-spacing:.06em;color:#64748b;margin-bottom:5px;font-weight:800}
  .value{font-size:13px;font-weight:800;color:#0f172a;line-height:1.35}
  .status{color:${c.estado === 'Completada' ? '#059669' : c.estado === 'Cancelada' ? '#dc2626' : '#2563eb'}}
  table{width:100%;border-collapse:collapse;border:1px solid #dbe5f0;border-radius:12px;overflow:hidden}
  th{background:#0f172a;color:white;text-align:left;padding:10px;font-size:10px;text-transform:uppercase;letter-spacing:.06em}
  td{padding:10px;border-top:1px solid #e2e8f0}
  .money{font-weight:900;text-align:right}
  .total-card{margin-left:auto;margin-top:10px;width:270px;border:1px solid #bae6fd;background:#f0f9ff;border-radius:14px;padding:12px}
  .row{display:flex;justify-content:space-between;padding:5px 0}
  .final{border-top:2px solid #0ea5e9;margin-top:6px;padding-top:9px;font-size:18px;font-weight:900}
  .notes{border:1px solid #dbe5f0;background:#fbfdff;border-radius:12px;padding:12px;min-height:72px;line-height:1.5}
  .signatures{display:grid;grid-template-columns:1fr 1fr;gap:32px;margin-top:34px}
  .sig{border-top:1px solid #94a3b8;text-align:center;padding-top:8px;color:#475569;font-size:11px}
  .footer{position:absolute;bottom:0;left:0;right:0;border-top:1px solid #e2e8f0;padding-top:10px;display:flex;justify-content:space-between;color:#64748b;font-size:10px}
</style>
</head>
<body>
<div class="sheet">
  <header class="top">
    <div class="brand">
      <div class="logo">VS</div>
      <div>
        <h1>Vet<span>Sphere</span></h1>
        <div class="muted">Clinica Veterinaria Premium</div>
        <div class="muted">Quito, Ecuador · +593 989-188-046</div>
      </div>
    </div>
    <div class="doc">
      <h2>REPORTE QUIRURGICO</h2>
      <div class="pill">${c.estado}</div>
      <div class="muted" style="margin-top:8px">Generado: ${new Date().toLocaleDateString('es-EC')}</div>
      <div class="muted">Codigo: CIR-${String(c.id).padStart(5, '0')}</div>
    </div>
  </header>

  <section class="section">
    <h3 class="section-title">Ficha del paciente</h3>
    <div class="grid">
      <div class="box w2"><div class="label">Paciente</div><div class="value">${c.mascota}</div></div>
      <div class="box"><div class="label">Especie</div><div class="value">${c.especie || 'No registrada'}</div></div>
      <div class="box"><div class="label">Propietario</div><div class="value">${c.cliente}</div></div>
    </div>
  </section>

  <section class="section">
    <h3 class="section-title">Procedimiento</h3>
    <div class="grid">
      <div class="box w2"><div class="label">Tipo de cirugia</div><div class="value">${c.tipo}</div></div>
      <div class="box"><div class="label">Fecha</div><div class="value">${c.fecha}</div></div>
      <div class="box"><div class="label">Duracion</div><div class="value">${c.duracion} minutos</div></div>
      <div class="box w2"><div class="label">Veterinario responsable</div><div class="value">${c.vet || 'Pendiente de asignacion'}</div></div>
      <div class="box"><div class="label">Anestesia</div><div class="value">${c.anestesia}</div></div>
      <div class="box"><div class="label">Estado</div><div class="value status">${c.estado}</div></div>
    </div>
  </section>

  <section class="section">
    <h3 class="section-title">Detalle economico</h3>
    <table>
      <thead><tr><th>Concepto</th><th>Area</th><th style="text-align:right">Valor</th></tr></thead>
      <tbody>
        <tr><td>${c.tipo}</td><td>Cirugia</td><td class="money">${formatCurrency(c.costo)}</td></tr>
        <tr><td>Insumos quirurgicos y control postoperatorio</td><td>Clinica</td><td class="money">Incluido</td></tr>
      </tbody>
    </table>
    <div class="total-card">
      <div class="row"><span>Subtotal</span><strong>${formatCurrency(c.costo)}</strong></div>
      <div class="row"><span>IVA 12%</span><strong>${formatCurrency(iva)}</strong></div>
      <div class="row final"><span>Total</span><span>${formatCurrency(total)}</span></div>
    </div>
  </section>

  <section class="section">
    <h3 class="section-title">Observaciones e indicaciones</h3>
    <div class="notes">
      <strong>Notas clinicas:</strong> ${c.notas || 'Sin observaciones registradas.'}<br>
      <strong>Indicaciones:</strong> mantener reposo, controlar apetito y temperatura, administrar medicacion segun receta y acudir a control si presenta sangrado, fiebre o decaimiento.
    </div>
  </section>

  <div class="signatures">
    <div class="sig">Firma veterinario responsable</div>
    <div class="sig">Firma propietario / responsable</div>
  </div>

  <footer class="footer">
    <span>VetSphere · Documento clinico confidencial</span>
    <span>Reporte generado automaticamente</span>
  </footer>
</div>
<script>window.onload=()=>setTimeout(()=>window.print(),250)</script>
</body>
</html>`
    const win = window.open('', '_blank')
    if (!win) return toast.error('Permite ventanas emergentes')
    win.document.write(html)
    win.document.close()
    win.print()
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="page-title">Cirugias</h1>
          <p className="page-subtitle">Procedimientos quirurgicos con cargos automaticos</p>
        </div>
        {canCreate && <Button icon={<Plus className="h-4 w-4" />} onClick={() => setModalOpen(true)}>Programar cirugia</Button>}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Kpi label="Total" value={String(cirugias.length)} />
        <Kpi label="Completadas" value={String(cirugias.filter(c => c.estado === 'Completada').length)} tone="green" />
        <Kpi label="Programadas" value={String(cirugias.filter(c => c.estado === 'Programada').length)} tone="blue" />
        <Kpi label="Facturado" value={formatCurrency(totalCosto)} tone="purple" />
      </div>

      <div className="card flex flex-wrap gap-3 p-4">
        <SearchBar value={search} onChange={setSearch} placeholder="Buscar por mascota, cliente o tipo..." className="min-w-48 flex-1" />
        <select value={estadoFilter} onChange={e => setEstadoFilter(e.target.value)} className="input-field w-48">
          <option value="">Todos los estados</option>
          {ESTADOS.map(e => <option key={e} value={e}>{e}</option>)}
        </select>
      </div>

      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="card p-0"><EmptyState title="No se encontraron cirugias" icon={<Scissors className="h-6 w-6" />} /></div>
        ) : filtered.map((c, i) => {
          const cfg = estadoConfig[c.estado] ?? estadoConfig.Programada
          return (
            <motion.div key={c.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
              <Card className="p-4 transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-purple-500/10">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-purple-500/15 text-purple-400"><Scissors className="h-5 w-5" /></div>
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 dark:text-white">{c.tipo}</p>
                      <p className="text-xs text-slate-500">{c.mascota} - {c.cliente}</p>
                      <p className="mt-1 text-xs text-slate-400">{c.vet || 'Veterinario pendiente'} - {c.fecha} - {c.duracion} min - {c.anestesia}</p>
                    </div>
                  </div>
                  <p className="font-black text-purple-500">{formatCurrency(c.costo)}</p>
                  <span className={`badge flex w-fit items-center gap-1 ${cfg.color}`}>{cfg.icon}{c.estado}</span>
                  <div className="flex gap-1">
                    <button onClick={() => { setEstadoId(c.id); setNuevoEstado(c.estado) }} className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-cyan-300" title="Editar estado"><Clock className="h-4 w-4" /></button>
                    <button onClick={() => exportarPDF(c)} className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-cyan-300" title="Reporte"><FileText className="h-4 w-4" /></button>
                  </div>
                </div>
              </Card>
            </motion.div>
          )
        })}
      </div>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Programar Cirugia" size="lg">
        <div className="space-y-4">
          <Select label="Tipo de cirugia *" value={form.tipo} onChange={e => setForm(f => ({ ...f, tipo: e.target.value, costo: String(PRECIOS[e.target.value] ?? '') }))}>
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
          <div className="grid gap-3 sm:grid-cols-2">
            <Select label="Veterinario" value={form.vet} onChange={e => setForm(f => ({ ...f, vet: e.target.value }))}>
              <option value="">{loadingVeterinarios ? 'Cargando veterinarios...' : 'Seleccionar veterinario...'}</option>
              {!loadingVeterinarios && veterinarios.length === 0 && <option value="" disabled>No hay veterinarios registrados disponibles</option>}
              {veterinarios.map(v => <option key={field(v, 'id', 'Id')} value={vetName(v)}>{vetName(v)}</option>)}
            </Select>
            <Input label="Fecha *" type="date" value={form.fecha} onChange={e => setForm(f => ({ ...f, fecha: e.target.value }))} />
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <Input label="Duracion (min)" type="number" value={form.duracion} onChange={e => setForm(f => ({ ...f, duracion: e.target.value }))} />
            <Input label="Anestesia" value={form.anestesia} onChange={e => setForm(f => ({ ...f, anestesia: e.target.value }))} />
            <Input label="Costo ($)" type="number" step="0.01" value={form.costo} onChange={e => setForm(f => ({ ...f, costo: e.target.value }))} />
          </div>
          <Textarea label="Notas" value={form.notas} onChange={e => setForm(f => ({ ...f, notas: e.target.value }))} placeholder="Observaciones previas..." />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancelar</Button>
            <Button onClick={handleSave}>Programar</Button>
          </div>
        </div>
      </Modal>

      <Modal isOpen={estadoId !== null} onClose={() => setEstadoId(null)} title="Editar estado" size="sm">
        <div className="space-y-4">
          <Select label="Estado" value={nuevoEstado} onChange={e => setNuevoEstado(e.target.value)}>
            {ESTADOS.map(e => <option key={e} value={e}>{e}</option>)}
          </Select>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setEstadoId(null)}>Cancelar</Button>
            <Button onClick={handleCambiarEstado}>Guardar</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

function Kpi({ label, value, tone = 'default' }: { label: string; value: string; tone?: 'default' | 'green' | 'blue' | 'purple' }) {
  const color = tone === 'green' ? 'text-green-500' : tone === 'blue' ? 'text-blue-500' : tone === 'purple' ? 'text-purple-500' : 'text-slate-900 dark:text-white'
  return <Card className="p-4 text-center"><p className={`text-2xl font-black ${color}`}>{value}</p><p className="text-xs text-slate-500">{label}</p></Card>
}
