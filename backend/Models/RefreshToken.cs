using System.ComponentModel.DataAnnotations;

namespace VetSphereAPI.Models;

/// <summary>
/// Token de refresco para renovar el JWT sin requerir nuevo login.
/// </summary>
public class RefreshToken
{
    public int Id { get; set; }

    [Required]
    public string Token { get; set; } = string.Empty;

    public DateTime ExpiresAt { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public bool IsRevoked { get; set; } = false;

    public DateTime? RevokedAt { get; set; }

    /// <summary>FK al usuario propietario.</summary>
    public int UsuarioId { get; set; }
    public Usuario Usuario { get; set; } = null!;

    public bool IsExpired => DateTime.UtcNow >= ExpiresAt;
    public bool IsActive => !IsRevoked && !IsExpired;
}
