namespace VetSphereAPI.DTOs.Vacunas;

public record CreateVacunaDto(
    string Nombre,
    DateTime FechaAplicacion,
    DateTime? ProximaAplicacion,
    string? Laboratorio,
    string? NumeroLote,
    string? Observaciones,
    int MascotaId,
    int VeterinarioId
);

public record VacunaDto(
    int Id,
    string Nombre,
    DateTime FechaAplicacion,
    DateTime? ProximaAplicacion,
    string? Laboratorio,
    string? NumeroLote,
    string? Observaciones,
    int MascotaId,
    string NombreMascota,
    int VeterinarioId,
    string NombreVeterinario,
    bool Vencida
);
