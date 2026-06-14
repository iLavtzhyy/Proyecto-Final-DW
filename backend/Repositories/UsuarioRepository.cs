using Microsoft.EntityFrameworkCore;
using VetSphereAPI.Data;
using VetSphereAPI.Models;

namespace VetSphereAPI.Repositories;

public interface IUsuarioRepository : IRepository<Usuario>
{
    Task<Usuario?> GetByEmailAsync(string email);
    Task<Usuario?> GetWithRefreshTokensAsync(int id);
    Task<IEnumerable<Usuario>> GetByRolAsync(string rol);
}

public class UsuarioRepository : Repository<Usuario>, IUsuarioRepository
{
    public UsuarioRepository(VetSphereDbContext context) : base(context) { }

    public async Task<Usuario?> GetByEmailAsync(string email) =>
        await _dbSet.FirstOrDefaultAsync(u => u.Email.ToLower() == email.ToLower());

    public async Task<Usuario?> GetWithRefreshTokensAsync(int id) =>
        await _dbSet
            .Include(u => u.RefreshTokens)
            .FirstOrDefaultAsync(u => u.Id == id);

    public async Task<IEnumerable<Usuario>> GetByRolAsync(string rol) =>
        await _dbSet.Where(u => u.Rol == rol && u.IsActive).ToListAsync();
}
