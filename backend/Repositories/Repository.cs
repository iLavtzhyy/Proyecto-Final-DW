using System.Linq.Expressions;
using Microsoft.EntityFrameworkCore;
using VetSphereAPI.Data;
using VetSphereAPI.DTOs.Common;
using VetSphereAPI.Models;

namespace VetSphereAPI.Repositories;

/// <summary>
/// Implementación base del repositorio genérico con EF Core.
/// </summary>
public class Repository<T> : IRepository<T> where T : BaseEntity
{
    protected readonly VetSphereDbContext _context;
    protected readonly DbSet<T> _dbSet;

    public Repository(VetSphereDbContext context)
    {
        _context = context;
        _dbSet = context.Set<T>();
    }

    public virtual async Task<T?> GetByIdAsync(int id) =>
        await _dbSet.FirstOrDefaultAsync(e => e.Id == id);

    public virtual async Task<IEnumerable<T>> GetAllAsync() =>
        await _dbSet.ToListAsync();

    public virtual async Task<PagedResponseDto<T>> GetPagedAsync(
        QueryParamsDto query,
        Expression<Func<T, bool>>? filter = null)
    {
        var q = _dbSet.AsQueryable();
        if (filter != null) q = q.Where(filter);

        var total = await q.CountAsync();
        var totalPages = (int)Math.Ceiling(total / (double)query.PageSize);
        var items = await q
            .Skip((query.Page - 1) * query.PageSize)
            .Take(query.PageSize)
            .ToListAsync();

        return new PagedResponseDto<T>(
            items, total, totalPages, query.Page, query.PageSize,
            query.Page < totalPages, query.Page > 1);
    }

    public virtual async Task<T> AddAsync(T entity)
    {
        await _dbSet.AddAsync(entity);
        await _context.SaveChangesAsync();
        return entity;
    }

    public virtual async Task<T> UpdateAsync(T entity)
    {
        _dbSet.Update(entity);
        await _context.SaveChangesAsync();
        return entity;
    }

    public virtual async Task<bool> SoftDeleteAsync(int id, string deletedBy)
    {
        var entity = await GetByIdAsync(id);
        if (entity == null) return false;

        entity.IsDeleted = true;
        entity.DeletedAt = DateTime.UtcNow;
        entity.UpdatedBy = deletedBy;

        await _context.SaveChangesAsync();
        return true;
    }

    public virtual async Task<bool> ExistsAsync(int id) =>
        await _dbSet.AnyAsync(e => e.Id == id);

    public virtual async Task<int> CountAsync(Expression<Func<T, bool>>? filter = null)
    {
        var q = _dbSet.AsQueryable();
        return filter != null ? await q.CountAsync(filter) : await q.CountAsync();
    }

    public virtual IQueryable<T> Query() => _dbSet.AsQueryable();
}
