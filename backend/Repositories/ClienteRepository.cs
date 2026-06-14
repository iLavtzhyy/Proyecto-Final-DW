using Microsoft.EntityFrameworkCore;
using VetSphereAPI.Data;
using VetSphereAPI.DTOs.Common;
using VetSphereAPI.Models;

namespace VetSphereAPI.Repositories;

public interface IClienteRepository : IRepository<Cliente>
{
    Task<Cliente?> GetByEmailAsync(string email);
    Task<Cliente?> GetWithMascotasAsync(int id);
    Task<PagedResponseDto<Cliente>> SearchAsync(QueryParamsDto query);
}

public class ClienteRepository : Repository<Cliente>, IClienteRepository
{
    public ClienteRepository(VetSphereDbContext context) : base(context) { }

    public async Task<Cliente?> GetByEmailAsync(string email) =>
        await _dbSet.FirstOrDefaultAsync(c => c.Email.ToLower() == email.ToLower());

    public async Task<Cliente?> GetWithMascotasAsync(int id) =>
        await _dbSet
            .Include(c => c.Mascotas.Where(m => !m.IsDeleted))
            .FirstOrDefaultAsync(c => c.Id == id);

    public async Task<PagedResponseDto<Cliente>> SearchAsync(QueryParamsDto query)
    {
        var q = _dbSet.AsQueryable();

        if (!string.IsNullOrWhiteSpace(query.Search))
        {
            var search = query.Search.ToLower();
            q = q.Where(c =>
                c.Nombre.ToLower().Contains(search) ||
                c.Apellido.ToLower().Contains(search) ||
                c.Email.ToLower().Contains(search) ||
                (c.DocumentoIdentidad != null && c.DocumentoIdentidad.Contains(search)));
        }

        // Sort
        q = query.SortBy?.ToLower() switch
        {
            "nombre" => query.SortOrder == "desc"
                ? q.OrderByDescending(c => c.Nombre)
                : q.OrderBy(c => c.Nombre),
            "createdat" => query.SortOrder == "desc"
                ? q.OrderByDescending(c => c.CreatedAt)
                : q.OrderBy(c => c.CreatedAt),
            _ => q.OrderBy(c => c.Apellido)
        };

        var total = await q.CountAsync();
        var totalPages = (int)Math.Ceiling(total / (double)query.PageSize);
        var items = await q
            .Include(c => c.Mascotas)
            .Skip((query.Page - 1) * query.PageSize)
            .Take(query.PageSize)
            .ToListAsync();

        return new PagedResponseDto<Cliente>(
            items, total, totalPages, query.Page, query.PageSize,
            query.Page < totalPages, query.Page > 1);
    }
}
