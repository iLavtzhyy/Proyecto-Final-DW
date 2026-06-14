using System.Security.Cryptography;
using VetSphereAPI.Data;

namespace VetSphereAPI.Services;

public interface ITwoFactorService
{
    Task<string> GenerateCodeAsync(int usuarioId);
    Task<bool> ValidateCodeAsync(int usuarioId, string code);
}

public class TwoFactorService : ITwoFactorService
{
    private readonly VetSphereDbContext _context;
    private readonly IEmailService _emailService;
    private readonly ILogger<TwoFactorService> _logger;
    private static readonly Dictionary<int, (string Code, DateTime Expires)> Codes = new();

    public TwoFactorService(
        VetSphereDbContext context,
        IEmailService emailService,
        ILogger<TwoFactorService> logger)
    {
        _context = context;
        _emailService = emailService;
        _logger = logger;
    }

    public async Task<string> GenerateCodeAsync(int usuarioId)
    {
        var bytes = new byte[4];
        RandomNumberGenerator.Fill(bytes);
        var number = Math.Abs(BitConverter.ToInt32(bytes)) % 1_000_000;
        var code = number.ToString("D6");

        Codes[usuarioId] = (code, DateTime.UtcNow.AddMinutes(10));

        var usuario = await _context.Usuarios.FindAsync(usuarioId);
        if (usuario is not null)
        {
            await _emailService.SendTwoFactorCodeAsync(
                usuario.Email,
                $"{usuario.Nombre} {usuario.Apellido}".Trim(),
                code);
        }

        _logger.LogInformation("Código 2FA generado para {Email} (expira en 10 min)", usuario?.Email ?? "?");
        return code;
    }

    public Task<bool> ValidateCodeAsync(int usuarioId, string code)
    {
        if (!Codes.TryGetValue(usuarioId, out var entry))
            return Task.FromResult(false);

        if (DateTime.UtcNow > entry.Expires)
        {
            Codes.Remove(usuarioId);
            return Task.FromResult(false);
        }

        var valid = entry.Code == code.Trim();
        if (valid) Codes.Remove(usuarioId);
        return Task.FromResult(valid);
    }
}
