import { useMemo, useState } from 'react'
import { AlertTriangle, Boxes, Package, Pill, Plus, TrendingDown } from 'lucide-react'
import { Card, Modal, Button, Input, Select, SearchBar, EmptyState, Badge } from '@/components/ui'
import { useRole } from '@/routes/ProtectedRoute'
import { formatCurrency } from '@/utils'
import toast from 'react-hot-toast'

type Producto = {
  id: number
  nombre: string
  categoria: string
  stock: number
  minStock: number
  precio: number
  unidad: string
  proveedor: string
  vencimiento: string
}

const CATEGORIAS = [
  'Antibiotico',
  'Antiinflamatorio',
  'Vacuna',
  'Antiparasitario',
  'Gastrointestinal',
  'Cardiologia',
  'Dermatologia',
  'Anestesia',
  'Oftalmologia',
  'Suplemento',
  'Insumo clinico',
]

const PRODUCTOS_BASE: Producto[] = [
  ['Amoxicilina 250mg', 'Antibiotico', 45, 10, 8.5, 'Tab', 'MedVet', '2027-03-15'],
  ['Cefalexina 500mg', 'Antibiotico', 26, 8, 14.2, 'Tab', 'Zoetis', '2027-01-20'],
  ['Doxiciclina 100mg', 'Antibiotico', 18, 8, 11.5, 'Tab', 'VetPharma', '2027-02-18'],
  ['Enrofloxacina 50mg', 'Antibiotico', 34, 10, 16.8, 'Tab', 'Bayer', '2027-04-11'],
  ['Metronidazol 250mg', 'Antibiotico', 3, 10, 5.5, 'Tab', 'Zoetis', '2027-01-10'],
  ['Meloxicam 0.5mg', 'Antiinflamatorio', 32, 15, 6.25, 'Tab', 'Zoetis', '2027-06-20'],
  ['Carprofeno 25mg', 'Antiinflamatorio', 22, 8, 12.9, 'Tab', 'VetLine', '2027-05-08'],
  ['Prednisolona 5mg', 'Antiinflamatorio', 40, 12, 4.75, 'Tab', 'Pfizer', '2027-07-02'],
  ['Dexametasona 2mg/ml', 'Antiinflamatorio', 16, 5, 9.4, 'mL', 'MedVet', '2026-12-22'],
  ['Vacuna Antirrabica', 'Vacuna', 20, 5, 15, 'Dosis', 'Boehringer', '2026-08-30'],
  ['Polivalente Canina', 'Vacuna', 12, 5, 22, 'Dosis', 'Boehringer', '2026-09-15'],
  ['Triple Felina', 'Vacuna', 19, 6, 21.5, 'Dosis', 'Zoetis', '2026-11-12'],
  ['Leucemia Felina', 'Vacuna', 9, 5, 24.8, 'Dosis', 'Merial', '2026-10-18'],
  ['Bordetella', 'Vacuna', 11, 5, 19.7, 'Dosis', 'Merial', '2026-09-29'],
  ['Ivermectina 1%', 'Antiparasitario', 15, 8, 18, 'mL', 'MedVet', '2027-05-15'],
  ['Fenbendazol 500mg', 'Antiparasitario', 24, 10, 7.9, 'Tab', 'VetPharma', '2027-02-12'],
  ['Praziquantel 50mg', 'Antiparasitario', 28, 10, 10.2, 'Tab', 'Bayer', '2027-06-01'],
  ['Selamectina pipeta', 'Antiparasitario', 13, 6, 13.9, 'Unidad', 'Zoetis', '2027-03-22'],
  ['Fipronil spray', 'Antiparasitario', 8, 5, 17.6, 'Frasco', 'Bayer', '2026-12-28'],
  ['Omeprazol 5mg', 'Gastrointestinal', 8, 10, 12, 'Tab', 'MedVet', '2026-12-01'],
  ['Sucralfato suspension', 'Gastrointestinal', 14, 5, 18.5, 'Frasco', 'VetLine', '2027-04-05'],
  ['Probiotico Vet', 'Gastrointestinal', 30, 10, 9.3, 'Sobre', 'NutriVet', '2027-08-01'],
  ['Maropitant 16mg', 'Gastrointestinal', 10, 6, 25.5, 'Tab', 'Zoetis', '2027-03-03'],
  ['Loperamida gotas', 'Gastrointestinal', 17, 6, 6.7, 'Frasco', 'MedVet', '2027-01-14'],
  ['Furosemida 40mg', 'Cardiologia', 22, 5, 4.2, 'Tab', 'Pfizer', '2027-04-22'],
  ['Enalapril 5mg', 'Cardiologia', 21, 8, 6.1, 'Tab', 'Pfizer', '2027-02-22'],
  ['Pimobendan 2.5mg', 'Cardiologia', 12, 5, 32.4, 'Tab', 'Boehringer', '2027-03-19'],
  ['Atenolol 25mg', 'Cardiologia', 18, 6, 5.8, 'Tab', 'Genfar', '2027-05-03'],
  ['Clorhexidina shampoo', 'Dermatologia', 19, 5, 14.6, 'Frasco', 'DermVet', '2027-07-24'],
  ['Ketoconazol crema', 'Dermatologia', 15, 5, 8.8, 'Tubo', 'MedVet', '2027-01-30'],
  ['Apoquel 5.4mg', 'Dermatologia', 7, 5, 39.9, 'Tab', 'Zoetis', '2027-02-26'],
  ['Ciclosporina 25mg', 'Dermatologia', 6, 5, 42.5, 'Cap', 'VetLine', '2027-03-08'],
  ['Propofol 10mg/ml', 'Anestesia', 10, 4, 28, 'Vial', 'Fresenius', '2026-12-09'],
  ['Ketamina 100mg/ml', 'Anestesia', 9, 4, 24, 'Vial', 'Richmond', '2027-01-18'],
  ['Midazolam 5mg/ml', 'Anestesia', 7, 4, 18, 'Vial', 'Pfizer', '2026-11-25'],
  ['Isoflurano 250ml', 'Anestesia', 5, 2, 86, 'Frasco', 'Abbott', '2027-06-17'],
  ['Lagrimas artificiales', 'Oftalmologia', 16, 6, 7.5, 'Frasco', 'OcuVet', '2027-05-11'],
  ['Tobramicina gotas', 'Oftalmologia', 11, 5, 12.4, 'Frasco', 'Alcon', '2027-02-07'],
  ['Atropina oftalmica', 'Oftalmologia', 4, 5, 10.6, 'Frasco', 'OcuVet', '2026-12-15'],
  ['Omega 3 Vet', 'Suplemento', 25, 8, 15.2, 'Frasco', 'NutriVet', '2027-09-14'],
  ['Calcio cachorros', 'Suplemento', 18, 6, 11.8, 'Frasco', 'NutriVet', '2027-04-23'],
  ['Multivitaminico felino', 'Suplemento', 20, 6, 13.4, 'Frasco', 'VetPlus', '2027-07-04'],
  ['Hierro oral', 'Suplemento', 13, 5, 9.9, 'Frasco', 'VetPlus', '2027-01-06'],
  ['Jeringas 3ml', 'Insumo clinico', 140, 40, 0.18, 'Unidad', 'MedSupply', '2028-01-01'],
  ['Jeringas 5ml', 'Insumo clinico', 120, 40, 0.22, 'Unidad', 'MedSupply', '2028-01-01'],
  ['Guantes nitrilo M', 'Insumo clinico', 70, 30, 0.12, 'Unidad', 'MedSupply', '2028-01-01'],
  ['Gasas esteriles', 'Insumo clinico', 85, 25, 0.35, 'Unidad', 'MedSupply', '2028-01-01'],
  ['Venda elastica', 'Insumo clinico', 28, 10, 1.75, 'Unidad', 'MedSupply', '2028-01-01'],
  ['Suero fisiologico 500ml', 'Insumo clinico', 18, 8, 3.2, 'Bolsa', 'Baxter', '2027-10-10'],
  ['Ringer lactato 500ml', 'Insumo clinico', 16, 8, 3.5, 'Bolsa', 'Baxter', '2027-10-10'],
  ['Alcohol antiseptico', 'Insumo clinico', 26, 8, 4.2, 'Frasco', 'MedSupply', '2028-01-01'],
  ['Yodo povidona', 'Insumo clinico', 12, 5, 5.4, 'Frasco', 'MedSupply', '2027-08-18'],
] .map((p, index) => ({
  id: index + 1,
  nombre: p[0] as string,
  categoria: p[1] as string,
  stock: p[2] as number,
  minStock: p[3] as number,
  precio: p[4] as number,
  unidad: p[5] as string,
  proveedor: p[6] as string,
  vencimiento: p[7] as string,
}))

export function FarmaciaPage() {
  const { canCreate } = useRole()
  const [productos, setProductos] = useState<Producto[]>(PRODUCTOS_BASE)
  const [search, setSearch] = useState('')
  const [catFilter, setCatFilter] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState({ nombre: '', categoria: '', stock: '', minStock: '', precio: '', unidad: 'Tab', proveedor: '', vencimiento: '' })

  const filtered = productos.filter(p => {
    const q = search.toLowerCase()
    const matchSearch = !q || p.nombre.toLowerCase().includes(q) || p.proveedor.toLowerCase().includes(q) || p.categoria.toLowerCase().includes(q)
    const matchCat = !catFilter || p.categoria === catFilter
    return matchSearch && matchCat
  })

  const agotandose = productos.filter(p => p.stock <= p.minStock)
  const agotados = productos.filter(p => p.stock === 0)
  const totalValor = productos.reduce((a, p) => a + p.stock * p.precio, 0)
  const porCategoria = useMemo(() => CATEGORIAS.map(c => ({ categoria: c, total: productos.filter(p => p.categoria === c).length })), [productos])

  const handleSave = () => {
    if (!form.nombre || !form.categoria) {
      toast.error('Complete los campos requeridos')
      return
    }

    setProductos(prev => [...prev, {
      id: prev.length + 1,
      nombre: form.nombre,
      categoria: form.categoria,
      stock: Number(form.stock) || 0,
      minStock: Number(form.minStock) || 5,
      precio: Number(form.precio) || 0,
      unidad: form.unidad,
      proveedor: form.proveedor || 'Proveedor local',
      vencimiento: form.vencimiento || '2027-12-31',
    }])
    toast.success('Producto agregado al inventario')
    setModalOpen(false)
    setForm({ nombre: '', categoria: '', stock: '', minStock: '', precio: '', unidad: 'Tab', proveedor: '', vencimiento: '' })
  }

  const stockColor = (stock: number, min: number) => {
    if (stock === 0) return 'text-red-500 font-black'
    if (stock <= min) return 'text-amber-500 font-bold'
    return 'text-green-500 font-bold'
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="page-title">Farmacia</h1>
          <p className="page-subtitle">Inventario profesional por categorias, stock y vencimientos</p>
        </div>
        {canCreate && <Button icon={<Plus className="w-4 h-4" />} onClick={() => setModalOpen(true)}>Agregar producto</Button>}
      </div>

      {agotandose.length > 0 && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4">
          <div className="mb-2 flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-500" />
            <p className="text-sm font-bold text-amber-500">{agotandose.length} producto(s) con stock bajo o agotado</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {agotandose.slice(0, 14).map(p => <span key={p.id} className="rounded-lg bg-amber-500/15 px-2 py-1 text-xs font-semibold text-amber-400">{p.nombre} ({p.stock} {p.unidad})</span>)}
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Kpi label="Productos" value={productos.length} icon={<Boxes className="h-5 w-5" />} />
        <Kpi label="Categorias" value={CATEGORIAS.length} icon={<Package className="h-5 w-5" />} />
        <Kpi label="Stock OK" value={productos.filter(p => p.stock > p.minStock).length} tone="green" icon={<Pill className="h-5 w-5" />} />
        <Kpi label="Stock bajo" value={agotandose.length} tone="amber" icon={<TrendingDown className="h-5 w-5" />} />
        <Kpi label="Valor inventario" value={formatCurrency(totalValor)} tone="purple" icon={<Boxes className="h-5 w-5" />} />
      </div>

      <Card className="p-4">
        <p className="mb-3 text-sm font-bold text-slate-900 dark:text-white">Resumen por categoria</p>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {porCategoria.filter(c => c.total > 0).map(c => (
            <div key={c.categoria} className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900/40">
              <span className="font-semibold text-slate-700 dark:text-slate-200">{c.categoria}</span>
              <span className="font-black text-primary-500">{c.total}</span>
            </div>
          ))}
        </div>
      </Card>

      <div className="card flex flex-wrap gap-3 p-4">
        <SearchBar value={search} onChange={setSearch} placeholder="Buscar medicamento, categoria o proveedor..." className="min-w-48 flex-1" />
        <select value={catFilter} onChange={e => setCatFilter(e.target.value)} className="input-field w-52">
          <option value="">Todas las categorias</option>
          {CATEGORIAS.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      <div className="card overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-700/50">
                {['Producto', 'Categoria', 'Stock', 'Min.', 'Precio', 'Unidad', 'Proveedor', 'Vencimiento'].map(h => (
                  <th key={h} className="whitespace-nowrap px-3 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
              {filtered.map(p => (
                <tr key={p.id} className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-700/30">
                  <td className="px-3 py-3"><div className="flex items-center gap-2"><Pill className="h-3.5 w-3.5 shrink-0 text-slate-400" /><span className="whitespace-nowrap font-semibold text-slate-900 dark:text-white">{p.nombre}</span></div></td>
                  <td className="px-3 py-3"><Badge variant="info">{p.categoria}</Badge></td>
                  <td className="px-3 py-3"><span className={stockColor(p.stock, p.minStock)}>{p.stock === 0 ? 'Agotado' : p.stock}</span></td>
                  <td className="px-3 py-3 text-slate-500">{p.minStock}</td>
                  <td className="px-3 py-3 text-slate-600 dark:text-slate-400">{formatCurrency(p.precio)}</td>
                  <td className="px-3 py-3 text-slate-500">{p.unidad}</td>
                  <td className="px-3 py-3 text-slate-500">{p.proveedor}</td>
                  <td className="whitespace-nowrap px-3 py-3 text-slate-500">{p.vencimiento}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && <EmptyState title="No se encontraron productos" icon={<Package className="w-6 h-6" />} />}
        </div>
      </div>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Agregar producto" size="lg">
        <div className="space-y-4">
          <div className="grid gap-3 md:grid-cols-2">
            <Input label="Nombre *" value={form.nombre} onChange={e => setForm(f => ({ ...f, nombre: e.target.value }))} placeholder="Amoxicilina 250mg" />
            <Select label="Categoria *" value={form.categoria} onChange={e => setForm(f => ({ ...f, categoria: e.target.value }))}>
              <option value="">Seleccionar...</option>
              {CATEGORIAS.map(c => <option key={c} value={c}>{c}</option>)}
            </Select>
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            <Input label="Stock inicial" type="number" value={form.stock} onChange={e => setForm(f => ({ ...f, stock: e.target.value }))} />
            <Input label="Stock minimo" type="number" value={form.minStock} onChange={e => setForm(f => ({ ...f, minStock: e.target.value }))} />
            <Input label="Precio" type="number" step="0.01" value={form.precio} onChange={e => setForm(f => ({ ...f, precio: e.target.value }))} />
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            <Input label="Unidad" value={form.unidad} onChange={e => setForm(f => ({ ...f, unidad: e.target.value }))} />
            <Input label="Proveedor" value={form.proveedor} onChange={e => setForm(f => ({ ...f, proveedor: e.target.value }))} />
            <Input label="Vencimiento" type="date" value={form.vencimiento} onChange={e => setForm(f => ({ ...f, vencimiento: e.target.value }))} />
          </div>
          <div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setModalOpen(false)}>Cancelar</Button><Button onClick={handleSave}>Guardar</Button></div>
        </div>
      </Modal>
    </div>
  )
}

function Kpi({ label, value, icon, tone = 'default' }: { label: string; value: string | number; icon: React.ReactNode; tone?: 'default' | 'green' | 'amber' | 'purple' }) {
  const color = tone === 'green' ? 'text-green-500' : tone === 'amber' ? 'text-amber-500' : tone === 'purple' ? 'text-purple-400' : 'text-slate-900 dark:text-white'
  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-3">
        <div><p className="text-xs text-slate-500 dark:text-slate-400">{label}</p><p className={`mt-1 text-xl font-black ${color}`}>{value}</p></div>
        <div className="rounded-lg bg-primary-500/10 p-2 text-primary-500">{icon}</div>
      </div>
    </Card>
  )
}
