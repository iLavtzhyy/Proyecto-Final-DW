using Microsoft.EntityFrameworkCore;
using System.Net.Mail;
using VetSphereAPI.Data;
using VetSphereAPI.DTOs.Auth;
using VetSphereAPI.Models;
using VetSphereAPI.Repositories;

namespace VetSphereAPI.Services;

public interface IAuthService
{
    Task<AuthResponseDto> LoginAsync(LoginRequestDto dto);
    Task<AuthResponseDto> RegisterAsync(RegisterRequestDto dto);
    Task<AuthResponseDto> RefreshTokenAsync(RefreshTokenRequestDto dto);
    Task<bool> RevokeTokenAsync(string refreshToken);
    Task RequestPasswordResetAsync(ForgotPasswordDto dto);
    Task ResetPasswordAsync(ResetPasswordDto dto);
}

public class AuthService : IAuthService
{
    private readonly IUsuarioRepository _usuarioRepo;
    private readonly IJwtService _jwtService;
    private readonly VetSphereDbContext _context;
    private readonly IConfiguration _config;
    private readonly IEmailService _emailService;
    private readonly ILogger<AuthService> _logger;
    private static readonly Dictionary<string, (string Code, DateTime Expires)> PasswordResetCodes = new();

    public AuthService(
        IUsuarioRepository usuarioRepo,
        IJwtService jwtService,
        VetSphereDbContext context,
        IConfiguration config,
        IEmailService emailService,
        ILogger<AuthService> logger)
    {
        _usuarioRepo = usuarioRepo;
        _jwtService = jwtService;
        _context = context;
        _config = config;
        _emailService = emailService;
        _logger = logger;
    }

    public async Task<AuthResponseDto> LoginAsync(LoginRequestDto dto)
    {
        var usuario = await _usuarioRepo.GetByEmailAsync(dto.Email)
            ?? throw new UnauthorizedAccessException("Credenciales inválidas.");

        if (!usuario.IsActive)
            throw new UnauthorizedAccessException("Usuario inactivo. Contacte al administrador.");

        if (!BCrypt.Net.BCrypt.Verify(dto.Password, usuario.PasswordHash))
            throw new UnauthorizedAccessException("Credenciales inválidas.");

        // Actualizar último login
        usuario.LastLogin = DateTime.UtcNow;
        await _usuarioRepo.UpdateAsync(usuario);

        return await BuildAuthResponseAsync(usuario);
    }

    public async Task<AuthResponseDto> RegisterAsync(RegisterRequestDto dto)
    {
        var exists = await _usuarioRepo.GetByEmailAsync(dto.Email);
        if (exists != null)
            throw new InvalidOperationException("El email ya está registrado.");

        // Validar rol
        var rolesValidos = new[] { RolesUsuario.Admin, RolesUsuario.Veterinario, RolesUsuario.Recepcion };
        if (!rolesValidos.Contains(dto.Rol))
            throw new ArgumentException($"Rol inválido. Roles permitidos: {string.Join(", ", rolesValidos)}");

        var usuario = new Usuario
        {
            Nombre = dto.Nombre,
            Apellido = dto.Apellido,
            Email = dto.Email.ToLower().Trim(),
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.Password),
            Rol = dto.Rol,
            Telefono = dto.Telefono,
            IsActive = true,
            CreatedBy = "System"
        };

        await _usuarioRepo.AddAsync(usuario);
        _logger.LogInformation("Nuevo usuario registrado: {Email} con rol {Rol}", usuario.Email, usuario.Rol);

        return await BuildAuthResponseAsync(usuario);
    }

    public async Task<AuthResponseDto> RefreshTokenAsync(RefreshTokenRequestDto dto)
    {
        var refreshTokenEntity = await _context.RefreshTokens
            .Include(r => r.Usuario)
            .FirstOrDefaultAsync(r => r.Token == dto.RefreshToken)
            ?? throw new UnauthorizedAccessException("Refresh token inválido.");

        if (!refreshTokenEntity.IsActive)
            throw new UnauthorizedAccessException("Refresh token expirado o revocado.");

        if (!refreshTokenEntity.Usuario.IsActive)
            throw new UnauthorizedAccessException("Usuario inactivo.");

        // Revocar el token actual y generar uno nuevo
        refreshTokenEntity.IsRevoked = true;
        refreshTokenEntity.RevokedAt = DateTime.UtcNow;
        _context.RefreshTokens.Update(refreshTokenEntity);
        await _context.SaveChangesAsync();

        return await BuildAuthResponseAsync(refreshTokenEntity.Usuario);
    }

    public async Task<bool> RevokeTokenAsync(string refreshToken)
    {
        var token = await _context.RefreshTokens
            .FirstOrDefaultAsync(r => r.Token == refreshToken);

        if (token == null || !token.IsActive) return false;

        token.IsRevoked = true;
        token.RevokedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();
        return true;
    }

    public async Task RequestPasswordResetAsync(ForgotPasswordDto dto)
    {
        var email = dto.Email.ToLower().Trim();
        if (!MailAddress.TryCreate(email, out _))
            throw new ArgumentException("Ingresa un correo valido.");

        var usuario = await _usuarioRepo.GetByEmailAsync(email);

        if (usuario is null || !usuario.IsActive)
        {
            _logger.LogWarning("Solicitud de recuperación para email no disponible: {Email}", email);
            throw new KeyNotFoundException("Correo no registrado.");
        }

        var code = Random.Shared.Next(0, 1_000_000).ToString("D6");
        PasswordResetCodes[email] = (code, DateTime.UtcNow.AddMinutes(15));

        await _emailService.SendPasswordResetCodeAsync(
            usuario.Email,
            $"{usuario.Nombre} {usuario.Apellido}".Trim(),
            code);
    }

    public async Task ResetPasswordAsync(ResetPasswordDto dto)
    {
        if (dto.NewPassword != dto.ConfirmPassword)
            throw new ArgumentException("Las contraseñas no coinciden.");

        if (dto.NewPassword.Length < 8 ||
            !dto.NewPassword.Any(char.IsUpper) ||
            !dto.NewPassword.Any(char.IsDigit) ||
            !dto.NewPassword.Any(ch => "!@#$%^&*".Contains(ch)))
            throw new ArgumentException("La nueva contraseña debe tener 8 caracteres, una mayúscula, un número y un carácter especial.");

        var email = dto.Email.ToLower().Trim();
        if (!PasswordResetCodes.TryGetValue(email, out var entry) || DateTime.UtcNow > entry.Expires)
            throw new UnauthorizedAccessException("Código de recuperación incorrecto o expirado.");

        if (entry.Code != dto.Code.Trim())
            throw new UnauthorizedAccessException("Código de recuperación incorrecto o expirado.");

        var usuario = await _usuarioRepo.GetByEmailAsync(email)
            ?? throw new UnauthorizedAccessException("Código de recuperación incorrecto o expirado.");

        usuario.PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.NewPassword);
        usuario.UpdatedBy = "PasswordReset";
        await _usuarioRepo.UpdateAsync(usuario);

        PasswordResetCodes.Remove(email);
        _logger.LogInformation("Contraseña restablecida para {Email}", email);
    }

    // ─── Private Helpers ──────────────────────────────────────────────────────

    private async Task<AuthResponseDto> BuildAuthResponseAsync(Usuario usuario)
    {
        var accessToken = _jwtService.GenerateAccessToken(usuario);
        var refreshTokenValue = _jwtService.GenerateRefreshToken();
        var expDays = int.Parse(_config["JwtSettings:RefreshTokenExpirationDays"] ?? "7");
        var expMinutes = int.Parse(_config["JwtSettings:AccessTokenExpirationMinutes"] ?? "60");

        var refreshTokenEntity = new RefreshToken
        {
            Token = refreshTokenValue,
            UsuarioId = usuario.Id,
            ExpiresAt = DateTime.UtcNow.AddDays(expDays),
            CreatedAt = DateTime.UtcNow
        };

        await _context.RefreshTokens.AddAsync(refreshTokenEntity);
        await _context.SaveChangesAsync();

        return new AuthResponseDto(
            AccessToken: accessToken,
            RefreshToken: refreshTokenValue,
            ExpiresAt: DateTime.UtcNow.AddMinutes(expMinutes),
            Usuario: new UsuarioTokenDto(
                usuario.Id,
                usuario.Nombre,
                usuario.Apellido,
                usuario.Email,
                usuario.Rol)
        );
    }
}
