import { Outlet, useLocation } from 'react-router-dom'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Sidebar } from '@/components/layout/Sidebar'
import { Navbar } from '@/components/layout/Navbar'
import { useUIStore } from '@/store/uiStore'
import { cn } from '@/utils'

export function AppLayout() {
  const { sidebarOpen, toggleSidebar, setSidebar } = useUIStore()
  const location = useLocation()

  return (
    <div className="flex h-screen overflow-hidden bg-[#eef6f8] text-slate-950 dark:bg-[#07111f] dark:text-slate-100">
      <Sidebar />

      <button
        onClick={() => toggleSidebar()}
        className={cn(
          'fixed top-[82px] z-40 hidden h-9 w-9 items-center justify-center rounded-xl border border-cyan-200 bg-white text-cyan-700 shadow-[0_10px_24px_rgba(8,47,73,0.18)] transition-all hover:-translate-y-0.5 hover:bg-cyan-50 hover:text-cyan-900 dark:border-cyan-400/20 dark:bg-[#0d1a2c] dark:text-cyan-300 dark:hover:bg-cyan-500/15 lg:flex',
          sidebarOpen ? 'left-[222px]' : 'left-[42px]'
        )}
        title={sidebarOpen ? 'Colapsar menu' : 'Expandir menu'}
      >
        {sidebarOpen ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
      </button>

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-20 lg:hidden"
          onClick={() => setSidebar(false)}
        />
      )}

      <div className={cn(
        'flex flex-col flex-1 min-w-0 overflow-hidden transition-[margin] duration-300',
        sidebarOpen ? 'lg:ml-[240px]' : 'lg:ml-[60px]'
      )}>
        <Navbar />
        <main className="relative flex-1 overflow-y-auto bg-[linear-gradient(135deg,#eaf6fb_0%,#f4fbfb_44%,#edf7f1_100%)] dark:bg-[linear-gradient(135deg,#07111f_0%,#0b1728_48%,#07131b_100%)]">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_18%_8%,rgba(14,165,233,0.18),transparent_28%),radial-gradient(circle_at_88%_16%,rgba(20,184,166,0.14),transparent_28%),linear-gradient(180deg,rgba(255,255,255,0.55),transparent_34%)] dark:bg-[radial-gradient(circle_at_18%_8%,rgba(14,165,233,0.12),transparent_30%),radial-gradient(circle_at_88%_16%,rgba(16,185,129,0.08),transparent_26%)]" />
          <div
            key={location.pathname}
            className="relative z-10 w-full animate-fade-in p-4 sm:p-6 lg:p-8"
          >
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
