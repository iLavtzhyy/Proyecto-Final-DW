using System.ComponentModel.DataAnnotations;

namespace VetSphereAPI.Models;

/// <summary>
/// Cita médica agendada en la clínica.
/// </summary>
public class Cita : BaseEntity
{
    [Required]
    public DateTime FechaHora { get; set; }

    [Required, MaxLength(50)]
    public string Estado { get; set; } = EstadoCita.Pendiente;

    [Required, MaxLength(100)]
    public string Motivo { get; set; } = string.Empty;

    [MaxLength(500)]
    public string? Observaciones { get; set; }

    public int DuracionMinutos { get; set; } = 30;

    /// <summary>FK a la mascota de la cita.</summary>
    public int MascotaId { get; set; }
    public Mascota Mascota { get; set; } = null!;

    /// <summary>FK al veterinario asignado.</summary>
    public int VeterinarioId { get; set; }
    public Usuario Veterinario { get; set; } = null!;

    /// <summary>Historial generado de esta cita (si ya se atendió).</summary>
    public HistorialMedico? HistorialMedico { get; set; }
}

/// <summary>Estados posibles de una cita.</summary>
public static class EstadoCita
{
    public const string Pendiente = "Pendiente";
    public const string Confirmada = "Confirmada";
    public const string EnConsulta = "EnConsulta";
    public const string Completada = "Completada";
    public const string Cancelada = "Cancelada";
    public const string NoShow = "NoShow";
}
