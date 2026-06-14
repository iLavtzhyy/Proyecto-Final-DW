using System.ComponentModel.DataAnnotations;

namespace VetSphereAPI.Models;

/// <summary>
/// Mascota registrada en la clínica veterinaria.
/// </summary>
public class Mascota : BaseEntity
{
    [Required, MaxLength(100)]
    public string Nombre { get; set; } = string.Empty;

    [Required, MaxLength(50)]
    public string Especie { get; set; } = string.Empty; // Perro, Gato, Ave, etc.

    [MaxLength(100)]
    public string? Raza { get; set; }

    [Required, MaxLength(10)]
    public string Sexo { get; set; } = string.Empty; // Macho / Hembra

    public DateTime? FechaNacimiento { get; set; }

    /// <summary>Edad calculada en años aproximados.</summary>
    public int? EdadAnios => FechaNacimiento.HasValue
        ? (int)((DateTime.Today - FechaNacimiento.Value).TotalDays / 365.25)
        : null;

    public decimal? PesoActualKg { get; set; }

    [MaxLength(50)]
    public string? ColorPelaje { get; set; }

    public bool Esterilizado { get; set; } = false;

    [MaxLength(500)]
    public string? Alergias { get; set; }

    [MaxLength(500)]
    public string? EnfermedadesCronicas { get; set; }

    [MaxLength(500)]
    public string? Observaciones { get; set; }

    /// <summary>Ruta relativa a la foto de la mascota.</summary>
    [MaxLength(300)]
    public string? FotoUrl { get; set; }

    public bool IsActive { get; set; } = true;

    /// <summary>FK al propietario/cliente.</summary>
    public int ClienteId { get; set; }
    public Cliente Cliente { get; set; } = null!;

    // Relaciones
    public ICollection<Cita> Citas { get; set; } = new List<Cita>();
    public ICollection<HistorialMedico> HistorialesMedicos { get; set; } = new List<HistorialMedico>();
    public ICollection<Vacuna> Vacunas { get; set; } = new List<Vacuna>();
    public ICollection<RegistroPeso> RegistrosPeso { get; set; } = new List<RegistroPeso>();
}
