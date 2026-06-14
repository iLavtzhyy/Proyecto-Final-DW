namespace VetSphereAPI.DTOs.Mascotas;

// ─── Request DTOs ─────────────────────────────────────────────────────────────

public record CreateMascotaDto(
    string Nombre,
    string Especie,
    string? Raza,
    string Sexo,
    DateTime? FechaNacimiento,
    decimal? PesoActualKg,
    string? ColorPelaje,
    bool Esterilizado,
    string? Alergias,
    string? EnfermedadesCronicas,
    string? Observaciones,
    int ClienteId
);

public record UpdateMascotaDto(
    string Nombre,
    string Especie,
    string? Raza,
    string Sexo,
    DateTime? FechaNacimiento,
    decimal? PesoActualKg,
    string? ColorPelaje,
    bool Esterilizado,
    string? Alergias,
    string? EnfermedadesCronicas,
    string? Observaciones,
    bool IsActive
);

// ─── Response DTOs ────────────────────────────────────────────────────────────

public record MascotaDto(
    int Id,
    string Nombre,
    string Especie,
    string? Raza,
    string Sexo,
    DateTime? FechaNacimiento,
    int? EdadAnios,
    decimal? PesoActualKg,
    string? ColorPelaje,
    bool Esterilizado,
    string? Alergias,
    string? EnfermedadesCronicas,
    string? Observaciones,
    string? FotoUrl,
    bool IsActive,
    int ClienteId,
    string NombreCliente,
    DateTime CreatedAt
);

public record MascotaListDto(
    int Id,
    string Nombre,
    string Especie,
    string? Raza,
    string Sexo,
    int? EdadAnios,
    decimal? PesoActualKg,
    string? FotoUrl,
    bool IsActive,
    int ClienteId,
    string NombreCliente
);

public record MascotaResumenDto(
    int Id,
    string Nombre,
    string Especie,
    string? Raza,
    string? FotoUrl
);
