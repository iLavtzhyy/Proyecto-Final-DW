using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using VetSphereAPI.DTOs.Auth;
using VetSphereAPI.Services;

namespace VetSphereAPI.Controllers;

[ApiController]
[Route("api/v1/auth")]
[Produces("application/json")]
public class AuthController : ControllerBase
{
    private readonly IAuthService _authService;
    private readonly ITwoFactorService _twoFactorService;
    private readonly ILogger<AuthController> _logger;

    public AuthController(
        IAuthService authService,
        ITwoFactorService twoFactorService,
        ILogger<AuthController> logger)
    {
        _authService = authService;
        _twoFactorService = twoFactorService;
        _logger = logger;
    }

    [HttpPost("login")]
    [AllowAnonymous]
    public async Task<IActionResult> Login([FromBody] LoginRequestDto dto)
    {
        var result = await _authService.LoginAsync(dto);
        await _twoFactorService.GenerateCodeAsync(result.Usuario.Id);
        _logger.LogInformation("Login step 1 OK. Código 2FA enviado a {Email}", result.Usuario.Email);

        return Ok(new
        {
            result.AccessToken,
            result.RefreshToken,
            result.ExpiresAt,
            result.Usuario
        });
    }

    [HttpPost("verify-2fa")]
    [AllowAnonymous]
    public async Task<IActionResult> Verify2FA([FromBody] Verify2FADto dto)
    {
        var valid = await _twoFactorService.ValidateCodeAsync(dto.UsuarioId, dto.Code);
        if (!valid) return BadRequest(new { message = "Código incorrecto o expirado." });
        return Ok(new { message = "Verificación exitosa.", verified = true });
    }

    [HttpPost("forgot-password")]
    [AllowAnonymous]
    public async Task<IActionResult> ForgotPassword([FromBody] ForgotPasswordDto dto)
    {
        await _authService.RequestPasswordResetAsync(dto);
        return Ok(new { message = "Si el correo existe, se enviará un código de recuperación." });
    }

    [HttpPost("reset-password")]
    [AllowAnonymous]
    public async Task<IActionResult> ResetPassword([FromBody] ResetPasswordDto dto)
    {
        await _authService.ResetPasswordAsync(dto);
        return Ok(new { message = "Contraseña restablecida correctamente." });
    }

    [HttpPost("register")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Register([FromBody] RegisterRequestDto dto)
    {
        var result = await _authService.RegisterAsync(dto);
        return CreatedAtAction(nameof(Login), result);
    }

    [HttpPost("request-access")]
    [AllowAnonymous]
    public IActionResult RequestAccess([FromBody] RequestAccessDto dto)
    {
        _logger.LogInformation(
            "Solicitud de acceso: {Nombre} {Apellido} <{Email}> - Rol: {Rol}",
            dto.Nombre, dto.Apellido, dto.Email, dto.Rol);
        return Ok(new { message = "Solicitud enviada. El administrador revisará tu solicitud pronto." });
    }

    [HttpPost("refresh")]
    [AllowAnonymous]
    public async Task<IActionResult> Refresh([FromBody] RefreshTokenRequestDto dto)
    {
        var result = await _authService.RefreshTokenAsync(dto);
        return Ok(result);
    }

    [HttpPost("logout")]
    [Authorize]
    public async Task<IActionResult> Logout([FromBody] RefreshTokenRequestDto dto)
    {
        await _authService.RevokeTokenAsync(dto.RefreshToken);
        return Ok(new { message = "Sesión cerrada." });
    }

    [HttpGet("me")]
    [Authorize]
    public IActionResult Me()
    {
        return Ok(new
        {
            userId = User.FindFirst("userId")?.Value,
            email = User.FindFirst(System.Security.Claims.ClaimTypes.Email)?.Value,
            rol = User.FindFirst(System.Security.Claims.ClaimTypes.Role)?.Value,
            nombre = User.FindFirst("nombre")?.Value,
        });
    }
}
