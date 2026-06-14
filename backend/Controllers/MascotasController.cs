using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using VetSphereAPI.DTOs.Common;
using VetSphereAPI.DTOs.Mascotas;
using VetSphereAPI.Services;

namespace VetSphereAPI.Controllers;

[ApiController]
[Route("api/v1/mascotas")]
[Authorize]
[Produces("application/json")]
public class MascotasController : ControllerBase
{
    private readonly IMascotaService _service;

    public MascotasController(IMascotaService service) => _service = service;

    private string CurrentUser => User.FindFirst("userId")?.Value ?? "Sistema";

    /// <summary>Listar mascotas con filtros y paginación.</summary>
    [HttpGet]
    [ProducesResponseType(typeof(PagedResponseDto<MascotaListDto>), 200)]
    public async Task<IActionResult> GetAll(
        [FromQuery] QueryParamsDto query,
        [FromQuery] int? clienteId = null)
    {
        var result = await _service.GetAllAsync(query, clienteId);
        return Ok(result);
    }

    /// <summary>Obtener mascota por ID con historial completo.</summary>
    [HttpGet("{id:int}")]
    [ProducesResponseType(typeof(MascotaDto), 200)]
    [ProducesResponseType(404)]
    public async Task<IActionResult> GetById(int id)
    {
        var result = await _service.GetByIdAsync(id);
        return Ok(result);
    }

    /// <summary>Crear nueva mascota.</summary>
    [HttpPost]
    [ProducesResponseType(typeof(MascotaDto), 201)]
    public async Task<IActionResult> Create([FromBody] CreateMascotaDto dto)
    {
        var result = await _service.CreateAsync(dto, CurrentUser);
        return CreatedAtAction(nameof(GetById), new { id = result.Id }, result);
    }

    /// <summary>Actualizar mascota.</summary>
    [HttpPut("{id:int}")]
    [ProducesResponseType(typeof(MascotaDto), 200)]
    public async Task<IActionResult> Update(int id, [FromBody] UpdateMascotaDto dto)
    {
        var result = await _service.UpdateAsync(id, dto, CurrentUser);
        return Ok(result);
    }

    /// <summary>Subir/actualizar foto de la mascota.</summary>
    [HttpPost("{id:int}/foto")]
    [ProducesResponseType(200)]
    public async Task<IActionResult> UploadFoto(int id, IFormFile foto)
    {
        var url = await _service.UpdateFotoAsync(id, foto, CurrentUser);
        return Ok(new { fotoUrl = url });
    }

    /// <summary>Eliminar mascota (soft delete).</summary>
    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin,Veterinario")]
    [ProducesResponseType(204)]
    public async Task<IActionResult> Delete(int id)
    {
        await _service.DeleteAsync(id, CurrentUser);
        return NoContent();
    }
}
