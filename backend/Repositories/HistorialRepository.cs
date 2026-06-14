using Microsoft.EntityFrameworkCore;
using VetSphereAPI.Data;
using VetSphereAPI.DTOs.Common;
using VetSphereAPI.Models;

namespace VetSphereAPI.Repositories;

public interface IHistorialRepository : IRepository<HistorialMedico>
{
    Task<IEnumerable<HistorialMedico>> GetByMascotaAsync(int mascotaId);
    Task<PagedResponseDto<HistorialMedico>> GetPagedByMascotaAsync(int mascotaId, QueryParamsDto query);
}

public class HistorialRepository : Repository<HistorialMedico>, IHistorialRepository
{
    public HistorialRepository(VetSphereDbContext context) : base(context) { }

    public async Task<IEnumerable<HistorialMedico>> GetByMascotaAsync(int mascotaId) =>
        await _dbSet
            .Include(h => h.Veterinario)
            .Where(h => h.MascotaId == mascotaId)
            .OrderByDescending(h => h.FechaConsulta)
            .ToListAsync();

    public async Task<PagedResponseDto<HistorialMedico>> GetPagedByMascotaAsync(
        int mascotaId, QueryParamsDto query)
    {
        var q = _dbSet
            .Include(h => h.Veterinario)
            .Where(h => h.MascotaId == mascotaId)
            .OrderByDescending(h => h.FechaConsulta);

        var total = await q.CountAsync();
        var totalPages = (int)Math.Ceiling(total / (double)query.PageSize);
        var items = await q
            .Skip((query.Page - 1) * query.PageSize)
            .Take(query.PageSize)
            .ToListAsync();

        return new PagedResponseDto<HistorialMedico>(
            items, total, totalPages, query.Page, query.PageSize,
            query.Page < totalPages, query.Page > 1);
    }
}
