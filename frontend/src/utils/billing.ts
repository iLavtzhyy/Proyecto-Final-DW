export type PendingCharge = {
  id: string
  fecha: string
  cliente: string
  mascota: string
  desc: string
  precio: number
  origen: 'Consulta' | 'Cirugia' | 'Laboratorio' | 'Farmacia' | 'Manual'
}

const KEY = 'vetsphere-pending-charges'

export function getPendingCharges(): PendingCharge[] {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? JSON.parse(raw) as PendingCharge[] : []
  } catch {
    return []
  }
}

export function addPendingCharge(charge: Omit<PendingCharge, 'id' | 'fecha'> & { fecha?: string }) {
  const charges = getPendingCharges()
  charges.push({
    ...charge,
    id: `CH-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    fecha: charge.fecha ?? new Date().toISOString().slice(0, 10),
  })
  localStorage.setItem(KEY, JSON.stringify(charges))
  window.dispatchEvent(new Event('vetsphere:charges-updated'))
}

export function clearPendingCharges(cliente: string, mascota: string) {
  const next = getPendingCharges().filter(c => !(c.cliente === cliente && c.mascota === mascota))
  localStorage.setItem(KEY, JSON.stringify(next))
  window.dispatchEvent(new Event('vetsphere:charges-updated'))
}
