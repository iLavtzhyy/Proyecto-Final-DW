using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using VetSphereAPI.DTOs.Common;
using VetSphereAPI.DTOs.Historial;
using VetSphereAPI.Services;

namespace VetSphereAPI.Controllers;

[ApiController]
[Route("api/v1/historial")]
[Authorize]
[Produces("application/json")]
public class HistorialController : ControllerBase
{
    private readonly IHistorialService _service;

    public HistorialController(IHistorialService service) => _service = service;

    private string CurrentUser => User.FindFirst("userId")?.Value ?? "Sistema";

    /// <summary>Obtener historial médico completo de una mascota.</summary>
    [HttpGet("mascota/{mascotaId:int}")]
    [ProducesResponseType(typeof(IEnumerable<HistorialDto>), 200)]
    public async Task<IActionResult> GetByMascota(int mascotaId)
    {
        var result = await _service.GetByMascotaAsync(mascotaId);
        return Ok(result);
    }

    /// <summary>Obtener historial paginado de una mascota.</summary>
    [HttpGet("mascota/{mascotaId:int}/paginado")]
    [ProducesResponseType(typeof(PagedResponseDto<HistorialDto>), 200)]
    public async Task<IActionResult> GetPagedByMascota(int mascotaId, [FromQuery] QueryParamsDto query)
    {
        var result = await _service.GetPagedByMascotaAsync(mascotaId, query);
        return Ok(result);
    }

    /// <summary>Obtener consulta por ID.</summary>
    [HttpGet("{id:int}")]
    [ProducesResponseType(typeof(HistorialDto), 200)]
    public async Task<IActionResult> GetById(int id)
    {
        var result = await _service.GetByIdAsync(id);
        return Ok(result);
    }

    /// <summary>Registrar nueva consulta médica.</summary>
    [HttpPost]
    [Authorize(Roles = "Admin,Veterinario")]
    [ProducesResponseType(typeof(HistorialDto), 201)]
    public async Task<IActionResult> Create([FromBody] CreateHistorialDto dto)
    {
        var result = await _service.CreateAsync(dto, CurrentUser);
        return CreatedAtAction(nameof(GetById), new { id = result.Id }, result);
    }

    /// <summary>Actualizar consulta médica.</summary>
    [HttpPut("{id:int}")]
    [Authorize(Roles = "Admin,Veterinario")]
    [ProducesResponseType(typeof(HistorialDto), 200)]
    public async Task<IActionResult> Update(int id, [FromBody] UpdateHistorialDto dto)
    {
        var result = await _service.UpdateAsync(id, dto, CurrentUser);
        return Ok(result);
    }

    /// <summary>Eliminar registro histórico.</summary>
    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    [ProducesResponseType(204)]
    public async Task<IActionResult> Delete(int id)
    {
        await _service.DeleteAsync(id, CurrentUser);
        return NoContent();
    }
}
