namespace VetSphereAPI.Models;

/// <summary>
/// Historial de pesos de una mascota para seguimiento nutricional.
/// </summary>
public class RegistroPeso : BaseEntity
{
    public decimal PesoKg { get; set; }

    public DateTime FechaRegistro { get; set; } = DateTime.UtcNow;

    public string? Observaciones { get; set; }

    /// <summary>FK a la mascota.</summary>
    public int MascotaId { get; set; }
    public Mascota Mascota { get; set; } = null!;
}
