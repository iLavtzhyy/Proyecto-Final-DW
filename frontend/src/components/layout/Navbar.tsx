import { useLocation, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Bell, LogOut, Menu, MessageCircle, Moon, Sun } from 'lucide-react'
import toast from 'react-hot-toast'
import { NotificationsPanel } from '@/components/ui/NotificationsPanel'
import { authService, usuarioService } from '@/services'
import { useAuthStore } from '@/store/authStore'
import { useNotificationsStore } from '@/store/notificationsStore'
import { useUIStore } from '@/store/uiStore'
import { cn, getInitials } from '@/utils'

const PAGE_TITLES: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/estadisticas': 'Estadísticas',
  '/clientes': 'Clientes',
  '/mascotas': 'Mascotas',
  '/citas': 'Citas',
  '/consultas': 'Consultas médicas',
  '/cirugia': 'Cirugías',
  '/laboratorio': 'Laboratorio',
  '/farmacia': 'Farmacia',
  '/facturacion': 'Facturación',
  '/reportes': 'Reportes',
  '/usuarios': 'Usuarios',
  '/gestion-usuarios': 'Gestión de usuarios',
  '/solicitudes': 'Solicitudes',
  '/perfil': 'Mi perfil',
}

const rolColors: Record<string, string> = {
  Admin: 'border-purple-300 bg-purple-100 text-purple-700 dark:border-purple-400/30 dark:bg-purple-500/15 dark:text-purple-100',
  Veterinario: 'border-blue-300 bg-blue-100 text-blue-700 dark:border-blue-400/30 dark:bg-blue-500/15 dark:text-blue-100',
  Recepcion: 'border-emerald-300 bg-emerald-100 text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-100',
}

export function Navbar() {
  const { user, clearAuth, refreshToken } = useAuthStore()
  const { darkMode, toggleDarkMode, toggleSidebar, toggleNotifPanel } = useUIStore()
  const { unreadCount } = useNotificationsStore()
  const navigate = useNavigate()
  const location = useLocation()

  const pageTitle = Object.entries(PAGE_TITLES)
    .sort((a, b) => b[0].length - a[0].length)
    .find(([path]) => location.pathname.startsWith(path))?.[1] ?? 'VetSphere'

  const unread = unreadCount()
  const apiRoot = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1').replace('/api/v1', '')
  const { data: profile } = useQuery({
    queryKey: ['perfil-me'],
    queryFn: usuarioService.me,
    enabled: !!user,
    staleTime: 60_000,
  })
  const displayName = `${profile?.nombre ?? user?.nombre ?? ''} ${profile?.apellido ?? user?.apellido ?? ''}`.trim()
  const displayRole = profile?.rol ?? user?.rol ?? 'Usuario'
  const avatarUrl = profile?.fotoUrl ? `${apiRoot}${profile.fotoUrl}` : ''

  const handleLogout = async () => {
    try {
      if (refreshToken) await authService.logout(refreshToken)
    } catch {
      // Local logout must still work if the API is offline.
    }
    clearAuth()
    navigate('/login')
    toast.success('Sesión cerrada')
  }

  return (
    <>
      <header className="relative z-30 flex h-16 shrink-0 items-center gap-3 border-b border-slate-200/90 bg-white/88 px-3 text-slate-900 shadow-[0_10px_30px_rgba(15,23,42,0.08)] backdrop-blur-xl dark:border-white/10 dark:bg-[#081321]/95 dark:text-slate-100 sm:px-4">
        <button
          onClick={toggleSidebar}
          className="rounded-xl p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[0.06] dark:hover:text-white lg:hidden"
          title="Abrir menú"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="min-w-0">
          <h2 className="truncate text-base font-black text-slate-950 dark:text-white">{pageTitle}</h2>
          <p className="hidden text-[11px] font-medium text-slate-500 dark:text-cyan-100/70 sm:block">Panel operativo de clinica veterinaria</p>
        </div>

        <div className="flex-1" />

        <div className="flex items-center gap-1">
          <button
            onClick={() => window.open('https://wa.me/593989188046', '_blank')}
            className="hidden items-center gap-1.5 rounded-xl border border-green-300 bg-green-50 px-3 py-2 text-xs font-bold text-green-700 transition-colors hover:bg-green-100 dark:border-green-400/25 dark:bg-green-500/15 dark:text-green-300 dark:hover:bg-green-500/25 md:flex"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            WhatsApp
          </button>

          <button
            onClick={toggleDarkMode}
            className="rounded-xl p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-950 dark:text-slate-400 dark:hover:bg-white/[0.06] dark:hover:text-white"
            title={darkMode ? 'Modo claro' : 'Modo oscuro'}
          >
            {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <button
            onClick={toggleNotifPanel}
            className="relative rounded-xl p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-950 dark:text-slate-400 dark:hover:bg-white/[0.06] dark:hover:text-white"
            title="Notificaciones"
          >
            <Bell className="h-4 w-4" />
            {unread > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-bold leading-none text-white">
                {unread > 9 ? '9+' : unread}
              </span>
            )}
          </button>

          <div className="mx-1 h-5 w-px bg-slate-200 dark:bg-slate-600/70" />

          <button
            onClick={() => navigate('/perfil')}
            className="flex items-center gap-2 rounded-xl px-1.5 py-1 transition hover:bg-slate-100 dark:hover:bg-white/[0.06]"
            title="Editar mi perfil"
          >
            <div className="hidden text-right sm:block">
              <p className="max-w-36 truncate text-xs font-semibold leading-tight text-slate-950 dark:text-white">
                {displayName || 'Usuario'}
              </p>
              <span className={cn('inline-flex rounded-full border px-1.5 py-0.5 text-[9px] font-semibold', rolColors[displayRole] ?? 'border-slate-300 bg-slate-100 text-slate-600 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300')}>
                {displayRole}
              </span>
            </div>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-cyan-400 to-primary-700 text-xs font-black text-white shadow-lg shadow-cyan-500/20 ring-1 ring-white/20">
              {avatarUrl ? (
                <img src={avatarUrl} alt="Foto de perfil" className="h-full w-full object-cover" />
              ) : (
                user ? getInitials(displayName) : 'U'
              )}
            </div>
          </button>

          <button
            onClick={handleLogout}
            className="rounded-xl p-2 text-slate-500 transition-colors hover:bg-red-50 hover:text-red-600 dark:text-slate-400 dark:hover:bg-red-500/10 dark:hover:text-red-300"
            title="Cerrar sesión"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </header>

      <NotificationsPanel />
    </>
  )
}
