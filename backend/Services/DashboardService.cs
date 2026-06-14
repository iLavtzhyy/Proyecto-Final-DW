using Microsoft.EntityFrameworkCore;
using VetSphereAPI.Data;
using VetSphereAPI.DTOs.Dashboard;
using VetSphereAPI.Models;

namespace VetSphereAPI.Services;

public interface IDashboardService
{
    Task<DashboardDto> GetDashboardAsync();
}

/// <summary>
/// Corregido: usa una sola operación await por consulta para evitar
/// "A second operation was started on this context instance" en EF Core.
/// </summary>
public class DashboardService : IDashboardService
{
    private readonly IDbContextFactory<VetSphereDbContext> _contextFactory;

    public DashboardService(IDbContextFactory<VetSphereDbContext> contextFactory)
    {
        _contextFactory = contextFactory;
    }

    public async Task<DashboardDto> GetDashboardAsync()
    {
        // Cada consulta usa su propio DbContext para evitar concurrencia
        using var db = await _contextFactory.CreateDbContextAsync();

        var hoy        = DateTime.UtcNow.Date;
        var inicioMes  = new DateTime(hoy.Year, hoy.Month, 1);
        var finMes     = inicioMes.AddMonths(1).AddDays(-1);
        var inicioSem  = hoy.AddDays(-6);

        // ─── KPIs (queries secuenciales con el mismo contexto) ────────────────
        var totalClientes    = await db.Clientes.CountAsync();
        var totalMascotas    = await db.Mascotas.CountAsync();
        var citasHoy         = await db.Citas.CountAsync(c => c.FechaHora.Date == hoy);
        var citasMes         = await db.Citas.CountAsync(c => c.FechaHora >= inicioMes && c.FechaHora <= finMes);
        var citasPendientes  = await db.Citas.CountAsync(c =>
            c.Estado == EstadoCita.Pendiente || c.Estado == EstadoCita.Confirmada);
        var citasCompletadas = await db.Citas.CountAsync(c => c.Estado == EstadoCita.Completada);
        var ingresosMes      = await db.HistorialesMedicos
            .Where(h => h.FechaConsulta >= inicioMes && h.FechaConsulta <= finMes && h.Costo.HasValue)
            .SumAsync(h => (decimal?)h.Costo) ?? 0m;

        // ─── Citas por día últimos 7 días ─────────────────────────────────────
        var citasSemanaRaw = await db.Citas
            .Where(c => c.FechaHora.Date >= inicioSem && c.FechaHora.Date <= hoy)
            .GroupBy(c => c.FechaHora.Date)
            .Select(g => new { Fecha = g.Key, Total = g.Count() })
            .ToListAsync();

        var citasPorSemana = Enumerable.Range(0, 7)
            .Select(i => hoy.AddDays(-6 + i))
            .Select(d => new CitasPorDiaDto(
                d.ToString("ddd dd/MM"),
                citasSemanaRaw.FirstOrDefault(c => c.Fecha == d)?.Total ?? 0))
            .ToList();

        // ─── Mascotas por especie ─────────────────────────────────────────────
        var mascotasPorEspecieRaw = await db.Mascotas
            .GroupBy(m => m.Especie)
            .Select(g => new { Especie = g.Key, Total = g.Count() })
            .OrderByDescending(x => x.Total)
            .ToListAsync();

        var mascotasPorEspecie = mascotasPorEspecieRaw
            .Select(x => new MascotasPorEspecieDto(x.Especie, x.Total))
            .ToList();

        // ─── Próximas citas ───────────────────────────────────────────────────
        var proximasCitas = await db.Citas
            .Include(c => c.Mascota).ThenInclude(m => m.Cliente)
            .Include(c => c.Veterinario)
            .Where(c => c.FechaHora >= DateTime.UtcNow &&
                        c.Estado != EstadoCita.Cancelada &&
                        c.Estado != EstadoCita.Completada)
            .OrderBy(c => c.FechaHora)
            .Take(5)
            .Select(c => new ProximaCitaDto(
                c.Id,
                c.FechaHora,
                c.Mascota.Nombre,
                c.Mascota.Especie,
                c.Mascota.Cliente != null
                    ? $"{c.Mascota.Cliente.Nombre} {c.Mascota.Cliente.Apellido}"
                    : "",
                c.Veterinario != null
                    ? $"{c.Veterinario.Nombre} {c.Veterinario.Apellido}"
                    : "",
                c.Estado,
                c.Motivo))
            .ToListAsync();

        return new DashboardDto(
            TotalClientes:    totalClientes,
            TotalMascotas:    totalMascotas,
            TotalCitasHoy:    citasHoy,
            TotalCitasMes:    citasMes,
            CitasPendientes:  citasPendientes,
            CitasCompletadas: citasCompletadas,
            IngresosMes:      ingresosMes,
            CitasPorSemana:   citasPorSemana,
            MascotasPorEspecie: mascotasPorEspecie,
            ProximasCitas:    proximasCitas);
    }
}
