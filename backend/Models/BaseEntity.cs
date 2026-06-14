namespace VetSphereAPI.Models;

/// <summary>
/// Entidad base con campos de auditoría y soft delete para todas las entidades del sistema.
/// </summary>
public abstract class BaseEntity
{
    public int Id { get; set; }

    /// <summary>Fecha de creación del registro.</summary>
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    /// <summary>Fecha de última modificación.</summary>
    public DateTime? UpdatedAt { get; set; }

    /// <summary>Usuario que creó el registro.</summary>
    public string? CreatedBy { get; set; }

    /// <summary>Usuario que modificó el registro.</summary>
    public string? UpdatedBy { get; set; }

    /// <summary>Soft Delete: indica si el registro está eliminado lógicamente.</summary>
    public bool IsDeleted { get; set; } = false;

    /// <summary>Fecha de eliminación lógica.</summary>
    public DateTime? DeletedAt { get; set; }
}
