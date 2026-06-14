import { useState, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Syringe, FileText, Weight, Plus, Calendar, Upload, Camera } from 'lucide-react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { format, parseISO } from 'date-fns'
import { es } from 'date-fns/locale'
import toast from 'react-hot-toast'
import { mascotaService, historialService, vacunaService, usuarioService } from '@/services'
import { Button, Badge, Skeleton, Modal, Input, Select, Textarea, EmptyState } from '@/components/ui'
import { formatDate, formatDateTime, getEspecieEmoji, getApiError } from '@/utils'
import { useRole } from '@/routes/ProtectedRoute'

// Precios sugeridos por tipo de consulta
const PRECIOS_CONSULTA: Record<string, number> = {
  Rutina: 45, Emergencia: 120, Control: 40, Cirugía: 280, Vacunación: 35
}

export function MascotaDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const mascotaId = Number(id)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [tab, setTab] = useState<'historial' | 'vacunas' | 'peso'>('historial')
  const [historialModal, setHistorialModal] = useState(false)
  const [vacunaModal, setVacunaModal] = useState(false)
  const [uploadingPhoto, setUploadingPhoto] = useState(false)

  const { canAddHistorial, canAddVacuna } = useRole()

  // Form historial
  const [hForm, setHForm] = useState({
    diagnostico: '', tratamiento: '', medicamentos: '',
    observaciones: '', tipoConsulta: 'Rutina',
    pesoEnConsultaKg: '', temperatura: '', costo: '',
    veterinarioId: '',
  })

  // Form vacuna
  const [vForm, setVForm] = useState({
    nombre: '', fechaAplicacion: '', proximaAplicacion: '',
    laboratorio: '', numeroLote: '', veterinarioId: '',
  })

  // ── Queries ──────────────────────────────────────────────────────────────────
  const { data: mascota, isLoading } = useQuery({
    queryKey: ['mascota', mascotaId],
    queryFn: () => mascotaService.getById(mascotaId),
    enabled: !!mascotaId,
  })

  const { data: historial } = useQuery({
    queryKey: ['historial', mascotaId],
    queryFn: () => historialService.getByMascota(mascotaId),
    enabled: !!mascotaId,
  })

  const { data: vacunas } = useQuery({
    queryKey: ['vacunas', mascotaId],
    queryFn: () => vacunaService.getByMascota(mascotaId),
    enabled: !!mascotaId,
  })

  const { data: veterinarios } = useQuery({
    queryKey: ['veterinarios'],
    queryFn: usuarioService.getVeterinarios,
  })

  // ── Mutations ────────────────────────────────────────────────────────────────
  const addHistorialMutation = useMutation({
    mutationFn: (data: Record<string, unknown>) => historialService.create(data as never),
    onSuccess: () => {
      toast.success('✅ Consulta registrada correctamente')
      qc.invalidateQueries({ queryKey: ['historial', mascotaId] })
      qc.invalidateQueries({ queryKey: ['mascota', mascotaId] })
      setHistorialModal(false)
      setHForm({ diagnostico:'', tratamiento:'', medicamentos:'', observaciones:'', tipoConsulta:'Rutina', pesoEnConsultaKg:'', temperatura:'', costo:'', veterinarioId:'' })
    },
    onError: (e) => {
      const msg = getApiError(e)
      toast.error(`Error: ${msg}`)
    },
  })

  const addVacunaMutation = useMutation({
    mutationFn: (data: Record<string, unknown>) => vacunaService.create(data as never),
    onSuccess: () => {
      toast.success('✅ Vacuna registrada')
      qc.invalidateQueries({ queryKey: ['vacunas', mascotaId] })
      setVacunaModal(false)
      setVForm({ nombre:'', fechaAplicacion:'', proximaAplicacion:'', laboratorio:'', numeroLote:'', veterinarioId:'' })
    },
    onError: (e) => toast.error(getApiError(e)),
  })

  // ── Handlers ─────────────────────────────────────────────────────────────────
  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadingPhoto(true)
    try {
      await mascotaService.uploadFoto(mascotaId, file)
      toast.success('Foto actualizada')
      qc.invalidateQueries({ queryKey: ['mascota', mascotaId] })
    } catch {
      toast.error('Error al subir la foto')
    } finally {
      setUploadingPhoto(false)
    }
  }

  const handleTipoConsultaChange = (tipo: string) => {
    setHForm(f => ({
      ...f,
      tipoConsulta: tipo,
      costo: String(PRECIOS_CONSULTA[tipo] ?? f.costo),
    }))
  }

  const submitHistorial = () => {
    if (!hForm.diagnostico.trim()) {
      toast.error('El diagnóstico es requerido')
      return
    }
    if (!hForm.veterinarioId) {
      toast.error('Selecciona un veterinario')
      return
    }
    const payload: Record<string, unknown> = {
      mascotaId,
      veterinarioId: Number(hForm.veterinarioId),
      fechaConsulta: new Date().toISOString(),
      diagnostico: hForm.diagnostico.trim(),
      tipoConsulta: hForm.tipoConsulta || 'Rutina',
    }
    if (hForm.tratamiento.trim())   payload.tratamiento = hForm.tratamiento.trim()
    if (hForm.medicamentos.trim())  payload.medicamentos = hForm.medicamentos.trim()
    if (hForm.observaciones.trim()) payload.observaciones = hForm.observaciones.trim()
    if (hForm.pesoEnConsultaKg)     payload.pesoEnConsultaKg = Number(hForm.pesoEnConsultaKg)
    if (hForm.temperatura)          payload.temperatura = Number(hForm.temperatura)
    if (hForm.costo)                payload.costo = Number(hForm.costo)
    addHistorialMutation.mutate(payload)
  }

  const submitVacuna = () => {
    if (!vForm.nombre || !vForm.fechaAplicacion || !vForm.veterinarioId) {
      toast.error('Complete los campos requeridos')
      return
    }
    addVacunaMutation.mutate({
      ...vForm,
      mascotaId,
      veterinarioId: Number(vForm.veterinarioId),
    })
  }

  // ── Render ───────────────────────────────────────────────────────────────────
  if (isLoading) return (
    <div className="space-y-4">
      <Skeleton className="h-8 w-48"/>
      <Skeleton className="h-48 w-full"/>
    </div>
  )
  if (!mascota) return <p>Mascota no encontrada.</p>

  const pesoData = historial
    ? historial.filter(h => h.pesoEnConsultaKg).map(h => ({
        fecha: format(parseISO(h.fechaConsulta), 'dd/MM', { locale: es }),
        peso: h.pesoEnConsultaKg,
      }))
    : []

  const TABS = [
    { key: 'historial', label: 'Historial Médico', icon: FileText, count: historial?.length },
    { key: 'vacunas',   label: 'Vacunas',          icon: Syringe,  count: vacunas?.length },
    { key: 'peso',      label: 'Peso',             icon: Weight,   count: null },
  ] as const

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button onClick={() => navigate(-1)}
          className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-500 transition-colors">
          <ArrowLeft className="w-4 h-4"/>
        </button>
        <div>
          <h1 className="page-title">{mascota.nombre}</h1>
          <p className="page-subtitle">Ficha médica del paciente</p>
        </div>
      </div>

      {/* Profile card */}
      <div className="card p-5">
        <div className="flex flex-col sm:flex-row gap-5">
          {/* Photo upload */}
          <div className="shrink-0">
            <div className="relative group cursor-pointer" onClick={() => fileInputRef.current?.click()}>
              {mascota.fotoUrl ? (
                <img src={`http://localhost:5000${mascota.fotoUrl}`} alt={mascota.nombre}
                  className="w-24 h-24 rounded-2xl object-cover"/>
              ) : (
                <div className="w-24 h-24 rounded-2xl bg-slate-100 dark:bg-slate-700
                                flex items-center justify-center text-4xl">
                  {getEspecieEmoji(mascota.especie)}
                </div>
              )}
              <div className="absolute inset-0 flex items-center justify-center rounded-2xl
                             bg-black/0 group-hover:bg-black/40 transition-colors">
                <span className="opacity-0 group-hover:opacity-100 transition-opacity">
                  {uploadingPhoto
                    ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"/>
                    : <Camera className="w-6 h-6 text-white"/>}
                </span>
              </div>
              <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-primary-600 rounded-full
                              flex items-center justify-center shadow-sm">
                <Upload className="w-3 h-3 text-white"/>
              </div>
            </div>
            <input ref={fileInputRef} type="file" accept="image/*"
              className="hidden" onChange={handlePhotoUpload}/>
            <p className="text-[10px] text-slate-400 text-center mt-1">Click para cambiar</p>
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap gap-2 mb-3">
              <Badge variant="info">{mascota.especie}</Badge>
              {mascota.raza && <Badge>{mascota.raza}</Badge>}
              <Badge variant={mascota.sexo === 'Macho' ? 'info' : 'default'}>{mascota.sexo}</Badge>
              {mascota.esterilizado && <Badge variant="success">Esterilizado</Badge>}
              <Badge variant={mascota.isActive ? 'success' : 'danger'}>
                {mascota.isActive ? 'Activo' : 'Inactivo'}
              </Badge>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: 'Propietario', value: mascota.nombreCliente },
                { label: 'Edad', value: mascota.edadAnios != null ? `${mascota.edadAnios} años` : 'N/A' },
                { label: 'Peso actual', value: mascota.pesoActualKg ? `${mascota.pesoActualKg} kg` : 'N/A' },
                { label: 'Pelaje', value: mascota.colorPelaje ?? 'N/A' },
              ].map(({ label, value }) => (
                <div key={label} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-700/50">
                  <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>
                  <p className="text-sm font-medium text-slate-900 dark:text-white mt-0.5 truncate">{value}</p>
                </div>
              ))}
            </div>

            {mascota.alergias && (
              <div className="mt-3 p-2.5 rounded-xl bg-red-50 dark:bg-red-900/20
                              border border-red-100 dark:border-red-800">
                <p className="text-xs font-medium text-red-700 dark:text-red-400">
                  ⚠️ Alergias: {mascota.alergias}
                </p>
              </div>
            )}
            {mascota.enfermedadesCronicas && (
              <div className="mt-2 p-2.5 rounded-xl bg-yellow-50 dark:bg-yellow-900/20
                              border border-yellow-100 dark:border-yellow-800">
                <p className="text-xs font-medium text-yellow-700 dark:text-yellow-400">
                  🔔 Enfermedades: {mascota.enfermedadesCronicas}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="card p-0 overflow-hidden">
        <div className="flex border-b border-slate-100 dark:border-slate-700 overflow-x-auto">
          {TABS.map(({ key, label, icon: Icon, count }) => (
            <button key={key} onClick={() => setTab(key)}
              className={`flex items-center gap-2 px-5 py-3.5 text-sm font-medium transition-colors
                          relative whitespace-nowrap shrink-0
                ${tab === key
                  ? 'text-primary-600 dark:text-primary-400'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'}`}>
              <Icon className="w-4 h-4"/>
              {label}
              {count != null && (
                <span className="ml-1 bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400
                                 text-xs rounded-full px-1.5 py-0.5">
                  {count}
                </span>
              )}
              {tab === key && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary-600 dark:bg-primary-400"/>
              )}
            </button>
          ))}
        </div>

        <div className="p-5">
          {/* ── HISTORIAL ──────────────────────────────────────────────────── */}
          {tab === 'historial' && (
            <div className="space-y-3">
              <div className="flex justify-end">
                {canAddHistorial && (
                  <Button size="sm" icon={<Plus className="w-3.5 h-3.5"/>}
                    onClick={() => setHistorialModal(true)}>
                    Nueva Consulta
                  </Button>
                )}
              </div>
              {!historial || historial.length === 0 ? (
                <EmptyState title="Sin historial médico"
                  description="Registra la primera consulta de este paciente."
                  icon={<FileText className="w-6 h-6"/>}/>
              ) : (
                <div className="relative space-y-4
                                before:absolute before:left-4 before:top-0 before:bottom-0
                                before:w-px before:bg-slate-200 dark:before:bg-slate-700">
                  {historial.map(h => (
                    <div key={h.id} className="flex gap-4 pl-10 relative">
                      <div className="absolute left-2.5 top-1 w-3 h-3 rounded-full bg-primary-600
                                      border-2 border-white dark:border-slate-800 shrink-0"/>
                      <div className="flex-1 p-4 rounded-xl border border-slate-100 dark:border-slate-700
                                      hover:shadow-card transition-shadow">
                        <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
                          <div>
                            <p className="text-sm font-semibold text-slate-900 dark:text-white">
                              {h.tipoConsulta ?? 'Consulta'}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-0.5">
                              <Calendar className="w-3 h-3"/>
                              {formatDateTime(h.fechaConsulta)}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-xs text-slate-500 dark:text-slate-400">{h.nombreVeterinario}</p>
                            {h.costo && (
                              <p className="text-xs font-bold text-green-600 dark:text-green-400">
                                ${h.costo}
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="space-y-1.5">
                          <p className="text-sm">
                            <span className="text-slate-500 dark:text-slate-400 text-xs">Diagnóstico: </span>
                            {h.diagnostico}
                          </p>
                          {h.tratamiento && (
                            <p className="text-sm">
                              <span className="text-slate-500 dark:text-slate-400 text-xs">Tratamiento: </span>
                              {h.tratamiento}
                            </p>
                          )}
                          {h.medicamentos && (
                            <p className="text-sm">
                              <span className="text-slate-500 dark:text-slate-400 text-xs">Medicamentos: </span>
                              {h.medicamentos}
                            </p>
                          )}
                          <div className="flex gap-4 mt-1">
                            {h.pesoEnConsultaKg && (
                              <p className="text-xs text-slate-400">⚖️ {h.pesoEnConsultaKg} kg</p>
                            )}
                            {h.temperatura && (
                              <p className="text-xs text-slate-400">🌡️ {h.temperatura}°C</p>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ── VACUNAS ────────────────────────────────────────────────────── */}
          {tab === 'vacunas' && (
            <div className="space-y-3">
              <div className="flex justify-end">
                {canAddVacuna && (
                  <Button size="sm" icon={<Plus className="w-3.5 h-3.5"/>}
                    onClick={() => setVacunaModal(true)}>
                    Registrar Vacuna
                  </Button>
                )}
              </div>
              {!vacunas || vacunas.length === 0 ? (
                <EmptyState title="Sin vacunas registradas"
                  icon={<Syringe className="w-6 h-6"/>}/>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {vacunas.map(v => (
                    <div key={v.id} className="p-4 rounded-xl border border-slate-100 dark:border-slate-700">
                      <p className="font-semibold text-slate-900 dark:text-white text-sm">
                        💉 {v.nombre}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Aplicada: {formatDate(v.fechaAplicacion)}
                      </p>
                      {v.proximaAplicacion && (
                        <p className="text-xs mt-0.5">
                          <span className="text-slate-400">Próxima: </span>
                          <span className={v.vencida
                            ? 'text-red-500 font-semibold'
                            : 'text-slate-600 dark:text-slate-300'}>
                            {formatDate(v.proximaAplicacion)}
                          </span>
                        </p>
                      )}
                      {v.laboratorio && (
                        <p className="text-xs text-slate-400 mt-0.5">{v.laboratorio}</p>
                      )}
                      {v.vencida && (
                        <Badge variant="danger" className="mt-1.5">⚠️ Vencida</Badge>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ── PESO ──────────────────────────────────────────────────────── */}
          {tab === 'peso' && (
            <div>
              <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
                Evolución del peso en consultas médicas
              </p>
              {pesoData.length < 2 ? (
                <EmptyState title="Datos insuficientes"
                  description="Se necesitan 2+ registros para mostrar la gráfica."
                  icon={<Weight className="w-6 h-6"/>}/>
              ) : (
                <ResponsiveContainer width="100%" height={260}>
                  <LineChart data={pesoData} margin={{top:5,right:10,left:-20,bottom:5}}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0"/>
                    <XAxis dataKey="fecha" tick={{fontSize:11,fill:'#94a3b8'}}/>
                    <YAxis tick={{fontSize:11,fill:'#94a3b8'}} unit=" kg"/>
                    <Tooltip
                      contentStyle={{background:'#1e293b',border:'none',borderRadius:8,fontSize:12,color:'#f8fafc'}}
                      formatter={v => [`${v} kg`, 'Peso']}/>
                    <Line type="monotone" dataKey="peso" stroke="#0ea5e9" strokeWidth={2}
                      dot={{fill:'#0ea5e9',r:4}} activeDot={{r:6}}/>
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Modal Nueva Consulta */}
      <Modal isOpen={historialModal} onClose={() => setHistorialModal(false)}
        title="Registrar Consulta Médica" size="lg">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Select label="Veterinario *" value={hForm.veterinarioId}
              onChange={e => setHForm(f => ({...f, veterinarioId: e.target.value}))}>
              <option value="">Seleccionar...</option>
              {veterinarios?.map(v => (
                <option key={v.id} value={v.id}>{v.nombreCompleto}</option>
              ))}
            </Select>
            <Select label="Tipo de consulta" value={hForm.tipoConsulta}
              onChange={e => handleTipoConsultaChange(e.target.value)}>
              {Object.keys(PRECIOS_CONSULTA).map(t => (
                <option key={t} value={t}>{t}</option>
              ))}
            </Select>
          </div>

          <Textarea label="Diagnóstico *" value={hForm.diagnostico}
            onChange={e => setHForm(f => ({...f, diagnostico: e.target.value}))}
            placeholder="Descripción del diagnóstico..."/>

          <Textarea label="Tratamiento" value={hForm.tratamiento}
            onChange={e => setHForm(f => ({...f, tratamiento: e.target.value}))}
            placeholder="Plan de tratamiento..."/>

          <Textarea label="Medicamentos" value={hForm.medicamentos}
            onChange={e => setHForm(f => ({...f, medicamentos: e.target.value}))}
            placeholder="Medicamentos recetados..."/>

          <div className="grid grid-cols-3 gap-3">
            <Input label="Peso (kg)" type="number" step="0.1"
              value={hForm.pesoEnConsultaKg}
              onChange={e => setHForm(f => ({...f, pesoEnConsultaKg: e.target.value}))}/>
            <Input label="Temperatura (°C)" type="number" step="0.1"
              value={hForm.temperatura}
              onChange={e => setHForm(f => ({...f, temperatura: e.target.value}))}/>
            <div>
              <Input label="Costo ($)" type="number" step="0.01"
                value={hForm.costo}
                onChange={e => setHForm(f => ({...f, costo: e.target.value}))}/>
              <p className="text-[10px] text-slate-400 mt-0.5">
                💡 Auto: ${PRECIOS_CONSULTA[hForm.tipoConsulta] ?? '—'}
              </p>
            </div>
          </div>

          <Textarea label="Observaciones" value={hForm.observaciones}
            onChange={e => setHForm(f => ({...f, observaciones: e.target.value}))}
            placeholder="Notas adicionales..."/>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setHistorialModal(false)}>Cancelar</Button>
            <Button onClick={submitHistorial} loading={addHistorialMutation.isPending}>
              Registrar Consulta
            </Button>
          </div>
        </div>
      </Modal>

      {/* Modal Vacuna */}
      <Modal isOpen={vacunaModal} onClose={() => setVacunaModal(false)}
        title="Registrar Vacuna" size="md">
        <div className="space-y-4">
          <Input label="Nombre de la vacuna *" value={vForm.nombre}
            onChange={e => setVForm(f => ({...f, nombre: e.target.value}))}
            placeholder="Rabia, Polivalente..."/>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Fecha aplicación *" type="date" value={vForm.fechaAplicacion}
              onChange={e => setVForm(f => ({...f, fechaAplicacion: e.target.value}))}/>
            <Input label="Próxima aplicación" type="date" value={vForm.proximaAplicacion}
              onChange={e => setVForm(f => ({...f, proximaAplicacion: e.target.value}))}/>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Laboratorio" value={vForm.laboratorio}
              onChange={e => setVForm(f => ({...f, laboratorio: e.target.value}))}/>
            <Input label="N° de lote" value={vForm.numeroLote}
              onChange={e => setVForm(f => ({...f, numeroLote: e.target.value}))}/>
          </div>
          <Select label="Veterinario *" value={vForm.veterinarioId}
            onChange={e => setVForm(f => ({...f, veterinarioId: e.target.value}))}>
            <option value="">Seleccionar...</option>
            {veterinarios?.map(v => (
              <option key={v.id} value={v.id}>{v.nombreCompleto}</option>
            ))}
          </Select>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setVacunaModal(false)}>Cancelar</Button>
            <Button onClick={submitVacuna} loading={addVacunaMutation.isPending}>
              Registrar Vacuna
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
