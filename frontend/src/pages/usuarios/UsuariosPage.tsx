import React from 'react'
import { useQuery } from '@tanstack/react-query'
import { Shield, Stethoscope, Phone, Mail, Clock, CheckCircle, XCircle, UserCog } from 'lucide-react'
import { Card, Badge, Skeleton } from '@/components/ui'
import { formatDate, getInitials } from '@/utils'
import { usuarioService } from '@/services'

const rolConfig: Record<string, { color: string; icon: React.ReactNode; label: string; desc: string }> = {
  Admin:       { color:'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400', icon:<Shield className="w-3.5 h-3.5"/>, label:'Administrador', desc:'Acceso total al sistema' },
  Veterinario: { color:'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',         icon:<Stethoscope className="w-3.5 h-3.5"/>, label:'Veterinario', desc:'Ve todo, registra consultas' },
  Recepcion:   { color:'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',     icon:<Phone className="w-3.5 h-3.5"/>, label:'Recepción', desc:'Crea/elimina clientes y citas' },
}

const PERMISOS: Record<string, { accion: string; Admin: boolean; Veterinario: boolean; Recepcion: boolean }[]> = {
  'Clientes':              [{ accion:'Ver',Admin:true,Veterinario:true,Recepcion:true },{ accion:'Crear',Admin:true,Veterinario:false,Recepcion:true },{ accion:'Editar',Admin:true,Veterinario:false,Recepcion:true },{ accion:'Eliminar',Admin:true,Veterinario:false,Recepcion:true }],
  'Mascotas':              [{ accion:'Ver',Admin:true,Veterinario:true,Recepcion:true },{ accion:'Crear',Admin:true,Veterinario:false,Recepcion:true },{ accion:'Editar',Admin:true,Veterinario:false,Recepcion:true },{ accion:'Eliminar',Admin:true,Veterinario:false,Recepcion:true }],
  'Citas':                 [{ accion:'Ver',Admin:true,Veterinario:true,Recepcion:true },{ accion:'Crear',Admin:true,Veterinario:false,Recepcion:true },{ accion:'Cambiar estado',Admin:true,Veterinario:true,Recepcion:true },{ accion:'Eliminar',Admin:true,Veterinario:false,Recepcion:false }],
  'Consultas/Historial':   [{ accion:'Ver',Admin:true,Veterinario:true,Recepcion:true },{ accion:'Crear',Admin:true,Veterinario:true,Recepcion:false },{ accion:'Editar',Admin:true,Veterinario:true,Recepcion:false },{ accion:'Eliminar',Admin:true,Veterinario:false,Recepcion:false }],
  'Usuarios':              [{ accion:'Ver',Admin:true,Veterinario:true,Recepcion:true },{ accion:'Crear',Admin:true,Veterinario:false,Recepcion:false },{ accion:'Editar',Admin:true,Veterinario:false,Recepcion:false },{ accion:'Eliminar',Admin:true,Veterinario:false,Recepcion:false }],
  'Farmacia/Lab/Cirugías': [{ accion:'Ver',Admin:true,Veterinario:true,Recepcion:true },{ accion:'Crear/Editar',Admin:true,Veterinario:false,Recepcion:true },{ accion:'Eliminar',Admin:true,Veterinario:false,Recepcion:false }],
}

export function UsuariosPage() {
  const { data: usuarios, isLoading } = useQuery({ queryKey:['usuarios'], queryFn:usuarioService.getAll })
  const lista: any[] = Array.isArray(usuarios) ? usuarios : []

  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-title">Usuarios del Sistema</h1>
        <p className="page-subtitle">Gestión de cuentas, roles y permisos</p>
      </div>

      {/* Resumen por rol */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {Object.entries(rolConfig).map(([rol, cfg]) => {
          const count = lista.filter((u: any) => u.rol === rol).length
          return (
            <Card key={rol} className="p-4">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${cfg.color}`}>{cfg.icon}</div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-slate-900 dark:text-white">{cfg.label}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{cfg.desc}</p>
                </div>
                <div className="text-2xl font-bold text-slate-900 dark:text-white">{count}</div>
              </div>
            </Card>
          )
        })}
      </div>

      {/* Tarjetas de usuarios */}
      <div>
        <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">Equipo de la Clínica</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {isLoading
            ? Array.from({ length:4 }).map((_,i) => <Skeleton key={i} className="h-48 rounded-xl"/>)
            : lista.map((u: any) => {
                const cfg = rolConfig[u.rol] ?? rolConfig.Recepcion
                return (
                  <Card key={u.id} className="p-4 hover:shadow-card-hover transition-shadow">
                    <div className="flex flex-col items-center text-center mb-3">
                      <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary-400 to-primary-600
                                      flex items-center justify-center text-white font-bold text-lg mb-2 shadow-sm">
                        {getInitials(`${u.nombre} ${u.apellido}`)}
                      </div>
                      <p className="font-semibold text-slate-900 dark:text-white">{u.nombre} {u.apellido}</p>
                      <span className={`badge flex items-center gap-1 mt-1.5 ${cfg.color}`}>
                        {cfg.icon} {cfg.label}
                      </span>
                    </div>
                    <div className="space-y-1.5 text-xs text-slate-500 dark:text-slate-400">
                      <div className="flex items-center gap-1.5 truncate"><Mail className="w-3 h-3 shrink-0"/>{u.email}</div>
                      {u.telefono && <div className="flex items-center gap-1.5"><Phone className="w-3 h-3 shrink-0"/>{u.telefono}</div>}
                      {u.lastLogin && <div className="flex items-center gap-1.5"><Clock className="w-3 h-3 shrink-0"/>Último: {formatDate(u.lastLogin)}</div>}
                    </div>
                    <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-700 flex justify-center">
                      <Badge variant={u.isActive ? 'success' : 'danger'}>
                        {u.isActive ? '● Activo' : '● Inactivo'}
                      </Badge>
                    </div>
                  </Card>
                )
              })}
        </div>
      </div>

      {/* Matriz de permisos */}
      <div>
        <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3 flex items-center gap-2">
          <UserCog className="w-4 h-4 text-primary-500"/> Matriz de Permisos por Rol
        </h2>
        <Card className="overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-700/50">
                  <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider w-48">Módulo / Acción</th>
                  {['Admin','Veterinario','Recepcion'].map(rol => (
                    <th key={rol} className="px-4 py-3 text-center">
                      <span className={`badge flex items-center justify-center gap-1 mx-auto w-fit ${rolConfig[rol].color}`}>
                        {rolConfig[rol].icon} {rolConfig[rol].label}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {Object.entries(PERMISOS).map(([modulo, acciones]) => (
                  <React.Fragment key={modulo}>
                    <tr className="bg-slate-100/60 dark:bg-slate-700/30">
                      <td colSpan={4} className="px-4 py-2">
                        <span className="text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wide">{modulo}</span>
                      </td>
                    </tr>
                    {acciones.map((a, i) => (
                      <tr key={i} className="hover:bg-slate-50 dark:hover:bg-slate-700/20 transition-colors border-t border-slate-100 dark:border-slate-700/50">
                        <td className="px-4 py-2.5 text-slate-600 dark:text-slate-400 pl-7">{a.accion}</td>
                        {(['Admin','Veterinario','Recepcion'] as const).map(rol => (
                          <td key={rol} className="px-4 py-2.5 text-center">
                            {(a as any)[rol]
                              ? <CheckCircle className="w-4 h-4 text-green-500 dark:text-green-400 mx-auto"/>
                              : <XCircle className="w-4 h-4 text-red-400 dark:text-red-500 mx-auto opacity-50"/>}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  )
}
