using VetSphereAPI.DTOs.Citas;
using VetSphereAPI.DTOs.Common;
using VetSphereAPI.Models;
using VetSphereAPI.Repositories;

namespace VetSphereAPI.Services;

public interface ICitaService
{
    Task<PagedResponseDto<CitaListDto>> GetAllAsync(QueryParamsDto query, DateTime? fecha = null, string? estado = null);
    Task<CitaDto> GetByIdAsync(int id);
    Task<CitaDto> CreateAsync(CreateCitaDto dto, string createdBy);
    Task<CitaDto> UpdateAsync(int id, UpdateCitaDto dto, string updatedBy);
    Task<CitaDto> CambiarEstadoAsync(int id, string estado, string updatedBy);
    Task<bool> DeleteAsync(int id, string deletedBy);
    Task<IEnumerable<CitaDto>> GetByRangoAsync(DateTime inicio, DateTime fin);
}

public class CitaService : ICitaService
{
    private readonly ICitaRepository _repo;
    private readonly IMascotaRepository _mascotaRepo;
    private readonly IUsuarioRepository _usuarioRepo;
    private readonly ILogger<CitaService> _logger;

    public CitaService(
        ICitaRepository repo,
        IMascotaRepository mascotaRepo,
        IUsuarioRepository usuarioRepo,
        ILogger<CitaService> logger)
    {
        _repo = repo;
        _mascotaRepo = mascotaRepo;
        _usuarioRepo = usuarioRepo;
        _logger = logger;
    }

    public async Task<PagedResponseDto<CitaListDto>> GetAllAsync(
        QueryParamsDto query, DateTime? fecha = null, string? estado = null)
    {
        var paged = await _repo.SearchAsync(query, fecha, estado);
        var dtos = paged.Data.Select(MapToListDto);
        return new PagedResponseDto<CitaListDto>(
            dtos, paged.TotalItems, paged.TotalPages,
            paged.CurrentPage, paged.PageSize,
            paged.HasNextPage, paged.HasPreviousPage);
    }

    public async Task<CitaDto> GetByIdAsync(int id)
    {
        var cita = await _repo.GetWithDetailAsync(id)
            ?? throw new KeyNotFoundException($"Cita con ID {id} no encontrada.");
        return MapToDto(cita);
    }

    public async Task<CitaDto> CreateAsync(CreateCitaDto dto, string createdBy)
    {
        var mascota = await _mascotaRepo.GetByIdAsync(dto.MascotaId)
            ?? throw new KeyNotFoundException("Mascota no encontrada.");

        var veterinario = await _usuarioRepo.GetByIdAsync(dto.VeterinarioId)
            ?? throw new KeyNotFoundException("Veterinario no encontrado.");

        if (veterinario.Rol != RolesUsuario.Veterinario && veterinario.Rol != RolesUsuario.Admin)
            throw new ArgumentException("El usuario seleccionado no es veterinario.");

        var cita = new Cita
        {
            FechaHora = dto.FechaHora,
            Estado = EstadoCita.Pendiente,
            Motivo = dto.Motivo,
            Observaciones = dto.Observaciones,
            DuracionMinutos = dto.DuracionMinutos,
            MascotaId = dto.MascotaId,
            VeterinarioId = dto.VeterinarioId,
            CreatedBy = createdBy
        };

        await _repo.AddAsync(cita);
        _logger.LogInformation("Cita creada ID {Id} para mascota {MascotaId}", cita.Id, dto.MascotaId);

        return MapToDto(await _repo.GetWithDetailAsync(cita.Id) ?? cita);
    }

    public async Task<CitaDto> UpdateAsync(int id, UpdateCitaDto dto, string updatedBy)
    {
        var cita = await _repo.GetByIdAsync(id)
            ?? throw new KeyNotFoundException($"Cita con ID {id} no encontrada.");

        cita.FechaHora = dto.FechaHora;
        cita.Estado = dto.Estado;
        cita.Motivo = dto.Motivo;
        cita.Observaciones = dto.Observaciones;
        cita.DuracionMinutos = dto.DuracionMinutos;
        cita.VeterinarioId = dto.VeterinarioId;
        cita.UpdatedBy = updatedBy;

        await _repo.UpdateAsync(cita);
        return MapToDto(await _repo.GetWithDetailAsync(id) ?? cita);
    }

    public async Task<CitaDto> CambiarEstadoAsync(int id, string estado, string updatedBy)
    {
        var estadosValidos = new[]
        {
            EstadoCita.Pendiente, EstadoCita.Confirmada, EstadoCita.EnConsulta,
            EstadoCita.Completada, EstadoCita.Cancelada, EstadoCita.NoShow
        };

        if (!estadosValidos.Contains(estado))
            throw new ArgumentException($"Estado inválido: {estado}");

        var cita = await _repo.GetByIdAsync(id)
            ?? throw new KeyNotFoundException($"Cita con ID {id} no encontrada.");

        cita.Estado = estado;
        cita.UpdatedBy = updatedBy;
        await _repo.UpdateAsync(cita);

        return MapToDto(await _repo.GetWithDetailAsync(id) ?? cita);
    }

    public async Task<bool> DeleteAsync(int id, string deletedBy)
    {
        if (!await _repo.ExistsAsync(id))
            throw new KeyNotFoundException($"Cita con ID {id} no encontrada.");
        return await _repo.SoftDeleteAsync(id, deletedBy);
    }

    public async Task<IEnumerable<CitaDto>> GetByRangoAsync(DateTime inicio, DateTime fin)
    {
        var citas = await _repo.GetByRangoFechaAsync(inicio, fin);
        return citas.Select(MapToDto);
    }

    private static CitaDto MapToDto(Cita c) => new(
        c.Id, c.FechaHora, c.Estado, c.Motivo, c.Observaciones, c.DuracionMinutos,
        c.MascotaId,
        c.Mascota?.Nombre ?? "",
        c.Mascota?.Especie ?? "",
        c.Mascota?.ClienteId ?? 0,
        c.Mascota?.Cliente != null ? $"{c.Mascota.Cliente.Nombre} {c.Mascota.Cliente.Apellido}" : "",
        c.VeterinarioId,
        c.Veterinario != null ? $"{c.Veterinario.Nombre} {c.Veterinario.Apellido}" : "",
        c.CreatedAt);

    private static CitaListDto MapToListDto(Cita c) => new(
        c.Id, c.FechaHora, c.Estado, c.Motivo, c.DuracionMinutos,
        c.Mascota?.Nombre ?? "",
        c.Mascota?.Especie ?? "",
        c.Mascota?.Cliente != null ? $"{c.Mascota.Cliente.Nombre} {c.Mascota.Cliente.Apellido}" : "",
        c.Veterinario != null ? $"{c.Veterinario.Nombre} {c.Veterinario.Apellido}" : "");
}
