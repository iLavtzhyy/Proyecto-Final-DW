namespace VetSphereAPI.DTOs.Historial;

public record CreateHistorialDto(
    DateTime FechaConsulta,
    string Diagnostico,
    string? Tratamiento,
    string? Medicamentos,
    string? Observaciones,
    decimal? PesoEnConsultaKg,
    decimal? Temperatura,
    string? TipoConsulta,
    decimal? Costo,
    int MascotaId,
    int VeterinarioId,
    int? CitaId
);

public record UpdateHistorialDto(
    string Diagnostico,
    string? Tratamiento,
    string? Medicamentos,
    string? Observaciones,
    decimal? PesoEnConsultaKg,
    decimal? Temperatura,
    string? TipoConsulta,
    decimal? Costo
);

public record HistorialDto(
    int Id,
    DateTime FechaConsulta,
    string Diagnostico,
    string? Tratamiento,
    string? Medicamentos,
    string? Observaciones,
    decimal? PesoEnConsultaKg,
    decimal? Temperatura,
    string? TipoConsulta,
    decimal? Costo,
    int MascotaId,
    string NombreMascota,
    int VeterinarioId,
    string NombreVeterinario,
    int? CitaId,
    DateTime CreatedAt
);
