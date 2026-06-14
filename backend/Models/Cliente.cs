using System.ComponentModel.DataAnnotations;

namespace VetSphereAPI.Models;

/// <summary>
/// Propietario de mascotas / cliente de la clínica.
/// </summary>
public class Cliente : BaseEntity
{
    [Required, MaxLength(100)]
    public string Nombre { get; set; } = string.Empty;

    [Required, MaxLength(100)]
    public string Apellido { get; set; } = string.Empty;

    [Required, MaxLength(150)]
    public string Email { get; set; } = string.Empty;

    [MaxLength(20)]
    public string? Telefono { get; set; }

    [MaxLength(200)]
    public string? Direccion { get; set; }

    [MaxLength(100)]
    public string? Ciudad { get; set; }

    [MaxLength(20)]
    public string? DocumentoIdentidad { get; set; }

    public bool IsActive { get; set; } = true;

    [MaxLength(500)]
    public string? Notas { get; set; }

    /// <summary>Mascotas registradas por este cliente.</summary>
    public ICollection<Mascota> Mascotas { get; set; } = new List<Mascota>();
}
