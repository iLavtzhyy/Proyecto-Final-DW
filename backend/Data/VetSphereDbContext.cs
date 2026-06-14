using Microsoft.EntityFrameworkCore;
using VetSphereAPI.Models;

namespace VetSphereAPI.Data;

/// <summary>
/// Contexto principal de la base de datos VetSphere.
/// Implementa soft delete global y auditoría automática.
/// </summary>
public class VetSphereDbContext : DbContext
{
    public VetSphereDbContext(DbContextOptions<VetSphereDbContext> options) : base(options) { }

    // ─── DbSets ──────────────────────────────────────────────────────────────
    public DbSet<Usuario> Usuarios => Set<Usuario>();
    public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();
    public DbSet<Cliente> Clientes => Set<Cliente>();
    public DbSet<Mascota> Mascotas => Set<Mascota>();
    public DbSet<Cita> Citas => Set<Cita>();
    public DbSet<HistorialMedico> HistorialesMedicos => Set<HistorialMedico>();
    public DbSet<Vacuna> Vacunas => Set<Vacuna>();
    public DbSet<RegistroPeso> RegistrosPeso => Set<RegistroPeso>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // ── Aplicar configuraciones individuales ──────────────────────────────
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(VetSphereDbContext).Assembly);

        // ── Soft Delete: Filtro global para todas las entidades BaseEntity ─────
        foreach (var entityType in modelBuilder.Model.GetEntityTypes())
        {
            if (typeof(BaseEntity).IsAssignableFrom(entityType.ClrType))
            {
                // Añadir índice de soft delete
                entityType.AddIndex(
                    entityType.FindProperty(nameof(BaseEntity.IsDeleted))!);

                // Configurar filtro global
                var method = typeof(VetSphereDbContext)
                    .GetMethod(nameof(SetSoftDeleteFilter),
                        System.Reflection.BindingFlags.NonPublic | System.Reflection.BindingFlags.Static)!
                    .MakeGenericMethod(entityType.ClrType);
                method.Invoke(null, new object[] { modelBuilder });
            }
        }

        // ── Usuario ──────────────────────────────────────────────────────────
        modelBuilder.Entity<Usuario>(e =>
        {
            e.HasIndex(u => u.Email).IsUnique();
            e.Property(u => u.Rol).HasMaxLength(20).HasDefaultValue(RolesUsuario.Recepcion);
        });

        // ── RefreshToken ──────────────────────────────────────────────────────
        modelBuilder.Entity<RefreshToken>(e =>
        {
            e.HasIndex(r => r.Token).IsUnique();
            e.HasQueryFilter(r => !r.Usuario.IsDeleted);
            e.HasOne(r => r.Usuario)
             .WithMany(u => u.RefreshTokens)
             .HasForeignKey(r => r.UsuarioId)
             .OnDelete(DeleteBehavior.Cascade);
        });

        // ── Cliente ───────────────────────────────────────────────────────────
        modelBuilder.Entity<Cliente>(e =>
        {
            e.HasIndex(c => c.Email);
            e.HasIndex(c => c.DocumentoIdentidad);
        });

        // ── Mascota ───────────────────────────────────────────────────────────
        modelBuilder.Entity<Mascota>(e =>
        {
            e.HasOne(m => m.Cliente)
             .WithMany(c => c.Mascotas)
             .HasForeignKey(m => m.ClienteId)
             .OnDelete(DeleteBehavior.Restrict);

            e.Property(m => m.PesoActualKg).HasColumnType("decimal(6,2)");
        });

        // ── Cita ──────────────────────────────────────────────────────────────
        modelBuilder.Entity<Cita>(e =>
        {
            e.HasOne(c => c.Mascota)
             .WithMany(m => m.Citas)
             .HasForeignKey(c => c.MascotaId)
             .OnDelete(DeleteBehavior.Restrict);

            e.HasOne(c => c.Veterinario)
             .WithMany()
             .HasForeignKey(c => c.VeterinarioId)
             .OnDelete(DeleteBehavior.Restrict);

            e.HasIndex(c => c.FechaHora);
            e.HasIndex(c => c.Estado);
        });

        // ── HistorialMedico ───────────────────────────────────────────────────
        modelBuilder.Entity<HistorialMedico>(e =>
        {
            e.HasOne(h => h.Mascota)
             .WithMany(m => m.HistorialesMedicos)
             .HasForeignKey(h => h.MascotaId)
             .OnDelete(DeleteBehavior.Restrict);

            e.HasOne(h => h.Veterinario)
             .WithMany()
             .HasForeignKey(h => h.VeterinarioId)
             .OnDelete(DeleteBehavior.Restrict);

            e.HasOne(h => h.Cita)
             .WithOne(c => c.HistorialMedico)
             .HasForeignKey<HistorialMedico>(h => h.CitaId)
             .OnDelete(DeleteBehavior.SetNull);

            e.Property(h => h.PesoEnConsultaKg).HasColumnType("decimal(6,2)");
            e.Property(h => h.Temperatura).HasColumnType("decimal(4,1)");
            e.Property(h => h.Costo).HasColumnType("decimal(10,2)");
        });

        // ── Vacuna ────────────────────────────────────────────────────────────
        modelBuilder.Entity<Vacuna>(e =>
        {
            e.HasOne(v => v.Mascota)
             .WithMany(m => m.Vacunas)
             .HasForeignKey(v => v.MascotaId)
             .OnDelete(DeleteBehavior.Restrict);

            e.HasOne(v => v.Veterinario)
             .WithMany()
             .HasForeignKey(v => v.VeterinarioId)
             .OnDelete(DeleteBehavior.Restrict);
        });

        // ── RegistroPeso ──────────────────────────────────────────────────────
        modelBuilder.Entity<RegistroPeso>(e =>
        {
            e.HasOne(r => r.Mascota)
             .WithMany(m => m.RegistrosPeso)
             .HasForeignKey(r => r.MascotaId)
             .OnDelete(DeleteBehavior.Cascade);

            e.Property(r => r.PesoKg).HasColumnType("decimal(6,2)");
        });
    }

    /// <summary>Aplica filtro de soft delete globalmente.</summary>
    private static void SetSoftDeleteFilter<T>(ModelBuilder modelBuilder) where T : BaseEntity
    {
        modelBuilder.Entity<T>().HasQueryFilter(e => !e.IsDeleted);
    }

    /// <summary>
    /// Sobrescribe SaveChanges para actualizar campos de auditoría automáticamente.
    /// </summary>
    public override Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        UpdateAuditFields();
        return base.SaveChangesAsync(cancellationToken);
    }

    public override int SaveChanges()
    {
        UpdateAuditFields();
        return base.SaveChanges();
    }

    private void UpdateAuditFields()
    {
        var entries = ChangeTracker.Entries<BaseEntity>();
        var now = DateTime.UtcNow;

        foreach (var entry in entries)
        {
            switch (entry.State)
            {
                case EntityState.Added:
                    entry.Entity.CreatedAt = now;
                    break;
                case EntityState.Modified:
                    entry.Entity.UpdatedAt = now;
                    break;
            }
        }
    }
}
