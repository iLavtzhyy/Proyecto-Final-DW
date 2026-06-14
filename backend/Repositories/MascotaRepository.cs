using Microsoft.EntityFrameworkCore;
using VetSphereAPI.Data;
using VetSphereAPI.DTOs.Common;
using VetSphereAPI.Models;

namespace VetSphereAPI.Repositories;

public interface IMascotaRepository : IRepository<Mascota>
{
    Task<Mascota?> GetWithFullDetailAsync(int id);
    Task<PagedResponseDto<Mascota>> SearchAsync(QueryParamsDto query, int? clienteId = null);
    Task<IEnumerable<Mascota>> GetByClienteAsync(int clienteId);
}

public class MascotaRepository : Repository<Mascota>, IMascotaRepository
{
    public MascotaRepository(VetSphereDbContext context) : base(context) { }

    public async Task<Mascota?> GetWithFullDetailAsync(int id) =>
        await _dbSet
            .Include(m => m.Cliente)
            .Include(m => m.Vacunas.Where(v => !v.IsDeleted))
                .ThenInclude(v => v.Veterinario)
            .Include(m => m.HistorialesMedicos.Where(h => !h.IsDeleted))
                .ThenInclude(h => h.Veterinario)
            .Include(m => m.RegistrosPeso)
            .FirstOrDefaultAsync(m => m.Id == id);

    public async Task<PagedResponseDto<Mascota>> SearchAsync(QueryParamsDto query, int? clienteId = null)
    {
        var q = _dbSet.Include(m => m.Cliente).AsQueryable();

        if (clienteId.HasValue)
            q = q.Where(m => m.ClienteId == clienteId.Value);

        if (!string.IsNullOrWhiteSpace(query.Search))
        {
            var search = query.Search.ToLower();
            q = q.Where(m =>
                m.Nombre.ToLower().Contains(search) ||
                (m.Raza != null && m.Raza.ToLower().Contains(search)) ||
                m.Especie.ToLower().Contains(search) ||
                m.Cliente.Nombre.ToLower().Contains(search) ||
                m.Cliente.Apellido.ToLower().Contains(search));
        }

        q = query.SortBy?.ToLower() switch
        {
            "nombre" => query.SortOrder == "desc"
                ? q.OrderByDescending(m => m.Nombre)
                : q.OrderBy(m => m.Nombre),
            "especie" => query.SortOrder == "desc"
                ? q.OrderByDescending(m => m.Especie)
                : q.OrderBy(m => m.Especie),
            _ => q.OrderBy(m => m.Nombre)
        };

        var total = await q.CountAsync();
        var totalPages = (int)Math.Ceiling(total / (double)query.PageSize);
        var items = await q
            .Skip((query.Page - 1) * query.PageSize)
            .Take(query.PageSize)
            .ToListAsync();

        return new PagedResponseDto<Mascota>(
            items, total, totalPages, query.Page, query.PageSize,
            query.Page < totalPages, query.Page > 1);
    }

    public async Task<IEnumerable<Mascota>> GetByClienteAsync(int clienteId) =>
        await _dbSet.Where(m => m.ClienteId == clienteId).ToListAsync();
}
