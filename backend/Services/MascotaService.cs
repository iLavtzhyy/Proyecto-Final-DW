using VetSphereAPI.DTOs.Common;
using VetSphereAPI.DTOs.Mascotas;
using VetSphereAPI.Models;
using VetSphereAPI.Repositories;

namespace VetSphereAPI.Services;

public interface IMascotaService
{
    Task<PagedResponseDto<MascotaListDto>> GetAllAsync(QueryParamsDto query, int? clienteId = null);
    Task<MascotaDto> GetByIdAsync(int id);
    Task<MascotaDto> CreateAsync(CreateMascotaDto dto, string createdBy);
    Task<MascotaDto> UpdateAsync(int id, UpdateMascotaDto dto, string updatedBy);
    Task<bool> DeleteAsync(int id, string deletedBy);
    Task<string?> UpdateFotoAsync(int id, IFormFile foto, string updatedBy);
}

public class MascotaService : IMascotaService
{
    private readonly IMascotaRepository _repo;
    private readonly IClienteRepository _clienteRepo;
    private readonly IWebHostEnvironment _env;
    private readonly ILogger<MascotaService> _logger;

    public MascotaService(
        IMascotaRepository repo,
        IClienteRepository clienteRepo,
        IWebHostEnvironment env,
        ILogger<MascotaService> logger)
    {
        _repo = repo;
        _clienteRepo = clienteRepo;
        _env = env;
        _logger = logger;
    }

    public async Task<PagedResponseDto<MascotaListDto>> GetAllAsync(QueryParamsDto query, int? clienteId = null)
    {
        var paged = await _repo.SearchAsync(query, clienteId);
        var dtos = paged.Data.Select(MapToListDto);
        return new PagedResponseDto<MascotaListDto>(
            dtos, paged.TotalItems, paged.TotalPages,
            paged.CurrentPage, paged.PageSize,
            paged.HasNextPage, paged.HasPreviousPage);
    }

    public async Task<MascotaDto> GetByIdAsync(int id)
    {
        var mascota = await _repo.GetWithFullDetailAsync(id)
            ?? throw new KeyNotFoundException($"Mascota con ID {id} no encontrada.");
        return MapToDto(mascota);
    }

    public async Task<MascotaDto> CreateAsync(CreateMascotaDto dto, string createdBy)
    {
        if (!await _clienteRepo.ExistsAsync(dto.ClienteId))
            throw new KeyNotFoundException($"Cliente con ID {dto.ClienteId} no encontrado.");

        var mascota = new Mascota
        {
            Nombre = dto.Nombre,
            Especie = dto.Especie,
            Raza = dto.Raza,
            Sexo = dto.Sexo,
            FechaNacimiento = dto.FechaNacimiento,
            PesoActualKg = dto.PesoActualKg,
            ColorPelaje = dto.ColorPelaje,
            Esterilizado = dto.Esterilizado,
            Alergias = dto.Alergias,
            EnfermedadesCronicas = dto.EnfermedadesCronicas,
            Observaciones = dto.Observaciones,
            ClienteId = dto.ClienteId,
            IsActive = true,
            CreatedBy = createdBy
        };

        await _repo.AddAsync(mascota);

        // Registrar peso inicial si se proporcionó
        if (dto.PesoActualKg.HasValue)
        {
            mascota.RegistrosPeso.Add(new RegistroPeso
            {
                PesoKg = dto.PesoActualKg.Value,
                FechaRegistro = DateTime.UtcNow,
                MascotaId = mascota.Id,
                CreatedBy = createdBy
            });
        }

        _logger.LogInformation("Mascota creada: {Nombre} para cliente {ClienteId}", mascota.Nombre, dto.ClienteId);
        return MapToDto(await _repo.GetWithFullDetailAsync(mascota.Id) ?? mascota);
    }

    public async Task<MascotaDto> UpdateAsync(int id, UpdateMascotaDto dto, string updatedBy)
    {
        var mascota = await _repo.GetByIdAsync(id)
            ?? throw new KeyNotFoundException($"Mascota con ID {id} no encontrada.");

        mascota.Nombre = dto.Nombre;
        mascota.Especie = dto.Especie;
        mascota.Raza = dto.Raza;
        mascota.Sexo = dto.Sexo;
        mascota.FechaNacimiento = dto.FechaNacimiento;
        mascota.PesoActualKg = dto.PesoActualKg;
        mascota.ColorPelaje = dto.ColorPelaje;
        mascota.Esterilizado = dto.Esterilizado;
        mascota.Alergias = dto.Alergias;
        mascota.EnfermedadesCronicas = dto.EnfermedadesCronicas;
        mascota.Observaciones = dto.Observaciones;
        mascota.IsActive = dto.IsActive;
        mascota.UpdatedBy = updatedBy;

        await _repo.UpdateAsync(mascota);
        return MapToDto(await _repo.GetWithFullDetailAsync(id) ?? mascota);
    }

    public async Task<bool> DeleteAsync(int id, string deletedBy)
    {
        if (!await _repo.ExistsAsync(id))
            throw new KeyNotFoundException($"Mascota con ID {id} no encontrada.");
        return await _repo.SoftDeleteAsync(id, deletedBy);
    }

    public async Task<string?> UpdateFotoAsync(int id, IFormFile foto, string updatedBy)
    {
        var mascota = await _repo.GetByIdAsync(id)
            ?? throw new KeyNotFoundException($"Mascota con ID {id} no encontrada.");

        // Validar tipo de archivo
        var allowedTypes = new[] { "image/jpeg", "image/jpg", "image/png", "image/webp" };
        if (!allowedTypes.Contains(foto.ContentType.ToLower()))
            throw new ArgumentException("Tipo de archivo no permitido. Use JPG, PNG o WebP.");

        if (foto.Length > 5 * 1024 * 1024) // 5MB
            throw new ArgumentException("El archivo no puede superar 5MB.");

        // Guardar foto
        var uploadsDir = Path.Combine(_env.WebRootPath, "uploads", "mascotas");
        Directory.CreateDirectory(uploadsDir);

        // Eliminar foto anterior
        if (!string.IsNullOrEmpty(mascota.FotoUrl))
        {
            var oldPath = Path.Combine(_env.WebRootPath, mascota.FotoUrl.TrimStart('/'));
            if (File.Exists(oldPath)) File.Delete(oldPath);
        }

        var ext = Path.GetExtension(foto.FileName).ToLower();
        var fileName = $"mascota_{id}_{Guid.NewGuid():N}{ext}";
        var filePath = Path.Combine(uploadsDir, fileName);

        using (var stream = new FileStream(filePath, FileMode.Create))
            await foto.CopyToAsync(stream);

        mascota.FotoUrl = $"/uploads/mascotas/{fileName}";
        mascota.UpdatedBy = updatedBy;
        await _repo.UpdateAsync(mascota);

        return mascota.FotoUrl;
    }

    // ─── Mappers ──────────────────────────────────────────────────────────────

    private static MascotaDto MapToDto(Mascota m) => new(
        m.Id, m.Nombre, m.Especie, m.Raza, m.Sexo,
        m.FechaNacimiento, m.EdadAnios, m.PesoActualKg,
        m.ColorPelaje, m.Esterilizado, m.Alergias,
        m.EnfermedadesCronicas, m.Observaciones, m.FotoUrl,
        m.IsActive, m.ClienteId,
        m.Cliente != null ? $"{m.Cliente.Nombre} {m.Cliente.Apellido}" : "",
        m.CreatedAt);

    private static MascotaListDto MapToListDto(Mascota m) => new(
        m.Id, m.Nombre, m.Especie, m.Raza, m.Sexo,
        m.EdadAnios, m.PesoActualKg, m.FotoUrl, m.IsActive,
        m.ClienteId,
        m.Cliente != null ? $"{m.Cliente.Nombre} {m.Cliente.Apellido}" : "");
}
