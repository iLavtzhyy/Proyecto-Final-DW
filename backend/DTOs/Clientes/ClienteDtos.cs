namespace VetSphereAPI.DTOs.Clientes;

// ─── Request DTOs ─────────────────────────────────────────────────────────────

public record CreateClienteDto(
    string Nombre,
    string Apellido,
    string Email,
    string? Telefono,
    string? Direccion,
    string? Ciudad,
    string? DocumentoIdentidad,
    string? Notas
);

public record UpdateClienteDto(
    string Nombre,
    string Apellido,
    string Email,
    string? Telefono,
    string? Direccion,
    string? Ciudad,
    string? DocumentoIdentidad,
    string? Notas,
    bool IsActive
);

// ─── Response DTOs ────────────────────────────────────────────────────────────

public record ClienteDto(
    int Id,
    string Nombre,
    string Apellido,
    string NombreCompleto,
    string Email,
    string? Telefono,
    string? Direccion,
    string? Ciudad,
    string? DocumentoIdentidad,
    string? Notas,
    bool IsActive,
    int TotalMascotas,
    DateTime CreatedAt
);

public record ClienteListDto(
    int Id,
    string NombreCompleto,
    string Email,
    string? Telefono,
    string? Ciudad,
    int TotalMascotas,
    bool IsActive,
    DateTime CreatedAt
);
