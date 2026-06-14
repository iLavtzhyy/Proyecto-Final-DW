import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type NotifType = 'info' | 'warning' | 'error' | 'success'

export interface Notification {
  id: string
  type: NotifType
  title: string
  message: string
  timestamp: string
  read: boolean
  link?: string
  icon?: string
}

interface NotificationsState {
  notifications: Notification[]
  addNotification: (n: Omit<Notification, 'id' | 'timestamp' | 'read'>) => void
  markRead: (id: string) => void
  markAllRead: () => void
  remove: (id: string) => void
  clearAll: () => void
  unreadCount: () => number
}

export const useNotificationsStore = create<NotificationsState>()(
  persist(
    (set, get) => ({
      notifications: [
        {
          id: '1', type: 'warning', title: 'Vacuna próxima a vencer',
          message: 'Rocky — Vacuna antirrábica vence en 3 días',
          timestamp: new Date(Date.now() - 3600000).toISOString(),
          read: false, link: '/mascotas', icon: '💉'
        },
        {
          id: '2', type: 'error', title: 'Stock bajo en farmacia',
          message: 'Metronidazol 250mg — Solo 3 unidades disponibles',
          timestamp: new Date(Date.now() - 7200000).toISOString(),
          read: false, link: '/farmacia', icon: '💊'
        },
        {
          id: '3', type: 'success', title: 'Cirugía completada',
          message: 'Esterilización de Luna finalizada exitosamente',
          timestamp: new Date(Date.now() - 14400000).toISOString(),
          read: false, link: '/cirugia', icon: '✅'
        },
        {
          id: '4', type: 'info', title: '4 citas confirmadas',
          message: 'Tienes 4 citas programadas para mañana',
          timestamp: new Date(Date.now() - 86400000).toISOString(),
          read: true, link: '/citas', icon: '📅'
        },
        {
          id: '5', type: 'warning', title: 'Control pendiente',
          message: 'Luna — Control post-operatorio no realizado',
          timestamp: new Date(Date.now() - 172800000).toISOString(),
          read: true, link: '/citas', icon: '🔔'
        },
      ],

      addNotification: (n) => set(s => ({
        notifications: [{
          ...n,
          id: Date.now().toString(),
          timestamp: new Date().toISOString(),
          read: false,
        }, ...s.notifications].slice(0, 50)
      })),

      markRead: (id) => set(s => ({
        notifications: s.notifications.map(n => n.id === id ? { ...n, read: true } : n)
      })),

      markAllRead: () => set(s => ({
        notifications: s.notifications.map(n => ({ ...n, read: true }))
      })),

      remove: (id) => set(s => ({
        notifications: s.notifications.filter(n => n.id !== id)
      })),

      clearAll: () => set({ notifications: [] }),

      unreadCount: () => get().notifications.filter(n => !n.read).length,
    }),
    { name: 'vetsphere-notifications' }
  )
)
