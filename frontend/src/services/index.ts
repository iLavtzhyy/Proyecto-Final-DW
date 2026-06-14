import api from './api'
import type {
  AuthResponse, LoginRequest,
  Cliente, ClienteList, CreateClienteDto, PagedResponse,
  Mascota, MascotaList, CreateMascotaDto,
  Cita, CreateCitaDto, EstadoCita,
  HistorialMedico, Vacuna, CreateVacunaDto,
  DashboardData, VeterinarioList, QueryParams
} from '@/types'

// ─── Auth ─────────────────────────────────────────────────────────────────────

export const authService = {
  login: (data: LoginRequest) =>
    api.post<AuthResponse>('/auth/login', data).then(r => r.data),

  logout: (refreshToken: string) =>
    api.post('/auth/logout', { refreshToken }),

  me: () => api.get('/auth/me').then(r => r.data),

  refresh: (refreshToken: string) =>
    api.post<AuthResponse>('/auth/refresh', { refreshToken }).then(r => r.data),
}

// ─── Dashboard ────────────────────────────────────────────────────────────────

export const dashboardService = {
  get: () => api.get<DashboardData>('/dashboard').then(r => r.data),
}

// ─── Clientes ─────────────────────────────────────────────────────────────────

export const clienteService = {
  getAll: (params?: QueryParams) =>
    api.get<PagedResponse<ClienteList>>('/clientes', { params }).then(r => r.data),

  getById: (id: number) =>
    api.get<Cliente>(`/clientes/${id}`).then(r => r.data),

  create: (data: CreateClienteDto) =>
    api.post<Cliente>('/clientes', data).then(r => r.data),

  update: (id: number, data: Partial<CreateClienteDto> & { isActive?: boolean }) =>
    api.put<Cliente>(`/clientes/${id}`, data).then(r => r.data),

  delete: (id: number) =>
    api.delete(`/clientes/${id}`),
}

// ─── Mascotas ─────────────────────────────────────────────────────────────────

export const mascotaService = {
  getAll: (params?: QueryParams & { clienteId?: number }) =>
    api.get<PagedResponse<MascotaList>>('/mascotas', { params }).then(r => r.data),

  getById: (id: number) =>
    api.get<Mascota>(`/mascotas/${id}`).then(r => r.data),

  create: (data: CreateMascotaDto) =>
    api.post<Mascota>('/mascotas', data).then(r => r.data),

  update: (id: number, data: Partial<CreateMascotaDto> & { isActive?: boolean }) =>
    api.put<Mascota>(`/mascotas/${id}`, data).then(r => r.data),

  delete: (id: number) =>
    api.delete(`/mascotas/${id}`),

  uploadFoto: (id: number, foto: File) => {
    const form = new FormData()
    form.append('foto', foto)
    return api.post<{ fotoUrl: string }>(`/mascotas/${id}/foto`, form, {
      headers: { 'Content-Type': 'multipart/form-data' }
    }).then(r => r.data)
  },
}

// ─── Citas ────────────────────────────────────────────────────────────────────

export const citaService = {
  getAll: (params?: QueryParams & { fecha?: string; estado?: string }) =>
    api.get<PagedResponse<Cita>>('/citas', { params }).then(r => r.data),

  getCalendario: (inicio: string, fin: string) =>
    api.get<Cita[]>('/citas/calendario', { params: { inicio, fin } }).then(r => r.data),

  getById: (id: number) =>
    api.get<Cita>(`/citas/${id}`).then(r => r.data),

  create: (data: CreateCitaDto) =>
    api.post<Cita>('/citas', data).then(r => r.data),

  update: (id: number, data: Partial<CreateCitaDto> & { estado?: string }) =>
    api.put<Cita>(`/citas/${id}`, data).then(r => r.data),

  cambiarEstado: (id: number, estado: EstadoCita) =>
    api.patch<Cita>(`/citas/${id}/estado`, { estado }).then(r => r.data),

  delete: (id: number) =>
    api.delete(`/citas/${id}`),
}

// ─── Historial ────────────────────────────────────────────────────────────────

export const historialService = {
  getByMascota: (mascotaId: number) =>
    api.get<HistorialMedico[]>(`/historial/mascota/${mascotaId}`).then(r => r.data),

  getById: (id: number) =>
    api.get<HistorialMedico>(`/historial/${id}`).then(r => r.data),

  create: (data: Partial<HistorialMedico>) =>
    api.post<HistorialMedico>('/historial', data).then(r => r.data),

  update: (id: number, data: Partial<HistorialMedico>) =>
    api.put<HistorialMedico>(`/historial/${id}`, data).then(r => r.data),

  delete: (id: number) =>
    api.delete(`/historial/${id}`),
}

// ─── Vacunas ──────────────────────────────────────────────────────────────────

export const vacunaService = {
  getByMascota: (mascotaId: number) =>
    api.get<Vacuna[]>(`/vacunas/mascota/${mascotaId}`).then(r => r.data),

  create: (data: CreateVacunaDto) =>
    api.post<Vacuna>('/vacunas', data).then(r => r.data),

  delete: (id: number) =>
    api.delete(`/vacunas/${id}`),
}

// ─── Usuarios ─────────────────────────────────────────────────────────────────

export const usuarioService = {
  me: () =>
    api.get('/usuarios/me').then(r => r.data),

  updateMe: (data: unknown) =>
    api.put('/usuarios/me', data).then(r => r.data),

  uploadMyPhoto: (foto: File) => {
    const form = new FormData()
    form.append('foto', foto)
    return api.post('/usuarios/me/foto', form, {
      headers: { 'Content-Type': 'multipart/form-data' }
    }).then(r => r.data)
  },

  getVeterinarios: () =>
    api.get<VeterinarioList[]>('/usuarios/veterinarios').then(r => r.data),

  getAll: () =>
    api.get('/usuarios').then(r => r.data),

  update: (id: number, data: unknown) =>
    api.put(`/usuarios/${id}`, data).then(r => r.data),

  changePassword: (id: number, data: { currentPassword: string; newPassword: string; confirmPassword: string }) =>
    api.patch(`/usuarios/${id}/password`, data).then(r => r.data),
}
