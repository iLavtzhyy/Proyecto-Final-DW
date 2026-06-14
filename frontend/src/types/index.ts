// ─── Auth ─────────────────────────────────────────────────────────────────────

export interface LoginRequest { email: string; password: string }

export interface AuthResponse {
  accessToken: string
  refreshToken: string
  expiresAt: string
  usuario: {
    id: number
    nombre: string
    apellido: string
    email: string
    rol: string
  }
}

export type UserRole = 'Admin' | 'Veterinario' | 'Recepcion'

// ─── Common ───────────────────────────────────────────────────────────────────

export interface PagedResponse<T> {
  data: T[]
  totalItems: number
  totalPages: number
  currentPage: number
  pageSize: number
  hasNextPage: boolean
  hasPreviousPage: boolean
}

export interface QueryParams {
  page?: number
  pageSize?: number
  search?: string
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
}

// ─── Cliente ──────────────────────────────────────────────────────────────────

export interface Cliente {
  id: number
  nombre: string
  apellido: string
  nombreCompleto: string
  email: string
  telefono?: string
  direccion?: string
  ciudad?: string
  documentoIdentidad?: string
  notas?: string
  isActive: boolean
  totalMascotas: number
  createdAt: string
}

export interface ClienteList {
  id: number
  nombreCompleto: string
  email: string
  telefono?: string
  ciudad?: string
  totalMascotas: number
  isActive: boolean
  createdAt: string
}

export interface CreateClienteDto {
  nombre: string
  apellido: string
  email: string
  telefono?: string
  direccion?: string
  ciudad?: string
  documentoIdentidad?: string
  notas?: string
}

// ─── Mascota ──────────────────────────────────────────────────────────────────

export interface Mascota {
  id: number
  nombre: string
  especie: string
  raza?: string
  sexo: string
  fechaNacimiento?: string
  edadAnios?: number
  pesoActualKg?: number
  colorPelaje?: string
  esterilizado: boolean
  alergias?: string
  enfermedadesCronicas?: string
  observaciones?: string
  fotoUrl?: string
  isActive: boolean
  clienteId: number
  nombreCliente: string
  createdAt: string
}

export interface MascotaList {
  id: number
  nombre: string
  especie: string
  raza?: string
  sexo: string
  edadAnios?: number
  pesoActualKg?: number
  fotoUrl?: string
  isActive: boolean
  clienteId: number
  nombreCliente: string
}

export interface CreateMascotaDto {
  nombre: string
  especie: string
  raza?: string
  sexo: string
  fechaNacimiento?: string
  pesoActualKg?: number
  colorPelaje?: string
  esterilizado: boolean
  alergias?: string
  enfermedadesCronicas?: string
  observaciones?: string
  clienteId: number
}

// ─── Cita ─────────────────────────────────────────────────────────────────────

export interface Cita {
  id: number
  fechaHora: string
  estado: EstadoCita
  motivo: string
  observaciones?: string
  duracionMinutos: number
  mascotaId: number
  nombreMascota: string
  especieMascota: string
  clienteId: number
  nombreCliente: string
  veterinarioId: number
  nombreVeterinario: string
  createdAt: string
}

export type EstadoCita = 'Pendiente' | 'Confirmada' | 'EnConsulta' | 'Completada' | 'Cancelada' | 'NoShow'

export interface CreateCitaDto {
  fechaHora: string
  motivo: string
  observaciones?: string
  duracionMinutos: number
  mascotaId: number
  veterinarioId: number
}

// ─── Historial Médico ─────────────────────────────────────────────────────────

export interface HistorialMedico {
  id: number
  fechaConsulta: string
  diagnostico: string
  tratamiento?: string
  medicamentos?: string
  observaciones?: string
  pesoEnConsultaKg?: number
  temperatura?: number
  tipoConsulta?: string
  costo?: number
  mascotaId: number
  nombreMascota: string
  veterinarioId: number
  nombreVeterinario: string
  citaId?: number
  createdAt: string
}

// ─── Vacuna ───────────────────────────────────────────────────────────────────

export interface Vacuna {
  id: number
  nombre: string
  fechaAplicacion: string
  proximaAplicacion?: string
  laboratorio?: string
  numeroLote?: string
  observaciones?: string
  mascotaId: number
  nombreMascota: string
  veterinarioId: number
  nombreVeterinario: string
  vencida: boolean
}

export interface CreateVacunaDto {
  nombre: string
  fechaAplicacion: string
  proximaAplicacion?: string
  laboratorio?: string
  numeroLote?: string
  observaciones?: string
  mascotaId: number
  veterinarioId: number
}

// ─── Dashboard ────────────────────────────────────────────────────────────────

export interface DashboardData {
  totalClientes: number
  totalMascotas: number
  totalCitasHoy: number
  totalCitasMes: number
  citasPendientes: number
  citasCompletadas: number
  ingresosMes: number
  citasPorSemana: { dia: string; total: number }[]
  mascotasPorEspecie: { especie: string; total: number }[]
  proximasCitas: ProximaCita[]
}

export interface ProximaCita {
  id: number
  fechaHora: string
  nombreMascota: string
  especieMascota?: string
  nombreCliente: string
  nombreVeterinario: string
  estado: EstadoCita
  motivo: string
}

// ─── Usuario ──────────────────────────────────────────────────────────────────

export interface Usuario {
  id: number
  nombre: string
  apellido: string
  nombreCompleto: string
  email: string
  rol: UserRole
  telefono?: string
  isActive: boolean
  lastLogin?: string
  createdAt: string
}

export interface VeterinarioList {
  id: number
  nombreCompleto: string
  email: string
}
