import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface UIState {
  sidebarOpen: boolean
  darkMode: boolean
  notifPanelOpen: boolean
  toggleSidebar: () => void
  setSidebar: (open: boolean) => void
  toggleDarkMode: () => void
  toggleNotifPanel: () => void
  closeNotifPanel: () => void
}

export const useUIStore = create<UIState>()(
  persist(
    (set) => ({
      sidebarOpen: true,
      darkMode: false,
      notifPanelOpen: false,

      toggleSidebar: () => set(s => ({ sidebarOpen: !s.sidebarOpen })),
      setSidebar: (open) => set({ sidebarOpen: open }),
      toggleNotifPanel: () => set(s => ({ notifPanelOpen: !s.notifPanelOpen })),
      closeNotifPanel: () => set({ notifPanelOpen: false }),
      toggleDarkMode: () =>
        set(s => {
          const next = !s.darkMode
          document.documentElement.classList.toggle('dark', next)
          return { darkMode: next }
        }),
    }),
    {
      name: 'vetsphere-ui',
      partialize: s => ({ sidebarOpen: s.sidebarOpen, darkMode: s.darkMode }),
      onRehydrateStorage: () => state => {
        if (state?.darkMode) document.documentElement.classList.add('dark')
      },
    }
  )
)
