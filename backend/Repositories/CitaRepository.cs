using Microsoft.EntityFrameworkCore;
using VetSphereAPI.Data;
using VetSphereAPI.DTOs.Common;
using VetSphereAPI.Models;

namespace VetSphereAPI.Repositories;

public interface ICitaRepository : IRepository<Cita>
{
    Task<Cita?> GetWithDetailAsync(int id);
    Task<PagedResponseDto<Cita>> SearchAsync(QueryParamsDto query, DateTime? fecha = null, string? estado = null);
    Task<IEnumerable<Cita>> GetByRangoFechaAsync(DateTime inicio, DateTime fin);
    Task<IEnumerable<Cita>> GetProximasAsync(int cantidad = 5);
}

public class CitaRepository : Repository<Cita>, ICitaRepository
{
    public CitaRepository(VetSphereDbContext context) : base(context) { }

    public async Task<Cita?> GetWithDetailAsync(int id) =>
        await _dbSet
            .Include(c => c.Mascota).ThenInclude(m => m.Cliente)
            .Include(c => c.Veterinario)
            .FirstOrDefaultAsync(c => c.Id == id);

    public async Task<PagedResponseDto<Cita>> SearchAsync(
        QueryParamsDto query, DateTime? fecha = null, string? estado = null)
    {
        var q = _dbSet
            .Include(c => c.Mascota).ThenInclude(m => m.Cliente)
            .Include(c => c.Veterinario)
            .AsQueryable();

        if (fecha.HasValue)
            q = q.Where(c => c.FechaHora.Date == fecha.Value.Date);

        if (!string.IsNullOrWhiteSpace(estado))
            q = q.Where(c => c.Estado == estado);

        if (!string.IsNullOrWhiteSpace(query.Search))
        {
            var s = query.Search.ToLower();
            q = q.Where(c =>
                c.Mascota.Nombre.ToLower().Contains(s) ||
                c.Mascota.Cliente.Nombre.ToLower().Contains(s) ||
                c.Mascota.Cliente.Apellido.ToLower().Contains(s) ||
                c.Motivo.ToLower().Contains(s));
        }

        q = q.OrderBy(c => c.FechaHora);

        var total = await q.CountAsync();
        var totalPages = (int)Math.Ceiling(total / (double)query.PageSize);
        var items = await q
            .Skip((query.Page - 1) * query.PageSize)
            .Take(query.PageSize)
            .ToListAsync();

        return new PagedResponseDto<Cita>(
            items, total, totalPages, query.Page, query.PageSize,
            query.Page < totalPages, query.Page > 1);
    }

    public async Task<IEnumerable<Cita>> GetByRangoFechaAsync(DateTime inicio, DateTime fin) =>
        await _dbSet
            .Include(c => c.Mascota).ThenInclude(m => m.Cliente)
            .Include(c => c.Veterinario)
            .Where(c => c.FechaHora >= inicio && c.FechaHora <= fin)
            .OrderBy(c => c.FechaHora)
            .ToListAsync();

    public async Task<IEnumerable<Cita>> GetProximasAsync(int cantidad = 5) =>
        await _dbSet
            .Include(c => c.Mascota).ThenInclude(m => m.Cliente)
            .Include(c => c.Veterinario)
            .Where(c => c.FechaHora >= DateTime.UtcNow &&
                        c.Estado != EstadoCita.Cancelada &&
                        c.Estado != EstadoCita.Completada)
            .OrderBy(c => c.FechaHora)
            .Take(cantidad)
            .ToListAsync();
}
