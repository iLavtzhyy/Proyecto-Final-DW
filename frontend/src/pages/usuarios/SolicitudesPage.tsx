import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { CheckCircle, XCircle, Clock, UserPlus, Mail, Phone, Shield, Stethoscope } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { formatDistanceToNow, parseISO } from 'date-fns'
import { es } from 'date-fns/locale'
import { Card, Modal, Button, Badge } from '@/components/ui'
import { useNotificationsStore } from '@/store/notificationsStore'
import api from '@/services/api'
import { getApiError, getInitials } from '@/utils'
import toast from 'react-hot-toast'

// Solicitudes almacenadas en localStorage (simulado — en producción sería BD)
interface Solicitud {
  id: string
  nombre: string
  apellido: string
  email: string
  rol: string
  telefono?: string
  mensaje?: string
  timestamp: string
  estado: 'Pendiente' | 'Aprobada' | 'Rechazada'
}

const rolConfig: Record<string, { color: string; icon: React.ReactNode }> = {
  Veterinario: { color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400', icon: <Stethoscope className="w-3 h-3"/> },
  Recepcion:   { color: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400', icon: <Phone className="w-3 h-3"/> },
  Admin:       { color: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400', icon: <Shield className="w-3 h-3"/> },
}

// Mock data — en producción vendría de la BD
const MOCK_SOLICITUDES: Solicitud[] = [
  { id:'req-1', nombre:'Laura', apellido:'Jiménez', email:'laura.jimenez@email.com', rol:'Veterinario', telefono:'+593-99-666-1111', mensaje:'Especializada en animales exóticos, 5 años de experiencia.', timestamp: new Date(Date.now()-3600000*2).toISOString(), estado:'Pendiente' },
  { id:'req-2', nombre:'Pablo', apellido:'Castro', email:'pablo.castro@email.com', rol:'Recepcion', telefono:'+593-99-777-2222', mensaje:'Disponible de lunes a viernes, turno mañana.', timestamp: new Date(Date.now()-86400000).toISOString(), estado:'Pendiente' },
  { id:'req-3', nombre:'Fernanda', apellido:'Ríos', email:'fernanda.rios@email.com', rol:'Veterinario', telefono:'+593-99-888-3333', mensaje:'Recién graduada, busco primera experiencia clínica.', timestamp: new Date(Date.now()-86400000*2).toISOString(), estado:'Aprobada' },
  { id:'req-4', nombre:'Marco', apellido:'Vega', email:'marco.vega@email.com', rol:'Recepcion', telefono:'+593-99-999-4444', mensaje:'', timestamp: new Date(Date.now()-86400000*3).toISOString(), estado:'Rechazada' },
]

export function SolicitudesPage() {
  const [solicitudes, setSolicitudes] = useState<Solicitud[]>(MOCK_SOLICITUDES)
  const [selected, setSelected] = useState<Solicitud | null>(null)
  const [password, setPassword] = useState('Vet12345!')
  const [processing, setProcessing] = useState(false)
  const { addNotification } = useNotificationsStore()
  const qc = useQueryClient()

  const pendientes = solicitudes.filter(s => s.estado === 'Pendiente')
  const aprobadas  = solicitudes.filter(s => s.estado === 'Aprobada')
  const rechazadas = solicitudes.filter(s => s.estado === 'Rechazada')

  const handleAprobar = async () => {
    if (!selected) return
    if (
      password.length < 8 ||
      !/[A-Z]/.test(password) ||
      !/[0-9]/.test(password) ||
      !/[!@#$%^&*]/.test(password)
    ) {
      toast.error('La contraseña debe tener mínimo 8 caracteres, una mayúscula, un número y un carácter especial.')
      return
    }
    setProcessing(true)
    try {
      // Crear usuario en el backend
      await api.post('/auth/register', {
        nombre:   selected.nombre,
        apellido: selected.apellido,
        email:    selected.email,
        password: password,
        rol:      selected.rol,
        telefono: selected.telefono,
      })

      setSolicitudes(prev => prev.map(s =>
        s.id === selected.id ? { ...s, estado: 'Aprobada' } : s
      ))
      addNotification({
        type: 'success',
        title: 'Solicitud aprobada',
        message: `${selected.nombre} ${selected.apellido} (${selected.rol}) fue agregado al sistema`,
        icon: '✅',
        link: '/usuarios',
      })
      toast.success(`✅ Usuario ${selected.nombre} ${selected.apellido} creado exitosamente`)
      qc.invalidateQueries({ queryKey: ['usuarios'] })
      setSelected(null)
    } catch (e) {
      toast.error(getApiError(e))
    } finally {
      setProcessing(false)
    }
  }

  const handleRechazar = (id: string) => {
    setSolicitudes(prev => prev.map(s => s.id === id ? { ...s, estado: 'Rechazada' } : s))
    toast.success('Solicitud rechazada')
    setSelected(null)
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="page-title">Solicitudes de Acceso</h1>
        <p className="page-subtitle">Gestión de solicitudes de nuevos usuarios</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Pendientes', value: pendientes.length, color: 'text-amber-500' },
          { label: 'Aprobadas',  value: aprobadas.length,  color: 'text-green-500' },
          { label: 'Rechazadas', value: rechazadas.length, color: 'text-red-500' },
        ].map(s => (
          <Card key={s.label} className="p-4 text-center">
            <p className={`text-3xl font-black ${s.color}`}>{s.value}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{s.label}</p>
          </Card>
        ))}
      </div>

      {/* Pendientes — acción requerida */}
      {pendientes.length > 0 && (
        <div>
          <h2 className="text-sm font-bold text-amber-600 dark:text-amber-400 flex items-center gap-2 mb-3">
            <Clock className="w-4 h-4"/> Pendientes de revisión ({pendientes.length})
          </h2>
          <div className="space-y-3">
            <AnimatePresence>
              {pendientes.map(s => (
                <motion.div key={s.id}
                  initial={{ opacity:0, y:8 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0, height:0 }}>
                  <Card className="p-4 border-amber-200 dark:border-amber-800/50">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                      {/* Avatar */}
                      <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-primary-400 to-primary-600
                                      flex items-center justify-center text-white font-bold text-sm shrink-0">
                        {getInitials(`${s.nombre} ${s.apellido}`)}
                      </div>
                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-semibold text-slate-900 dark:text-white">{s.nombre} {s.apellido}</p>
                          <span className={`badge flex items-center gap-1 ${rolConfig[s.rol]?.color}`}>
                            {rolConfig[s.rol]?.icon} {s.rol}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 mt-1">
                          <p className="text-xs text-slate-500 flex items-center gap-1">
                            <Mail className="w-3 h-3"/> {s.email}
                          </p>
                          {s.telefono && (
                            <p className="text-xs text-slate-500 flex items-center gap-1">
                              <Phone className="w-3 h-3"/> {s.telefono}
                            </p>
                          )}
                        </div>
                        {s.mensaje && (
                          <p className="text-xs text-slate-400 mt-1 italic">"{s.mensaje}"</p>
                        )}
                        <p className="text-[10px] text-slate-400 mt-1">
                          Hace {formatDistanceToNow(parseISO(s.timestamp), { locale: es })}
                        </p>
                      </div>
                      {/* Acciones */}
                      <div className="flex items-center gap-2 shrink-0">
                        <button onClick={() => setSelected(s)}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-green-600 hover:bg-green-700
                                     text-white text-xs font-semibold transition-colors">
                          <CheckCircle className="w-3.5 h-3.5"/> Aprobar
                        </button>
                        <button onClick={() => handleRechazar(s.id)}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-red-50
                                     dark:bg-slate-700 dark:hover:bg-red-900/20 text-slate-600 dark:text-slate-300
                                     hover:text-red-600 dark:hover:text-red-400 text-xs font-semibold transition-colors">
                          <XCircle className="w-3.5 h-3.5"/> Rechazar
                        </button>
                      </div>
                    </div>
                  </Card>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </div>
      )}

      {pendientes.length === 0 && (
        <Card className="p-8 text-center">
          <CheckCircle className="w-10 h-10 text-green-500 mx-auto mb-3"/>
          <p className="font-semibold text-slate-900 dark:text-white">¡Todo al día!</p>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">No hay solicitudes pendientes de revisión</p>
        </Card>
      )}

      {/* Historial */}
      {(aprobadas.length > 0 || rechazadas.length > 0) && (
        <div>
          <h2 className="text-sm font-bold text-slate-600 dark:text-slate-400 mb-3">Historial</h2>
          <div className="space-y-2">
            {[...aprobadas, ...rechazadas].sort((a,b) => b.timestamp.localeCompare(a.timestamp)).map(s => (
              <div key={s.id} className="card p-3 flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-700
                                flex items-center justify-center text-sm font-bold text-slate-500 shrink-0">
                  {getInitials(`${s.nombre} ${s.apellido}`)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    {s.nombre} {s.apellido}
                  </p>
                  <p className="text-xs text-slate-500">{s.email} · {s.rol}</p>
                </div>
                <Badge variant={s.estado === 'Aprobada' ? 'success' : 'danger'}>
                  {s.estado === 'Aprobada' ? '✅ Aprobada' : '❌ Rechazada'}
                </Badge>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Modal aprobar con contraseña */}
      <Modal isOpen={!!selected} onClose={() => setSelected(null)} title="Aprobar solicitud de acceso" size="sm">
        {selected && (
          <div className="space-y-4">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-700/50">
              <p className="font-semibold text-slate-900 dark:text-white">{selected.nombre} {selected.apellido}</p>
              <p className="text-xs text-slate-500 mt-0.5">{selected.email}</p>
              <span className={`badge flex items-center gap-1 mt-1.5 w-fit ${rolConfig[selected.rol]?.color}`}>
                {rolConfig[selected.rol]?.icon} {selected.rol}
              </span>
            </div>

            <div>
              <label className="label">Contraseña inicial *</label>
              <input type="text" value={password} onChange={e => setPassword(e.target.value)}
                className="input-field w-full font-mono"
                placeholder="Contraseña temporal..."/>
              <p className="text-[10px] text-slate-400 mt-1">
                El usuario deberá cambiarla en su primer acceso
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <Button variant="secondary" onClick={() => setSelected(null)}>Cancelar</Button>
              <Button icon={<UserPlus className="w-4 h-4"/>} onClick={handleAprobar} loading={processing}>
                Crear usuario y aprobar
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
