using System.ComponentModel.DataAnnotations;

namespace VetSphereAPI.Models;

/// <summary>
/// Registro de vacuna aplicada a una mascota.
/// </summary>
public class Vacuna : BaseEntity
{
    [Required, MaxLength(150)]
    public string Nombre { get; set; } = string.Empty;

    [Required]
    public DateTime FechaAplicacion { get; set; }

    public DateTime? ProximaAplicacion { get; set; }

    [MaxLength(100)]
    public string? Laboratorio { get; set; }

    [MaxLength(100)]
    public string? NumeroLote { get; set; }

    [MaxLength(500)]
    public string? Observaciones { get; set; }

    /// <summary>FK a la mascota.</summary>
    public int MascotaId { get; set; }
    public Mascota Mascota { get; set; } = null!;

    /// <summary>FK al veterinario que aplicó.</summary>
    public int VeterinarioId { get; set; }
    public Usuario Veterinario { get; set; } = null!;
}
