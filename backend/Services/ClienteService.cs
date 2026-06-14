using VetSphereAPI.DTOs.Clientes;
using VetSphereAPI.DTOs.Common;
using VetSphereAPI.Models;
using VetSphereAPI.Repositories;

namespace VetSphereAPI.Services;

public interface IClienteService
{
    Task<PagedResponseDto<ClienteListDto>> GetAllAsync(QueryParamsDto query);
    Task<ClienteDto> GetByIdAsync(int id);
    Task<ClienteDto> CreateAsync(CreateClienteDto dto, string createdBy);
    Task<ClienteDto> UpdateAsync(int id, UpdateClienteDto dto, string updatedBy);
    Task<bool> DeleteAsync(int id, string deletedBy);
}

public class ClienteService : IClienteService
{
    private readonly IClienteRepository _repo;
    private readonly ILogger<ClienteService> _logger;

    public ClienteService(IClienteRepository repo, ILogger<ClienteService> logger)
    {
        _repo   = repo;
        _logger = logger;
    }

    public async Task<PagedResponseDto<ClienteListDto>> GetAllAsync(QueryParamsDto query)
    {
        var paged = await _repo.SearchAsync(query);
        var dtos  = paged.Data.Select(MapToListDto);

        return new PagedResponseDto<ClienteListDto>(
            dtos, paged.TotalItems, paged.TotalPages,
            paged.CurrentPage, paged.PageSize,
            paged.HasNextPage, paged.HasPreviousPage);
    }

    public async Task<ClienteDto> GetByIdAsync(int id)
    {
        var cliente = await _repo.GetWithMascotasAsync(id)
            ?? throw new KeyNotFoundException($"Cliente con ID {id} no encontrado.");
        return MapToDto(cliente);
    }

    public async Task<ClienteDto> CreateAsync(CreateClienteDto dto, string createdBy)
    {
        var existente = await _repo.GetByEmailAsync(dto.Email);
        if (existente != null)
            throw new InvalidOperationException($"Ya existe un cliente con el email '{dto.Email}'.");

        var cliente = new Cliente
        {
            Nombre              = dto.Nombre,
            Apellido            = dto.Apellido,
            Email               = dto.Email.ToLower().Trim(),
            Telefono            = dto.Telefono,
            Direccion           = dto.Direccion,
            Ciudad              = dto.Ciudad,
            DocumentoIdentidad  = dto.DocumentoIdentidad,
            Notas               = dto.Notas,
            IsActive            = true,
            CreatedBy           = createdBy
        };

        await _repo.AddAsync(cliente);
        _logger.LogInformation("Cliente creado: {Nombre} por {CreatedBy}",
            $"{cliente.Nombre} {cliente.Apellido}", createdBy);

        return MapToDto(cliente);
    }

    public async Task<ClienteDto> UpdateAsync(int id, UpdateClienteDto dto, string updatedBy)
    {
        var cliente = await _repo.GetByIdAsync(id)
            ?? throw new KeyNotFoundException($"Cliente con ID {id} no encontrado.");

        if (!cliente.Email.Equals(dto.Email, StringComparison.OrdinalIgnoreCase))
        {
            var existente = await _repo.GetByEmailAsync(dto.Email);
            if (existente != null && existente.Id != id)
                throw new InvalidOperationException($"El email '{dto.Email}' ya está en uso.");
        }

        cliente.Nombre             = dto.Nombre;
        cliente.Apellido           = dto.Apellido;
        cliente.Email              = dto.Email.ToLower().Trim();
        cliente.Telefono           = dto.Telefono;
        cliente.Direccion          = dto.Direccion;
        cliente.Ciudad             = dto.Ciudad;
        cliente.DocumentoIdentidad = dto.DocumentoIdentidad;
        cliente.Notas              = dto.Notas;
        cliente.IsActive           = dto.IsActive;
        cliente.UpdatedBy          = updatedBy;

        await _repo.UpdateAsync(cliente);
        return MapToDto(cliente);
    }

    public async Task<bool> DeleteAsync(int id, string deletedBy)
    {
        if (!await _repo.ExistsAsync(id))
            throw new KeyNotFoundException($"Cliente con ID {id} no encontrado.");
        return await _repo.SoftDeleteAsync(id, deletedBy);
    }

    // ─── Mappers manuales (sin AutoMapper) ───────────────────────────────────

    private static ClienteDto MapToDto(Cliente c) => new(
        c.Id,
        c.Nombre,
        c.Apellido,
        $"{c.Nombre} {c.Apellido}",
        c.Email,
        c.Telefono,
        c.Direccion,
        c.Ciudad,
        c.DocumentoIdentidad,
        c.Notas,
        c.IsActive,
        c.Mascotas?.Count(m => !m.IsDeleted) ?? 0,
        c.CreatedAt);

    private static ClienteListDto MapToListDto(Cliente c) => new(
        c.Id,
        $"{c.Nombre} {c.Apellido}",
        c.Email,
        c.Telefono,
        c.Ciudad,
        c.Mascotas?.Count(m => !m.IsDeleted) ?? 0,
        c.IsActive,
        c.CreatedAt);
}
