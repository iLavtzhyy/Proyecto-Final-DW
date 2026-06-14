import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { format, formatDistanceToNow, parseISO } from 'date-fns'
import { es } from 'date-fns/locale'
import type { EstadoCita } from '@/types'

// ─── CSS Class merger ────────────────────────────────────────────────────────
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// ─── Date Formatting ─────────────────────────────────────────────────────────
export const formatDate = (date: string | Date, fmt = 'dd/MM/yyyy') =>
  format(typeof date === 'string' ? parseISO(date) : date, fmt, { locale: es })

export const formatDateTime = (date: string | Date) =>
  format(typeof date === 'string' ? parseISO(date) : date, "dd/MM/yyyy 'a las' HH:mm", { locale: es })

export const formatRelative = (date: string | Date) =>
  formatDistanceToNow(typeof date === 'string' ? parseISO(date) : date, {
    addSuffix: true, locale: es
  })

// ─── Estado Cita ─────────────────────────────────────────────────────────────
export const estadoCitaConfig: Record<EstadoCita, { label: string; color: string }> = {
  Pendiente:   { label: 'Pendiente',    color: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400' },
  Confirmada:  { label: 'Confirmada',   color: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400' },
  EnConsulta:  { label: 'En Consulta',  color: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400' },
  Completada:  { label: 'Completada',   color: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' },
  Cancelada:   { label: 'Cancelada',    color: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400' },
  NoShow:      { label: 'No se presentó', color: 'bg-slate-100 text-slate-800 dark:bg-slate-700 dark:text-slate-400' },
}

// ─── Especie Icon ─────────────────────────────────────────────────────────────
export const especieEmoji: Record<string, string> = {
  Perro: '🐶', Gato: '🐱', Ave: '🐦', Conejo: '🐰', Reptil: '🦎', Otro: '🐾',
}

export const getEspecieEmoji = (especie: string) =>
  especieEmoji[especie] ?? '🐾'

// ─── Currency ─────────────────────────────────────────────────────────────────
export const formatCurrency = (amount: number) =>
  new Intl.NumberFormat('es-EC', { style: 'currency', currency: 'USD' }).format(amount)

// ─── Avatar initials ─────────────────────────────────────────────────────────
export const getInitials = (name: string) =>
  name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)

// ─── API error extractor ─────────────────────────────────────────────────────
export const getApiError = (error: unknown): string => {
  if (error && typeof error === 'object' && 'response' in error) {
    const e = error as {
      response?: {
        data?: {
          message?: string
          title?: string
          errors?: Record<string, string[]>
        } | string
      }
    }
    const data = e.response?.data

    if (typeof data === 'string') return data
    if (data?.message) return data.message
    if (data?.errors) {
      const firstError = Object.values(data.errors).flat().find(Boolean)
      if (firstError) return firstError
    }
    if (data?.title) return data.title

    return 'Error al conectar con el servidor.'
  }
  return 'Error desconocido.'
}
