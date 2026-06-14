using System.Net;
using System.Net.Mail;

namespace VetSphereAPI.Services;

public interface IEmailService
{
    Task SendTwoFactorCodeAsync(string toEmail, string toName, string code);
    Task SendPasswordResetCodeAsync(string toEmail, string toName, string code);
}

public class EmailService : IEmailService
{
    private readonly IConfiguration _config;
    private readonly ILogger<EmailService> _logger;

    public EmailService(IConfiguration config, ILogger<EmailService> logger)
    {
        _config = config;
        _logger = logger;
    }

    public async Task SendTwoFactorCodeAsync(string toEmail, string toName, string code)
    {
        await SendAsync(
            toEmail,
            toName,
            "Código de verificación VetSphere",
            BuildCodeHtml(
                "Verificación de acceso",
                "Usa este código para completar tu inicio de sesión. Expira en 10 minutos.",
                code,
                "#0369a1",
                "#e0f2fe"));
    }

    public async Task SendPasswordResetCodeAsync(string toEmail, string toName, string code)
    {
        await SendAsync(
            toEmail,
            toName,
            "Recuperación de contraseña VetSphere",
            BuildCodeHtml(
                "Recuperación de contraseña",
                "Usa este código para crear una nueva contraseña. Expira en 15 minutos.",
                code,
                "#7c3aed",
                "#ede9fe"));
    }

    private async Task SendAsync(string toEmail, string toName, string subject, string html)
    {
        var section = _config.GetSection("EmailSettings");
        var host = section["Host"];
        var username = section["Username"];
        var password = section["Password"];
        var fromEmail = section["FromEmail"] ?? username;
        var fromName = section["FromName"] ?? "VetSphere";
        var port = int.TryParse(section["Port"], out var parsedPort) ? parsedPort : 587;
        var enableSsl = bool.TryParse(section["EnableSsl"], out var ssl) ? ssl : true;

        if (string.IsNullOrWhiteSpace(host) ||
            string.IsNullOrWhiteSpace(username) ||
            string.IsNullOrWhiteSpace(password) ||
            string.IsNullOrWhiteSpace(fromEmail))
        {
            _logger.LogWarning("EmailSettings no está configurado. No se pudo enviar correo a {Email}.", toEmail);
            return;
        }

        using var client = new SmtpClient(host, port)
        {
            EnableSsl = enableSsl,
            Credentials = new NetworkCredential(username, password),
        };

        using var message = new MailMessage
        {
            From = new MailAddress(fromEmail, fromName),
            Subject = subject,
            IsBodyHtml = true,
            Body = html
        };

        message.To.Add(new MailAddress(toEmail, toName));
        await client.SendMailAsync(message);
        _logger.LogInformation("Correo enviado a {Email}: {Subject}", toEmail, subject);
    }

    private static string BuildCodeHtml(string title, string message, string code, string accent, string accentBg) => $"""
        <!doctype html>
        <html lang="es">
        <body style="margin:0;background:#f1f5f9;font-family:Segoe UI,Arial,sans-serif;color:#0f172a">
          <div style="max-width:520px;margin:32px auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:14px;overflow:hidden">
            <div style="background:#0f172a;padding:22px 26px;color:#fff">
              <h1 style="margin:0;font-size:22px">VetSphere</h1>
              <p style="margin:6px 0 0;color:#93c5fd;font-size:13px">{title}</p>
            </div>
            <div style="padding:26px">
              <p style="font-size:15px;margin:0 0 12px">Hola,</p>
              <p style="font-size:14px;line-height:1.6;color:#475569;margin:0 0 18px">{WebUtility.HtmlEncode(message)}</p>
              <div style="font-size:30px;font-weight:800;letter-spacing:8px;text-align:center;background:{accentBg};color:{accent};border-radius:12px;padding:18px;margin:18px 0">
                {code}
              </div>
              <p style="font-size:12px;color:#64748b;margin:18px 0 0">
                Si no solicitaste este acceso, ignora este mensaje.
              </p>
            </div>
          </div>
        </body>
        </html>
        """;
}
