namespace VetSphereAPI.DTOs.Dashboard;

public record DashboardDto(
    int TotalClientes,
    int TotalMascotas,
    int TotalCitasHoy,
    int TotalCitasMes,
    int CitasPendientes,
    int CitasCompletadas,
    decimal IngresosMes,
    IEnumerable<CitasPorDiaDto> CitasPorSemana,
    IEnumerable<MascotasPorEspecieDto> MascotasPorEspecie,
    IEnumerable<ProximaCitaDto> ProximasCitas
);

public record CitasPorDiaDto(string Dia, int Total);
public record MascotasPorEspecieDto(string Especie, int Total);
public record ProximaCitaDto(
    int Id,
    DateTime FechaHora,
    string NombreMascota,
    string EspecieMascota,
    string NombreCliente,
    string NombreVeterinario,
    string Estado,
    string Motivo
);
