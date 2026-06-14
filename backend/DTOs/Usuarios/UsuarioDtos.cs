namespace VetSphereAPI.DTOs.Usuarios;

public record UsuarioDto(
    int Id,
    string Nombre,
    string Apellido,
    string NombreCompleto,
    string Email,
    string Rol,
    string? Telefono,
    string? Especialidad,
    string? Biografia,
    string? FotoUrl,
    bool IsActive,
    DateTime? LastLogin,
    DateTime CreatedAt
);

public record UpdateUsuarioDto(
    string Nombre,
    string Apellido,
    string? Telefono,
    string? Especialidad,
    string? Biografia,
    bool IsActive
);

public record ChangePasswordDto(
    string CurrentPassword,
    string NewPassword,
    string ConfirmPassword
);

public record VeterinarioListDto(int Id, string NombreCompleto, string Email);
