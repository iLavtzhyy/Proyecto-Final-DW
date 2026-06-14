import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { formatDistanceToNow, parseISO } from 'date-fns'
import { es } from 'date-fns/locale'
import { BellOff, Check, ExternalLink, Trash2, X } from 'lucide-react'
import { useNotificationsStore, type NotifType } from '@/store/notificationsStore'
import { useUIStore } from '@/store/uiStore'
import { cn } from '@/utils'

const typeConfig: Record<NotifType, { border: string; bg: string; dot: string }> = {
  info: { border: 'border-blue-400/30', bg: 'bg-blue-500/10', dot: 'bg-blue-400' },
  warning: { border: 'border-amber-400/30', bg: 'bg-amber-500/10', dot: 'bg-amber-400' },
  error: { border: 'border-red-400/30', bg: 'bg-red-500/10', dot: 'bg-red-400' },
  success: { border: 'border-green-400/30', bg: 'bg-green-500/10', dot: 'bg-green-400' },
}

export function NotificationsPanel() {
  const { notifications, markRead, markAllRead, remove, clearAll, unreadCount } = useNotificationsStore()
  const { notifPanelOpen, closeNotifPanel } = useUIStore()
  const panelRef = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()
  const unread = unreadCount()

  useEffect(() => {
    if (!notifPanelOpen) return

    const handler = (event: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(event.target as Node)) {
        closeNotifPanel()
      }
    }

    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [notifPanelOpen, closeNotifPanel])

  const handleClick = (id: string, link?: string) => {
    markRead(id)
    if (link) {
      navigate(link)
      closeNotifPanel()
    }
  }

  return (
    <AnimatePresence>
      {notifPanelOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-black/20 backdrop-blur-[1px]"
            onClick={closeNotifPanel}
          />

          <motion.div
            ref={panelRef}
            initial={{ opacity: 0, x: 18, scale: 0.98 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 18, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            className="fixed right-3 top-14 z-50 flex max-h-[calc(100vh-80px)] w-[calc(100vw-1.5rem)] max-w-sm flex-col overflow-hidden rounded-xl border border-slate-700 bg-slate-900 shadow-2xl sm:w-96"
          >
            <div className="flex items-center justify-between border-b border-slate-700 px-4 py-3">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-white">Notificaciones</h3>
                {unread > 0 && (
                  <span className="rounded-full bg-primary-600 px-1.5 py-0.5 text-xs font-bold text-white">
                    {unread}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1">
                {unread > 0 && (
                  <button
                    onClick={markAllRead}
                    className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-primary-300 transition-colors hover:bg-slate-800 hover:text-primary-200"
                  >
                    <Check className="h-3 w-3" />
                    Marcar
                  </button>
                )}
                {notifications.length > 0 && (
                  <button
                    onClick={clearAll}
                    className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-800 hover:text-red-300"
                    title="Limpiar todas"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
                <button
                  onClick={closeNotifPanel}
                  className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
                  title="Cerrar"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto">
              {notifications.length === 0 ? (
                <div className="flex flex-col items-center justify-center px-4 py-12 text-center">
                  <BellOff className="mb-3 h-10 w-10 text-slate-600" />
                  <p className="text-sm font-medium text-slate-300">Sin notificaciones</p>
                  <p className="mt-1 text-xs text-slate-500">Estás al día con todo</p>
                </div>
              ) : (
                <div className="divide-y divide-slate-700/60">
                  <AnimatePresence initial={false}>
                    {notifications.map(notification => {
                      const cfg = typeConfig[notification.type]
                      return (
                        <motion.div
                          key={notification.id}
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.18 }}
                        >
                          <div
                            onClick={() => handleClick(notification.id, notification.link)}
                            className={cn(
                              'flex cursor-pointer gap-3 px-4 py-3 transition-colors',
                              notification.link && 'hover:bg-slate-800/80',
                              !notification.read && 'bg-slate-800/45'
                            )}
                          >
                            <div className={cn('mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border text-base', cfg.bg, cfg.border)}>
                              {notification.icon ?? '🔔'}
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="flex items-start justify-between gap-2">
                                <p className={cn('text-xs font-semibold leading-tight', notification.read ? 'text-slate-300' : 'text-white')}>
                                  {notification.title}
                                </p>
                                <div className="flex shrink-0 items-center gap-1">
                                  {!notification.read && <div className={cn('h-1.5 w-1.5 rounded-full', cfg.dot)} />}
                                  <button
                                    onClick={event => {
                                      event.stopPropagation()
                                      remove(notification.id)
                                    }}
                                    className="rounded p-0.5 text-slate-500 transition-colors hover:bg-slate-700 hover:text-slate-200"
                                    title="Eliminar"
                                  >
                                    <X className="h-2.5 w-2.5" />
                                  </button>
                                </div>
                              </div>
                              <p className="mt-0.5 text-xs leading-relaxed text-slate-400">{notification.message}</p>
                              <div className="mt-1 flex items-center gap-2">
                                <p className="text-[10px] text-slate-500">
                                  {formatDistanceToNow(parseISO(notification.timestamp), { addSuffix: true, locale: es })}
                                </p>
                                {notification.link && (
                                  <span className="flex items-center gap-0.5 text-[10px] text-primary-300">
                                    <ExternalLink className="h-2.5 w-2.5" />
                                    Ver
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      )
                    })}
                  </AnimatePresence>
                </div>
              )}
            </div>

            {notifications.length > 0 && (
              <div className="border-t border-slate-700 px-4 py-2.5 text-center">
                <p className="text-xs text-slate-500">
                  {notifications.length} notificaciones · {unread} sin leer
                </p>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
