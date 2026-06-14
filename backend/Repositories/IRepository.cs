using System.Linq.Expressions;
using VetSphereAPI.DTOs.Common;

namespace VetSphereAPI.Repositories;

/// <summary>
/// Interfaz genérica del patrón Repository con operaciones CRUD y paginación.
/// </summary>
public interface IRepository<T> where T : class
{
    Task<T?> GetByIdAsync(int id);
    Task<IEnumerable<T>> GetAllAsync();
    Task<PagedResponseDto<T>> GetPagedAsync(QueryParamsDto query, Expression<Func<T, bool>>? filter = null);
    Task<T> AddAsync(T entity);
    Task<T> UpdateAsync(T entity);
    Task<bool> SoftDeleteAsync(int id, string deletedBy);
    Task<bool> ExistsAsync(int id);
    Task<int> CountAsync(Expression<Func<T, bool>>? filter = null);
    IQueryable<T> Query();
}
