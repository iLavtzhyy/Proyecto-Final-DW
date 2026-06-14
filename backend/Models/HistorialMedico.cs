using System.ComponentModel.DataAnnotations;

namespace VetSphereAPI.Models;

/// <summary>
/// Registro de una consulta médica veterinaria.
/// </summary>
public class HistorialMedico : BaseEntity
{
    [Required]
    public DateTime FechaConsulta { get; set; } = DateTime.UtcNow;

    [Required, MaxLength(500)]
    public string Diagnostico { get; set; } = string.Empty;

    [MaxLength(1000)]
    public string? Tratamiento { get; set; }

    [MaxLength(1000)]
    public string? Medicamentos { get; set; }

    [MaxLength(1000)]
    public string? Observaciones { get; set; }

    public decimal? PesoEnConsultaKg { get; set; }

    public decimal? Temperatura { get; set; }

    [MaxLength(100)]
    public string? TipoConsulta { get; set; } // Rutina, Emergencia, Control, Cirugía

    public decimal? Costo { get; set; }

    /// <summary>FK a la mascota.</summary>
    public int MascotaId { get; set; }
    public Mascota Mascota { get; set; } = null!;

    /// <summary>FK al veterinario que atendió.</summary>
    public int VeterinarioId { get; set; }
    public Usuario Veterinario { get; set; } = null!;

    /// <summary>FK opcional a la cita que generó este historial.</summary>
    public int? CitaId { get; set; }
    public Cita? Cita { get; set; }
}
