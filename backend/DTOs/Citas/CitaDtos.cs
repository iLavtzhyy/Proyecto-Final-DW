namespace VetSphereAPI.DTOs.Citas;

// ─── Request DTOs ─────────────────────────────────────────────────────────────

public record CreateCitaDto(
    DateTime FechaHora,
    string Motivo,
    string? Observaciones,
    int DuracionMinutos,
    int MascotaId,
    int VeterinarioId
);

public record UpdateCitaDto(
    DateTime FechaHora,
    string Estado,
    string Motivo,
    string? Observaciones,
    int DuracionMinutos,
    int VeterinarioId
);

// ─── Response DTOs ────────────────────────────────────────────────────────────

public record CitaDto(
    int Id,
    DateTime FechaHora,
    string Estado,
    string Motivo,
    string? Observaciones,
    int DuracionMinutos,
    int MascotaId,
    string NombreMascota,
    string EspecieMascota,
    int ClienteId,
    string NombreCliente,
    int VeterinarioId,
    string NombreVeterinario,
    DateTime CreatedAt
);

public record CitaListDto(
    int Id,
    DateTime FechaHora,
    string Estado,
    string Motivo,
    int DuracionMinutos,
    string NombreMascota,
    string EspecieMascota,
    string NombreCliente,
    string NombreVeterinario
);
