import { useEffect, useMemo, useState } from 'react'
import { CheckCircle, Clock, DollarSign, Download, Eye, Plus, Receipt, XCircle } from 'lucide-react'
import { Card, Modal, Button, Select, SearchBar, EmptyState } from '@/components/ui'
import { useRole } from '@/routes/ProtectedRoute'
import { formatCurrency } from '@/utils'
import { clearPendingCharges, getPendingCharges, type PendingCharge } from '@/utils/billing'
import toast from 'react-hot-toast'

type EstadoFactura = 'Pagada' | 'Pendiente' | 'Anulada'
type Servicio = { desc: string; precio: number }
type Factura = {
  id: string
  fecha: string
  cliente: string
  mascota: string
  servicios: Servicio[]
  subtotal: number
  iva: number
  total: number
  estado: EstadoFactura
  metodoPago: string
}

const CLIENTES_REGISTRADOS = [
  { cliente: 'Juan Perez', mascota: 'Max' },
  { cliente: 'Ana Torres', mascota: 'Luna' },
  { cliente: 'Ana Torres', mascota: 'Rocky' },
  { cliente: 'Roberto Silva', mascota: 'Bella' },
  { cliente: 'Sofia Mendoza', mascota: 'Nala' },
  { cliente: 'Andres Castro', mascota: 'Oreo' },
]

const SERVICIOS_CLINICA: Servicio[] = [
  { desc: 'Consulta general', precio: 35 },
  { desc: 'Consulta emergencia', precio: 80 },
  { desc: 'Vacunacion', precio: 22 },
  { desc: 'Hemograma completo', precio: 28 },
  { desc: 'Ecografia', precio: 55 },
  { desc: 'Limpieza dental', precio: 75 },
  { desc: 'Cirugia menor', precio: 180 },
  { desc: 'Medicamentos farmacia', precio: 25 },
]

const INITIAL_FACTURAS: Factura[] = [
  { id: 'F-2026-001', fecha: '2026-05-24', cliente: 'Juan Perez', mascota: 'Max', servicios: [{ desc: 'Consulta rutinaria', precio: 45 }, { desc: 'Vacuna antirrabica', precio: 15 }], subtotal: 60, iva: 7.2, total: 67.2, estado: 'Pagada', metodoPago: 'Efectivo' },
  { id: 'F-2026-002', fecha: '2026-05-24', cliente: 'Ana Torres', mascota: 'Luna', servicios: [{ desc: 'Consulta emergencia', precio: 80 }, { desc: 'Hemograma', precio: 25 }, { desc: 'Medicamentos', precio: 18 }], subtotal: 123, iva: 14.76, total: 137.76, estado: 'Pendiente', metodoPago: '' },
  { id: 'F-2026-003', fecha: '2026-05-23', cliente: 'Roberto Silva', mascota: 'Bella', servicios: [{ desc: 'Cirugia ortopedica', precio: 280 }, { desc: 'Anestesia', precio: 60 }, { desc: 'Hospitalizacion 1 dia', precio: 40 }], subtotal: 380, iva: 45.6, total: 425.6, estado: 'Pagada', metodoPago: 'Transferencia' },
  { id: 'F-2026-004', fecha: '2026-05-22', cliente: 'Ana Torres', mascota: 'Rocky', servicios: [{ desc: 'Consulta control', precio: 40 }, { desc: 'Coprologico', precio: 20 }], subtotal: 60, iva: 7.2, total: 67.2, estado: 'Pagada', metodoPago: 'Tarjeta' },
  { id: 'F-2026-005', fecha: '2026-05-21', cliente: 'Juan Perez', mascota: 'Max', servicios: [{ desc: 'Cirugia tumor piel', precio: 200 }, { desc: 'Histologia', precio: 45 }], subtotal: 245, iva: 29.4, total: 274.4, estado: 'Pendiente', metodoPago: '' },
]

const estadoConfig: Record<EstadoFactura, { color: string; icon: React.ReactNode }> = {
  Pagada: { color: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400', icon: <CheckCircle className="w-3 h-3" /> },
  Pendiente: { color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400', icon: <Clock className="w-3 h-3" /> },
  Anulada: { color: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400', icon: <XCircle className="w-3 h-3" /> },
}

export function FacturacionPage() {
  const { canCreate } = useRole()
  const [facturas, setFacturas] = useState<Factura[]>(INITIAL_FACTURAS)
  const [search, setSearch] = useState('')
  const [estadoFilter, setEstadoFilter] = useState('')
  const [selected, setSelected] = useState<Factura | null>(null)
  const [pagarId, setPagarId] = useState<string | null>(null)
  const [metodoPago, setMetodoPago] = useState('Efectivo')
  const [crearOpen, setCrearOpen] = useState(false)
  const [clienteMascota, setClienteMascota] = useState(`${CLIENTES_REGISTRADOS[0].cliente}|${CLIENTES_REGISTRADOS[0].mascota}`)
  const [serviciosSeleccionados, setServiciosSeleccionados] = useState<string[]>(['Consulta general'])
  const [pendingCharges, setPendingCharges] = useState<PendingCharge[]>(() => getPendingCharges())

  useEffect(() => {
    const sync = () => setPendingCharges(getPendingCharges())
    window.addEventListener('vetsphere:charges-updated', sync)
    window.addEventListener('storage', sync)
    return () => {
      window.removeEventListener('vetsphere:charges-updated', sync)
      window.removeEventListener('storage', sync)
    }
  }, [])

  const autoFacturas: Factura[] = useMemo(() => {
    const grouped = pendingCharges.reduce<Record<string, PendingCharge[]>>((acc, c) => {
      const key = `${c.cliente}|${c.mascota}`
      acc[key] = [...(acc[key] ?? []), c]
      return acc
    }, {})

    return Object.entries(grouped).map(([key, charges], index) => {
      const [cliente, mascota] = key.split('|')
      const servicios = charges.map(c => ({ desc: `${c.origen}: ${c.desc}`, precio: c.precio }))
      const subtotal = Number(servicios.reduce((acc, s) => acc + s.precio, 0).toFixed(2))
      const iva = Number((subtotal * 0.12).toFixed(2))
      const origenes = new Set(charges.map(c => c.origen))
      const prefix = origenes.size === 1
        ? (charges[0].origen === 'Cirugia' ? 'CIRUGIA' : charges[0].origen === 'Laboratorio' ? 'LAB' : charges[0].origen.toUpperCase())
        : 'CLINICA'
      return {
        id: `${prefix}-${String(index + 1).padStart(3, '0')}`,
        fecha: charges[0]?.fecha ?? new Date().toISOString().slice(0, 10),
        cliente,
        mascota,
        servicios,
        subtotal,
        iva,
        total: Number((subtotal + iva).toFixed(2)),
        estado: 'Pendiente' as EstadoFactura,
        metodoPago: '',
      }
    })
  }, [pendingCharges])

  const facturasVista = [...autoFacturas, ...facturas]

  const filtered = facturasVista.filter(f => {
    const q = search.toLowerCase()
    const matchS = !q || f.cliente.toLowerCase().includes(q) || f.id.toLowerCase().includes(q) || f.mascota.toLowerCase().includes(q)
    const matchE = !estadoFilter || f.estado === estadoFilter
    return matchS && matchE
  })

  const serviciosNuevaFactura = SERVICIOS_CLINICA.filter(s => serviciosSeleccionados.includes(s.desc))
  const subtotalNuevo = serviciosNuevaFactura.reduce((acc, s) => acc + s.precio, 0)
  const ivaNuevo = Number((subtotalNuevo * 0.12).toFixed(2))
  const totalNuevo = Number((subtotalNuevo + ivaNuevo).toFixed(2))

  const totalPagado = facturasVista.filter(f => f.estado === 'Pagada').reduce((a, f) => a + f.total, 0)
  const totalPendiente = facturasVista.filter(f => f.estado === 'Pendiente').reduce((a, f) => a + f.total, 0)
  const deudasPorCliente = useMemo(() => CLIENTES_REGISTRADOS.map(c => ({
    ...c,
    deuda: facturasVista.filter(f => f.cliente === c.cliente && f.estado === 'Pendiente').reduce((acc, f) => acc + f.total, 0),
  })), [facturasVista])

  const handlePagar = () => {
    const auto = autoFacturas.find(f => f.id === pagarId)
    if (auto) {
      clearPendingCharges(auto.cliente, auto.mascota)
      const pagada = { ...auto, id: `F-2026-${String(facturas.length + 1).padStart(3, '0')}`, estado: 'Pagada' as EstadoFactura, metodoPago }
      setFacturas(prev => [pagada, ...prev])
      toast.success('Pago registrado. Los cargos pendientes quedaron en cero.')
      setPagarId(null)
      return
    }
    setFacturas(prev => prev.map(f => f.id === pagarId ? { ...f, estado: 'Pagada', metodoPago } : f))
    toast.success('Pago registrado. El saldo del cliente fue actualizado.')
    setPagarId(null)
  }

  const handleCrearFactura = () => {
    if (serviciosSeleccionados.length === 0) {
      toast.error('Selecciona al menos un servicio')
      return
    }

    const [cliente, mascota] = clienteMascota.split('|')
    const nextNumber = String(facturas.length + 1).padStart(3, '0')
    const factura: Factura = {
      id: `F-2026-${nextNumber}`,
      fecha: new Date().toISOString().slice(0, 10),
      cliente,
      mascota,
      servicios: serviciosNuevaFactura,
      subtotal: subtotalNuevo,
      iva: ivaNuevo,
      total: totalNuevo,
      estado: 'Pendiente',
      metodoPago: '',
    }

    setFacturas(prev => [factura, ...prev])
    setCrearOpen(false)
    setServiciosSeleccionados(['Consulta general'])
    toast.success(`Factura ${factura.id} creada y acumulada a ${cliente}.`)
  }

  const handleDownloadPDF = (factura: Factura) => {
    const professionalHtml = buildInvoiceHtml(factura)
    const professionalWin = window.open('', '_blank')
    if (!professionalWin) {
      toast.error('Permite ventanas emergentes para imprimir')
      return
    }
    professionalWin.document.open()
    professionalWin.document.write(professionalHtml)
    professionalWin.document.close()
    return
    /*

    const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${factura.id}</title>
<style>@page{size:A4;margin:16mm}body{font-family:Arial;color:#0f172a}.head{display:flex;justify-content:space-between;border-bottom:3px solid #0ea5e9;padding-bottom:16px}.brand{font-size:26px;font-weight:900}.brand span{color:#0ea5e9}.box{border:1px solid #e2e8f0;border-radius:10px;padding:14px;margin:18px 0;background:#f8fafc}table{width:100%;border-collapse:collapse}th{background:#0f172a;color:white;text-align:left;padding:10px}td{padding:10px;border-bottom:1px solid #e2e8f0}.tot{width:290px;margin-left:auto;margin-top:16px}.row{display:flex;justify-content:space-between;padding:7px 0}.final{font-size:19px;font-weight:900;border-top:2px solid #0ea5e9}.foot{text-align:center;color:#64748b;margin-top:40px;font-size:11px}</style></head>
<body><div class="head"><div><div class="brand">Vet<span>Sphere</span></div><div>Clinica Veterinaria Premium</div><div>+593 989-188-046</div></div><div style="text-align:right"><h1>FACTURA</h1><strong>${factura.id}</strong><div>${factura.fecha}</div><div>${factura.estado}</div></div></div>
<div class="box"><strong>Cliente:</strong> ${factura.cliente}<br><strong>Paciente:</strong> ${factura.mascota}<br><strong>Metodo:</strong> ${factura.metodoPago || 'Pendiente'}</div>
<table><thead><tr><th>Servicio</th><th style="text-align:right">Precio</th></tr></thead><tbody>${factura.servicios.map(s => `<tr><td>${s.desc}</td><td style="text-align:right">$${s.precio.toFixed(2)}</td></tr>`).join('')}</tbody></table>
<div class="tot"><div class="row"><span>Subtotal</span><strong>$${factura.subtotal.toFixed(2)}</strong></div><div class="row"><span>IVA 12%</span><strong>$${factura.iva.toFixed(2)}</strong></div><div class="row final"><span>Total</span><span>$${factura.total.toFixed(2)}</span></div></div>
<div class="foot">VetSphere · Comprobante generado automaticamente</div><script>window.onload=()=>setTimeout(()=>window.print(),250)</script></body></html>`
    const win = window.open('', '_blank')
    if (!win) return toast.error('Permite ventanas emergentes para imprimir')
    win.document.open()
    win.document.write(html)
    win.document.close()
    */
  }

  const toggleServicio = (desc: string) => {
    setServiciosSeleccionados(prev => prev.includes(desc) ? prev.filter(s => s !== desc) : [...prev, desc])
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="page-title">Facturacion</h1>
          <p className="page-subtitle">Cobros, gastos por cliente y comprobantes profesionales</p>
        </div>
        {canCreate && <Button icon={<Plus className="w-4 h-4" />} onClick={() => setCrearOpen(true)}>Nueva factura</Button>}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Kpi label="Total facturado" value={formatCurrency(facturasVista.reduce((a, f) => a + f.total, 0))} />
        <Kpi label="Cobrado" value={formatCurrency(totalPagado)} tone="green" />
        <Kpi label="Por cobrar" value={formatCurrency(totalPendiente)} tone="amber" />
        <Kpi label="Facturas" value={String(facturasVista.length)} />
      </div>

      <Card className="p-4">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">Gastos pendientes por cliente</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Al pagar una factura, el saldo queda actualizado para empezar nuevas consultas desde cero.</p>
          </div>
          <Receipt className="h-5 w-5 text-primary-500" />
        </div>
        <div className="grid gap-2 md:grid-cols-3">
          {deudasPorCliente.filter(c => c.deuda > 0).map(c => (
            <div key={`${c.cliente}-${c.mascota}`} className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-900/40">
              <p className="text-sm font-bold text-slate-900 dark:text-white">{c.cliente}</p>
              <p className="text-xs text-slate-500">{c.mascota}</p>
              <p className="mt-2 text-lg font-black text-amber-500">{formatCurrency(c.deuda)}</p>
            </div>
          ))}
          {deudasPorCliente.every(c => c.deuda === 0) && <p className="text-sm text-slate-500">No hay saldos pendientes.</p>}
        </div>
      </Card>

      <div className="card flex flex-wrap gap-3 p-4">
        <SearchBar value={search} onChange={setSearch} placeholder="Buscar por factura, cliente o mascota..." className="min-w-48 flex-1" />
        <select value={estadoFilter} onChange={e => setEstadoFilter(e.target.value)} className="input-field w-44">
          <option value="">Todos los estados</option>
          <option value="Pagada">Pagada</option>
          <option value="Pendiente">Pendiente</option>
          <option value="Anulada">Anulada</option>
        </select>
      </div>

      <div className="card overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="bg-slate-50 dark:bg-slate-700/50">{['Factura','Fecha','Cliente','Mascota','Subtotal','IVA','Total','Estado','Metodo','Acciones'].map(h => <th key={h} className="whitespace-nowrap px-3 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
              {filtered.map(f => {
                const cfg = estadoConfig[f.estado]
                return (
                  <tr key={f.id} className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-700/30">
                    <td className="px-3 py-3 font-mono text-xs font-bold text-primary-500">{f.id}</td>
                    <td className="px-3 py-3 text-slate-500">{f.fecha}</td>
                    <td className="px-3 py-3 font-semibold text-slate-900 dark:text-white">{f.cliente}</td>
                    <td className="px-3 py-3 text-slate-500">{f.mascota}</td>
                    <td className="px-3 py-3 text-slate-500">{formatCurrency(f.subtotal)}</td>
                    <td className="px-3 py-3 text-slate-500">{formatCurrency(f.iva)}</td>
                    <td className="px-3 py-3 font-black text-slate-900 dark:text-white">{formatCurrency(f.total)}</td>
                    <td className="px-3 py-3"><span className={`badge flex w-fit items-center gap-1 ${cfg.color}`}>{cfg.icon}{f.estado}</span></td>
                    <td className="px-3 py-3 text-slate-500">{f.metodoPago || '-'}</td>
                    <td className="px-3 py-3"><div className="flex gap-1">
                      <button onClick={() => setSelected(f)} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-primary-600 dark:hover:bg-slate-700"><Eye className="h-3.5 w-3.5" /></button>
                      {f.estado === 'Pendiente' && <button onClick={() => setPagarId(f.id)} className="rounded-lg p-1.5 text-slate-500 hover:bg-green-50 hover:text-green-600 dark:hover:bg-green-900/20"><DollarSign className="h-3.5 w-3.5" /></button>}
                      <button onClick={() => handleDownloadPDF(f)} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-primary-600 dark:hover:bg-slate-700"><Download className="h-3.5 w-3.5" /></button>
                    </div></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {filtered.length === 0 && <EmptyState title="No se encontraron facturas" icon={<Receipt className="w-6 h-6" />} />}
        </div>
      </div>

      <Modal isOpen={!!selected} onClose={() => setSelected(null)} title={`Factura ${selected?.id}`} size="md">
        {selected && <InvoiceDetail factura={selected} onClose={() => setSelected(null)} onDownload={() => handleDownloadPDF(selected)} />}
      </Modal>

      <Modal isOpen={!!pagarId} onClose={() => setPagarId(null)} title="Registrar pago" size="sm">
        <div className="space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-400">Selecciona el metodo de pago para la factura <strong>{pagarId}</strong>.</p>
          <Select label="Metodo de pago" value={metodoPago} onChange={e => setMetodoPago(e.target.value)}>
            <option value="Efectivo">Efectivo</option>
            <option value="Tarjeta">Tarjeta</option>
            <option value="Transferencia">Transferencia</option>
            <option value="Cheque">Cheque</option>
          </Select>
          <div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setPagarId(null)}>Cancelar</Button><Button icon={<CheckCircle className="w-4 h-4" />} onClick={handlePagar}>Confirmar pago</Button></div>
        </div>
      </Modal>

      <Modal isOpen={crearOpen} onClose={() => setCrearOpen(false)} title="Crear nueva factura" size="lg">
        <div className="space-y-4">
          <Select label="Cliente registrado" value={clienteMascota} onChange={e => setClienteMascota(e.target.value)}>
            {CLIENTES_REGISTRADOS.map(c => <option key={`${c.cliente}-${c.mascota}`} value={`${c.cliente}|${c.mascota}`}>{c.cliente} - {c.mascota}</option>)}
          </Select>
          <div className="grid gap-2 md:grid-cols-2">
            {SERVICIOS_CLINICA.map(s => (
              <label key={s.desc} className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 p-3 text-sm dark:border-slate-700">
                <span className="flex items-center gap-2"><input type="checkbox" checked={serviciosSeleccionados.includes(s.desc)} onChange={() => toggleServicio(s.desc)} />{s.desc}</span>
                <strong>{formatCurrency(s.precio)}</strong>
              </label>
            ))}
          </div>
          <div className="rounded-xl border border-primary-200 bg-primary-50 p-4 dark:border-primary-900 dark:bg-primary-900/20">
            <div className="flex justify-between text-sm"><span>Subtotal</span><strong>{formatCurrency(subtotalNuevo)}</strong></div>
            <div className="flex justify-between text-sm"><span>IVA 12%</span><strong>{formatCurrency(ivaNuevo)}</strong></div>
            <div className="mt-2 flex justify-between border-t border-primary-200 pt-2 text-lg font-black dark:border-primary-800"><span>Total</span><span>{formatCurrency(totalNuevo)}</span></div>
          </div>
          <div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setCrearOpen(false)}>Cancelar</Button><Button icon={<Receipt className="w-4 h-4" />} onClick={handleCrearFactura}>Crear factura</Button></div>
        </div>
      </Modal>
    </div>
  )
}

function Kpi({ label, value, tone = 'default' }: { label: string; value: string; tone?: 'default' | 'green' | 'amber' }) {
  const color = tone === 'green' ? 'text-green-500' : tone === 'amber' ? 'text-amber-500' : 'text-slate-900 dark:text-white'
  return <Card className="p-4"><p className="text-xs text-slate-500 dark:text-slate-400">{label}</p><p className={`mt-1 text-xl font-black ${color}`}>{value}</p></Card>
}

function InvoiceDetail({ factura, onClose, onDownload }: { factura: Factura; onClose: () => void; onDownload: () => void }) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 text-sm">
        <Info label="Cliente" value={factura.cliente} />
        <Info label="Mascota" value={factura.mascota} />
        <Info label="Fecha" value={factura.fecha} />
        <Info label="Estado" value={factura.estado} />
      </div>
      <div className="overflow-hidden rounded-xl border border-slate-100 dark:border-slate-700">
        <table className="w-full text-sm"><tbody>{factura.servicios.map((s, i) => <tr key={i} className="border-b border-slate-100 dark:border-slate-700"><td className="px-3 py-2">{s.desc}</td><td className="px-3 py-2 text-right">{formatCurrency(s.precio)}</td></tr>)}</tbody></table>
      </div>
      <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-900/40"><div className="flex justify-between text-sm"><span>Subtotal</span><strong>{formatCurrency(factura.subtotal)}</strong></div><div className="flex justify-between text-sm"><span>IVA</span><strong>{formatCurrency(factura.iva)}</strong></div><div className="mt-2 flex justify-between border-t pt-2 text-lg font-black"><span>Total</span><span>{formatCurrency(factura.total)}</span></div></div>
      <div className="flex justify-end gap-2"><Button variant="secondary" icon={<Download className="w-4 h-4" />} onClick={onDownload}>Imprimir</Button><Button variant="secondary" onClick={onClose}>Cerrar</Button></div>
    </div>
  )
}

function Info({ label, value }: { label: string; value: string }) {
  return <div><p className="text-xs text-slate-500">{label}</p><p className="font-semibold text-slate-900 dark:text-white">{value}</p></div>
}

function buildInvoiceHtml(factura: Factura) {
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<title>${factura.id}</title>
<style>
@page{size:A4;margin:14mm}
*{box-sizing:border-box}
body{font-family:Arial,Helvetica,sans-serif;margin:0;color:#0f172a;background:white;font-size:12px}
.sheet{min-height:100vh;position:relative}
.head{display:flex;justify-content:space-between;gap:24px;border-bottom:4px solid #0ea5e9;padding-bottom:16px}
.brand{display:flex;align-items:center;gap:12px}.logo{width:48px;height:48px;border-radius:14px;background:#0ea5e9;color:white;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:21px}
h1,h2,p{margin:0}.brand h1{font-size:28px;line-height:1}.brand h1 span{color:#0ea5e9}.muted{color:#64748b}
.doc{text-align:right}.doc h2{font-size:30px;letter-spacing:.04em}.doc strong{font-size:16px}
.badge{display:inline-block;margin-top:7px;border-radius:999px;padding:6px 10px;font-weight:800;font-size:11px;background:${factura.estado === 'Pagada' ? '#dcfce7' : '#fef3c7'};color:${factura.estado === 'Pagada' ? '#15803d' : '#b45309'}}
.info{display:grid;grid-template-columns:1.2fr 1fr 1fr;gap:10px;margin-top:18px}.box{border:1px solid #dbe5f0;border-radius:12px;background:#fbfdff;padding:12px}
.label{font-size:9px;font-weight:900;text-transform:uppercase;letter-spacing:.07em;color:#64748b;margin-bottom:5px}.value{font-size:14px;font-weight:800;color:#0f172a}
table{width:100%;border-collapse:collapse;margin-top:18px;border:1px solid #dbe5f0;border-radius:12px;overflow:hidden}
th{background:#0f172a;color:white;text-align:left;padding:11px;font-size:10px;text-transform:uppercase;letter-spacing:.07em}
td{padding:12px 11px;border-top:1px solid #e2e8f0}.num{text-align:right;font-weight:800}.center{text-align:center}
.summary{display:grid;grid-template-columns:1fr 300px;gap:20px;margin-top:16px}.note{border:1px solid #dbe5f0;border-radius:12px;background:#f8fafc;padding:12px;line-height:1.5;color:#475569}
.tot{border:1px solid #bae6fd;background:#f0f9ff;border-radius:14px;padding:13px}.row{display:flex;justify-content:space-between;padding:6px 0}.final{border-top:2px solid #0ea5e9;margin-top:6px;padding-top:10px;font-size:20px;font-weight:900}
.signatures{display:grid;grid-template-columns:1fr 1fr;gap:32px;margin-top:42px}.sig{border-top:1px solid #94a3b8;text-align:center;padding-top:8px;font-size:11px;color:#475569}
.foot{position:absolute;left:0;right:0;bottom:0;border-top:1px solid #e2e8f0;padding-top:10px;display:flex;justify-content:space-between;color:#64748b;font-size:10px}
</style>
</head>
<body>
<div class="sheet">
  <header class="head">
    <div class="brand"><div class="logo">VS</div><div><h1>Vet<span>Sphere</span></h1><p class="muted">Clinica Veterinaria Premium</p><p class="muted">Quito, Ecuador - +593 989-188-046</p><p class="muted">RUC: 1799999999001</p></div></div>
    <div class="doc"><h2>FACTURA</h2><strong>${factura.id}</strong><p class="muted">${factura.fecha}</p><span class="badge">${factura.estado}</span></div>
  </header>
  <section class="info">
    <div class="box"><div class="label">Cliente</div><div class="value">${factura.cliente}</div></div>
    <div class="box"><div class="label">Paciente</div><div class="value">${factura.mascota}</div></div>
    <div class="box"><div class="label">Metodo de pago</div><div class="value">${factura.metodoPago || 'Pendiente'}</div></div>
  </section>
  <table><thead><tr><th>Descripcion</th><th class="center">Cantidad</th><th class="num">Precio unitario</th><th class="num">Importe</th></tr></thead><tbody>
    ${factura.servicios.map(s => `<tr><td>${s.desc}</td><td class="center">1</td><td class="num">${formatCurrency(s.precio)}</td><td class="num">${formatCurrency(s.precio)}</td></tr>`).join('')}
  </tbody></table>
  <section class="summary">
    <div class="note"><strong>Observacion:</strong> comprobante generado por servicios veterinarios prestados a ${factura.mascota}. Los saldos pendientes se reinician al registrar el pago correspondiente.</div>
    <div class="tot"><div class="row"><span>Subtotal</span><strong>${formatCurrency(factura.subtotal)}</strong></div><div class="row"><span>IVA 12%</span><strong>${formatCurrency(factura.iva)}</strong></div><div class="row final"><span>Total</span><span>${formatCurrency(factura.total)}</span></div></div>
  </section>
  <div class="signatures"><div class="sig">Recibi conforme</div><div class="sig">Autorizado por VetSphere</div></div>
  <footer class="foot"><span>VetSphere - Comprobante generado automaticamente</span><span>Documento valido para control interno</span></footer>
</div>
<script>window.onload=()=>setTimeout(()=>window.print(),250)</script>
</body>
</html>`
}
