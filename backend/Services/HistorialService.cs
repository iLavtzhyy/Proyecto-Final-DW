using Microsoft.EntityFrameworkCore;
using VetSphereAPI.DTOs.Common;
using VetSphereAPI.DTOs.Historial;
using VetSphereAPI.DTOs.Vacunas;
using VetSphereAPI.Models;
using VetSphereAPI.Repositories;

namespace VetSphereAPI.Services;

// ─── HistorialMedico ──────────────────────────────────────────────────────────

public interface IHistorialService
{
    Task<IEnumerable<HistorialDto>> GetByMascotaAsync(int mascotaId);
    Task<PagedResponseDto<HistorialDto>> GetPagedByMascotaAsync(int mascotaId, QueryParamsDto query);
    Task<HistorialDto> GetByIdAsync(int id);
    Task<HistorialDto> CreateAsync(CreateHistorialDto dto, string createdBy);
    Task<HistorialDto> UpdateAsync(int id, UpdateHistorialDto dto, string updatedBy);
    Task<bool> DeleteAsync(int id, string deletedBy);
}

public class HistorialService : IHistorialService
{
    private readonly IHistorialRepository _repo;
    private readonly IMascotaRepository _mascotaRepo;
    private readonly ILogger<HistorialService> _logger;

    public HistorialService(
        IHistorialRepository repo,
        IMascotaRepository mascotaRepo,
        ILogger<HistorialService> logger)
    {
        _repo = repo;
        _mascotaRepo = mascotaRepo;
        _logger = logger;
    }

    public async Task<IEnumerable<HistorialDto>> GetByMascotaAsync(int mascotaId)
    {
        if (!await _mascotaRepo.ExistsAsync(mascotaId))
            throw new KeyNotFoundException($"Mascota con ID {mascotaId} no encontrada.");

        var historiales = await _repo.GetByMascotaAsync(mascotaId);
        return historiales.Select(MapToDto);
    }

    public async Task<PagedResponseDto<HistorialDto>> GetPagedByMascotaAsync(
        int mascotaId, QueryParamsDto query)
    {
        var paged = await _repo.GetPagedByMascotaAsync(mascotaId, query);
        var dtos = paged.Data.Select(MapToDto);
        return new PagedResponseDto<HistorialDto>(
            dtos, paged.TotalItems, paged.TotalPages,
            paged.CurrentPage, paged.PageSize,
            paged.HasNextPage, paged.HasPreviousPage);
    }

    public async Task<HistorialDto> GetByIdAsync(int id)
    {
        var h = await _repo.GetByIdAsync(id)
            ?? throw new KeyNotFoundException($"Historial con ID {id} no encontrado.");
        return MapToDto(h);
    }

    public async Task<HistorialDto> CreateAsync(CreateHistorialDto dto, string createdBy)
    {
        if (!await _mascotaRepo.ExistsAsync(dto.MascotaId))
            throw new KeyNotFoundException("Mascota no encontrada.");

        var historial = new HistorialMedico
        {
            FechaConsulta    = dto.FechaConsulta,
            Diagnostico      = dto.Diagnostico,
            Tratamiento      = dto.Tratamiento,
            Medicamentos     = dto.Medicamentos,
            Observaciones    = dto.Observaciones,
            PesoEnConsultaKg = dto.PesoEnConsultaKg,
            Temperatura      = dto.Temperatura,
            TipoConsulta     = dto.TipoConsulta,
            Costo            = dto.Costo,
            MascotaId        = dto.MascotaId,
            VeterinarioId    = dto.VeterinarioId,
            CitaId           = dto.CitaId,
            CreatedBy        = createdBy
        };

        // Actualizar peso actual de la mascota si se registró
        if (dto.PesoEnConsultaKg.HasValue)
        {
            var mascota = await _mascotaRepo.GetByIdAsync(dto.MascotaId);
            if (mascota != null)
            {
                mascota.PesoActualKg = dto.PesoEnConsultaKg.Value;
                await _mascotaRepo.UpdateAsync(mascota);
            }
        }

        await _repo.AddAsync(historial);
        return MapToDto(await _repo.GetByIdAsync(historial.Id) ?? historial);
    }

    public async Task<HistorialDto> UpdateAsync(int id, UpdateHistorialDto dto, string updatedBy)
    {
        var h = await _repo.GetByIdAsync(id)
            ?? throw new KeyNotFoundException($"Historial con ID {id} no encontrado.");

        h.Diagnostico      = dto.Diagnostico;
        h.Tratamiento      = dto.Tratamiento;
        h.Medicamentos     = dto.Medicamentos;
        h.Observaciones    = dto.Observaciones;
        h.PesoEnConsultaKg = dto.PesoEnConsultaKg;
        h.Temperatura      = dto.Temperatura;
        h.TipoConsulta     = dto.TipoConsulta;
        h.Costo            = dto.Costo;
        h.UpdatedBy        = updatedBy;

        await _repo.UpdateAsync(h);
        return MapToDto(h);
    }

    public async Task<bool> DeleteAsync(int id, string deletedBy)
    {
        if (!await _repo.ExistsAsync(id))
            throw new KeyNotFoundException($"Historial con ID {id} no encontrado.");
        return await _repo.SoftDeleteAsync(id, deletedBy);
    }

    private static HistorialDto MapToDto(HistorialMedico h) => new(
        h.Id, h.FechaConsulta, h.Diagnostico, h.Tratamiento, h.Medicamentos,
        h.Observaciones, h.PesoEnConsultaKg, h.Temperatura, h.TipoConsulta, h.Costo,
        h.MascotaId,
        h.Mascota?.Nombre ?? "",
        h.VeterinarioId,
        h.Veterinario != null ? $"{h.Veterinario.Nombre} {h.Veterinario.Apellido}" : "",
        h.CitaId,
        h.CreatedAt);
}

// ─── VacunaService ────────────────────────────────────────────────────────────

public interface IVacunaService
{
    Task<IEnumerable<VacunaDto>> GetByMascotaAsync(int mascotaId);
    Task<VacunaDto> CreateAsync(CreateVacunaDto dto, string createdBy);
    Task<bool> DeleteAsync(int id, string deletedBy);
}

public class VacunaService : IVacunaService
{
    private readonly IRepository<Vacuna> _repo;
    private readonly IMascotaRepository _mascotaRepo;

    public VacunaService(IRepository<Vacuna> repo, IMascotaRepository mascotaRepo)
    {
        _repo        = repo;
        _mascotaRepo = mascotaRepo;
    }

    public async Task<IEnumerable<VacunaDto>> GetByMascotaAsync(int mascotaId)
    {
        var vacunas = await _repo.Query()
            .Where(v => v.MascotaId == mascotaId)
            .Include(v => v.Veterinario)
            .OrderByDescending(v => v.FechaAplicacion)
            .ToListAsync();

        return vacunas.Select(MapToDto);
    }

    public async Task<VacunaDto> CreateAsync(CreateVacunaDto dto, string createdBy)
    {
        if (!await _mascotaRepo.ExistsAsync(dto.MascotaId))
            throw new KeyNotFoundException("Mascota no encontrada.");

        var vacuna = new Vacuna
        {
            Nombre            = dto.Nombre,
            FechaAplicacion   = dto.FechaAplicacion,
            ProximaAplicacion = dto.ProximaAplicacion,
            Laboratorio       = dto.Laboratorio,
            NumeroLote        = dto.NumeroLote,
            Observaciones     = dto.Observaciones,
            MascotaId         = dto.MascotaId,
            VeterinarioId     = dto.VeterinarioId,
            CreatedBy         = createdBy
        };

        await _repo.AddAsync(vacuna);
        return MapToDto(vacuna);
    }

    public async Task<bool> DeleteAsync(int id, string deletedBy) =>
        await _repo.SoftDeleteAsync(id, deletedBy);

    private static VacunaDto MapToDto(Vacuna v) => new(
        v.Id, v.Nombre, v.FechaAplicacion, v.ProximaAplicacion,
        v.Laboratorio, v.NumeroLote, v.Observaciones,
        v.MascotaId,
        v.Mascota?.Nombre ?? "",
        v.VeterinarioId,
        v.Veterinario != null ? $"{v.Veterinario.Nombre} {v.Veterinario.Apellido}" : "",
        v.ProximaAplicacion.HasValue && v.ProximaAplicacion.Value < DateTime.UtcNow);
}
