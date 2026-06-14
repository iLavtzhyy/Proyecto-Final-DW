namespace VetSphereAPI.DTOs.Auth;

// ─── Request DTOs ─────────────────────────────────────────────────────────────

public record LoginRequestDto(string Email, string Password);

public record RegisterRequestDto(
    string Nombre,
    string Apellido,
    string Email,
    string Password,
    string Rol,
    string? Telefono
);

public record RefreshTokenRequestDto(string RefreshToken);

// ─── Response DTOs ────────────────────────────────────────────────────────────

public record AuthResponseDto(
    string AccessToken,
    string RefreshToken,
    DateTime ExpiresAt,
    UsuarioTokenDto Usuario
);

public record UsuarioTokenDto(
    int Id,
    string Nombre,
    string Apellido,
    string Email,
    string Rol
);

public record Verify2FADto(int UsuarioId, string Code);

public record ForgotPasswordDto(string Email);

public record ResetPasswordDto(
    string Email,
    string Code,
    string NewPassword,
    string ConfirmPassword
);

public record RequestAccessDto(
    string Nombre,
    string Apellido,
    string Email,
    string Rol,
    string? Telefono,
    string? Mensaje
);
