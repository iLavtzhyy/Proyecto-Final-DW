using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using VetSphereAPI.Data;
using VetSphereAPI.DTOs.Usuarios;
using VetSphereAPI.Models;
using VetSphereAPI.Repositories;

namespace VetSphereAPI.Controllers;

[ApiController]
[Route("api/v1/usuarios")]
[Authorize]
[Produces("application/json")]
public class UsuariosController : ControllerBase
{
    private readonly IUsuarioRepository _repo;
    private readonly VetSphereDbContext _context;

    public UsuariosController(IUsuarioRepository repo, VetSphereDbContext context)
    {
        _repo = repo;
        _context = context;
    }

    private string CurrentUser => User.FindFirst("userId")?.Value ?? "Sistema";
    private int CurrentUserId => int.Parse(User.FindFirst("userId")?.Value ?? "0");

    [HttpGet("me")]
    public async Task<IActionResult> GetMe()
    {
        var usuario = await _repo.GetByIdAsync(CurrentUserId)
            ?? throw new KeyNotFoundException("Usuario no encontrado.");
        return Ok(MapToDto(usuario));
    }

    [HttpPut("me")]
    public async Task<IActionResult> UpdateMe([FromBody] UpdateUsuarioDto dto)
    {
        var usuario = await _repo.GetByIdAsync(CurrentUserId)
            ?? throw new KeyNotFoundException("Usuario no encontrado.");

        usuario.Nombre = dto.Nombre;
        usuario.Apellido = dto.Apellido;
        usuario.Telefono = dto.Telefono;
        usuario.Especialidad = dto.Especialidad;
        usuario.Biografia = dto.Biografia;
        usuario.UpdatedBy = CurrentUser;

        await _repo.UpdateAsync(usuario);
        return Ok(MapToDto(usuario));
    }

    [HttpPost("me/foto")]
    [RequestSizeLimit(5_000_000)]
    public async Task<IActionResult> UploadMyPhoto(IFormFile foto)
    {
        if (foto.Length == 0)
            return BadRequest(new { message = "Archivo vacío." });

        var allowed = new[] { ".jpg", ".jpeg", ".png", ".webp" };
        var ext = Path.GetExtension(foto.FileName).ToLowerInvariant();
        if (!allowed.Contains(ext))
            return BadRequest(new { message = "Formato no permitido. Use JPG, PNG o WEBP." });

        var usuario = await _repo.GetByIdAsync(CurrentUserId)
            ?? throw new KeyNotFoundException("Usuario no encontrado.");

        var root = Path.Combine(Directory.GetCurrentDirectory(), "wwwroot", "uploads", "perfiles");
        Directory.CreateDirectory(root);

        var fileName = $"usuario-{usuario.Id}-{Guid.NewGuid():N}{ext}";
        var path = Path.Combine(root, fileName);
        await using (var stream = System.IO.File.Create(path))
        {
            await foto.CopyToAsync(stream);
        }

        usuario.FotoUrl = $"/uploads/perfiles/{fileName}";
        usuario.UpdatedBy = CurrentUser;
        await _repo.UpdateAsync(usuario);

        return Ok(new { fotoUrl = usuario.FotoUrl, usuario = MapToDto(usuario) });
    }

    /// <summary>Listar todos los usuarios (solo Admin).</summary>
    [HttpGet]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> GetAll()
    {
        var usuarios = await _repo.GetAllAsync();
        var dtos = usuarios.Select(MapToDto);
        return Ok(dtos);
    }

    /// <summary>Obtener lista de veterinarios activos.</summary>
    [HttpGet("veterinarios")]
    public async Task<IActionResult> GetVeterinarios()
    {
        var vets = await _repo.GetByRolAsync(RolesUsuario.Veterinario);
        var dtos = vets.Select(v => new VeterinarioListDto(
            v.Id, $"Dr/a. {v.Nombre} {v.Apellido}", v.Email));
        return Ok(dtos);
    }

    /// <summary>Obtener usuario por ID.</summary>
    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(int id)
    {
        var usuario = await _repo.GetByIdAsync(id)
            ?? throw new KeyNotFoundException($"Usuario {id} no encontrado.");
        return Ok(MapToDto(usuario));
    }

    /// <summary>Actualizar perfil propio.</summary>
    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, [FromBody] UpdateUsuarioDto dto)
    {
        // Solo Admin puede modificar otros usuarios
        var requesterId = int.Parse(User.FindFirst("userId")?.Value ?? "0");
        var requesterRol = User.FindFirst(System.Security.Claims.ClaimTypes.Role)?.Value;

        if (requesterId != id && requesterRol != RolesUsuario.Admin)
            return Forbid();

        var usuario = await _repo.GetByIdAsync(id)
            ?? throw new KeyNotFoundException("Usuario no encontrado.");

        usuario.Nombre = dto.Nombre;
        usuario.Apellido = dto.Apellido;
        usuario.Telefono = dto.Telefono;
        usuario.Especialidad = dto.Especialidad;
        usuario.Biografia = dto.Biografia;
        usuario.IsActive = dto.IsActive;
        usuario.UpdatedBy = CurrentUser;

        await _repo.UpdateAsync(usuario);
        return Ok(MapToDto(usuario));
    }

    /// <summary>Cambiar contraseña propia.</summary>
    [HttpPatch("{id:int}/password")]
    public async Task<IActionResult> ChangePassword(int id, [FromBody] ChangePasswordDto dto)
    {
        var requesterId = int.Parse(User.FindFirst("userId")?.Value ?? "0");
        if (requesterId != id) return Forbid();

        if (dto.NewPassword != dto.ConfirmPassword)
            return BadRequest(new { message = "Las contraseñas no coinciden." });

        var usuario = await _repo.GetByIdAsync(id)
            ?? throw new KeyNotFoundException("Usuario no encontrado.");

        if (!BCrypt.Net.BCrypt.Verify(dto.CurrentPassword, usuario.PasswordHash))
            return BadRequest(new { message = "Contraseña actual incorrecta." });

        usuario.PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.NewPassword);
        usuario.UpdatedBy = CurrentUser;
        await _repo.UpdateAsync(usuario);

        return Ok(new { message = "Contraseña actualizada exitosamente." });
    }

    private static UsuarioDto MapToDto(Usuario u) => new(
        u.Id, u.Nombre, u.Apellido, $"{u.Nombre} {u.Apellido}",
        u.Email, u.Rol, u.Telefono, u.Especialidad, u.Biografia, u.FotoUrl,
        u.IsActive, u.LastLogin, u.CreatedAt);
}
