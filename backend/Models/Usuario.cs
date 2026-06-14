using System.ComponentModel.DataAnnotations;

namespace VetSphereAPI.Models;

/// <summary>
/// Modelo de Usuario del sistema con soporte para roles y refresh tokens.
/// </summary>
public class Usuario : BaseEntity
{
    [Required, MaxLength(100)]
    public string Nombre { get; set; } = string.Empty;

    [Required, MaxLength(100)]
    public string Apellido { get; set; } = string.Empty;

    [Required, MaxLength(150)]
    public string Email { get; set; } = string.Empty;

    [Required]
    public string PasswordHash { get; set; } = string.Empty;

    [Required, MaxLength(20)]
    public string Rol { get; set; } = RolesUsuario.Recepcion;

    [MaxLength(20)]
    public string? Telefono { get; set; }

    [MaxLength(120)]
    public string? Especialidad { get; set; }

    [MaxLength(1000)]
    public string? Biografia { get; set; }

    [MaxLength(300)]
    public string? FotoUrl { get; set; }

    public bool IsActive { get; set; } = true;

    public DateTime? LastLogin { get; set; }

    /// <summary>Tokens de refresco activos del usuario.</summary>
    public ICollection<RefreshToken> RefreshTokens { get; set; } = new List<RefreshToken>();
}

/// <summary>Constantes de roles disponibles en el sistema.</summary>
public static class RolesUsuario
{
    public const string Admin = "Admin";
    public const string Veterinario = "Veterinario";
    public const string Recepcion = "Recepcion";
}
