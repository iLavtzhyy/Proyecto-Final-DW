import { NavLink, useLocation } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'framer-motion'
import {
  BarChart3, CalendarDays, ClipboardList,
  FileText, FlaskConical, LayoutDashboard, MessageCircle, PawPrint,
  Pill, Receipt, Scissors, Stethoscope, UserCircle, UserCog, UserPlus, Users
} from 'lucide-react'
import { usuarioService } from '@/services'
import { useAuthStore } from '@/store/authStore'
import { useUIStore } from '@/store/uiStore'
import { cn, getInitials } from '@/utils'

const WHATSAPP = '593989188046'

interface NavItem {
  to: string
  icon: React.ComponentType<{ className?: string }>
  label: string
  roles?: string[]
}

const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: 'Principal',
    items: [
      { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
      { to: '/estadisticas', icon: BarChart3, label: 'Estadísticas' },
      { to: '/perfil', icon: UserCircle, label: 'Mi perfil' },
    ],
  },
  {
    label: 'Gestión',
    items: [
      { to: '/clientes', icon: Users, label: 'Clientes' },
      { to: '/mascotas', icon: PawPrint, label: 'Mascotas' },
      { to: '/citas', icon: CalendarDays, label: 'Citas' },
    ],
  },
  {
    label: 'Clínica',
    items: [
      { to: '/consultas', icon: Stethoscope, label: 'Consultas' },
      { to: '/cirugia', icon: Scissors, label: 'Cirugías' },
      { to: '/laboratorio', icon: FlaskConical, label: 'Laboratorio' },
      { to: '/farmacia', icon: Pill, label: 'Farmacia' },
    ],
  },
  {
    label: 'Administración',
    items: [
      { to: '/facturacion', icon: Receipt, label: 'Facturación' },
      { to: '/reportes', icon: FileText, label: 'Reportes' },
      { to: '/usuarios', icon: UserCog, label: 'Usuarios' },
      { to: '/gestion-usuarios', icon: UserPlus, label: 'Gestión Usuarios', roles: ['Admin'] },
      { to: '/solicitudes', icon: ClipboardList, label: 'Solicitudes', roles: ['Admin'] },
    ],
  },
]

export function Sidebar() {
  const { sidebarOpen, setSidebar } = useUIStore()
  const { user } = useAuthStore()
  const location = useLocation()
  const userRol = user?.rol ?? ''
  const apiRoot = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1').replace('/api/v1', '')
  const { data: profile } = useQuery({
    queryKey: ['perfil-me'],
    queryFn: usuarioService.me,
    enabled: !!user,
    staleTime: 60_000,
  })
  const displayName = `${profile?.nombre ?? user?.nombre ?? ''} ${profile?.apellido ?? user?.apellido ?? ''}`.trim()
  const displayRole = profile?.rol ?? user?.rol ?? ''
  const avatarUrl = profile?.fotoUrl ? `${apiRoot}${profile.fotoUrl}` : ''

  return (
    <motion.aside
      animate={{ width: sidebarOpen ? 240 : 60 }}
      transition={{ duration: 0.22, ease: 'easeInOut' }}
      className={cn(
        'fixed inset-y-0 left-0 z-30 flex flex-col overflow-hidden border-r border-white/10 bg-[#050b18] shadow-2xl shadow-black/30 transition-transform duration-300 dark:bg-[#050b18] lg:translate-x-0',
        sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
      )}
    >
      <div className="flex h-16 shrink-0 items-center border-b border-white/10 bg-white/[0.03] px-3.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-primary-700 shadow-lg shadow-cyan-500/20">
            <Stethoscope className="h-4 w-4 text-white" />
          </div>
          <AnimatePresence>
            {sidebarOpen && (
              <motion.span
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -6 }}
                className="whitespace-nowrap text-sm font-bold text-white"
              >
                Vet<span className="text-primary-400">Sphere</span>
              </motion.span>
            )}
          </AnimatePresence>
        </div>
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto overflow-x-hidden px-2 py-4">
        {NAV_GROUPS.map(group => {
          const visibleItems = group.items.filter(item => !item.roles?.length || item.roles.includes(userRol))
          if (!visibleItems.length) return null

          return (
            <div key={group.label}>
              <AnimatePresence>
                {sidebarOpen && (
                  <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="mb-1 px-2 text-[10px] font-semibold uppercase tracking-widest text-slate-500"
                  >
                    {group.label}
                  </motion.p>
                )}
              </AnimatePresence>

              <div className="space-y-0.5">
                {visibleItems.map(({ to, icon: Icon, label }) => {
                  const isActive = location.pathname === to || location.pathname.startsWith(`${to}/`)

                  return (
                    <NavLink
                      key={to}
                      to={to}
                      title={!sidebarOpen ? label : undefined}
                      onClick={() => {
                        if (window.innerWidth < 1024) setSidebar(false)
                      }}
                      className={cn(
                        'group relative flex items-center gap-2.5 rounded-xl px-2.5 py-2.5 text-xs font-semibold transition-all duration-150',
                        isActive
                          ? 'bg-cyan-500/15 text-cyan-300 shadow-inner shadow-cyan-500/5'
                          : 'text-slate-400 hover:bg-white/[0.06] hover:text-slate-100'
                      )}
                    >
                      <Icon className={cn('h-4 w-4 shrink-0', isActive ? 'text-primary-400' : 'text-slate-500 group-hover:text-slate-300')} />
                      <AnimatePresence>
                        {sidebarOpen && (
                          <motion.span
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="min-w-0 flex-1 overflow-hidden whitespace-nowrap"
                          >
                            {label}
                          </motion.span>
                        )}
                      </AnimatePresence>
                      {isActive && (
                        <motion.div
                          layoutId="sidebar-active"
                          className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-cyan-400"
                        />
                      )}
                      {!sidebarOpen && (
                        <div className="pointer-events-none absolute left-full z-50 ml-2 whitespace-nowrap rounded-md bg-slate-700 px-2 py-1 text-xs text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100">
                          {label}
                        </div>
                      )}
                    </NavLink>
                  )
                })}
              </div>
            </div>
          )
        })}
      </nav>

      <div className="px-1.5 pb-2">
        <button
          onClick={() => window.open(`https://wa.me/${WHATSAPP}?text=Hola,%20consulta%20veterinaria`, '_blank')}
          title={!sidebarOpen ? 'WhatsApp' : undefined}
          className="flex w-full items-center gap-2.5 rounded-xl border border-green-400/20 bg-green-500/15 px-2.5 py-2.5 text-xs font-bold text-green-300 transition-colors hover:bg-green-500/25"
        >
          <MessageCircle className="h-4 w-4 shrink-0" />
          <AnimatePresence>
            {sidebarOpen && (
              <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="whitespace-nowrap">
                +593 989-188-046
              </motion.span>
            )}
          </AnimatePresence>
        </button>
      </div>

      <div className="shrink-0 border-t border-white/10 bg-white/[0.02] p-2">
        <div className={cn('flex items-center gap-2.5', !sidebarOpen && 'justify-center')}>
          <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-primary-500/30 bg-primary-600/30 text-[10px] font-bold text-primary-300 shadow-lg shadow-cyan-500/10">
            {avatarUrl ? (
              <img src={avatarUrl} alt="Foto de perfil" className="h-full w-full object-cover" />
            ) : (
              user ? getInitials(displayName) : 'U'
            )}
          </div>
          <AnimatePresence>
            {sidebarOpen && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-slate-200">{displayName || 'Usuario'}</p>
                <p className="truncate text-[10px] text-slate-500">{displayRole}</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

    </motion.aside>
  )
}
