using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using VetSphereAPI.DTOs.Citas;
using VetSphereAPI.DTOs.Common;
using VetSphereAPI.Services;

namespace VetSphereAPI.Controllers;

[ApiController]
[Route("api/v1/citas")]
[Authorize]
[Produces("application/json")]
public class CitasController : ControllerBase
{
    private readonly ICitaService _service;

    public CitasController(ICitaService service) => _service = service;

    private string CurrentUser => User.FindFirst("userId")?.Value ?? "Sistema";

    /// <summary>Listar citas con filtros opcionales.</summary>
    [HttpGet]
    [ProducesResponseType(typeof(PagedResponseDto<CitaListDto>), 200)]
    public async Task<IActionResult> GetAll(
        [FromQuery] QueryParamsDto query,
        [FromQuery] DateTime? fecha = null,
        [FromQuery] string? estado = null)
    {
        var result = await _service.GetAllAsync(query, fecha, estado);
        return Ok(result);
    }

    /// <summary>Obtener citas en un rango de fechas (para calendario).</summary>
    [HttpGet("calendario")]
    [ProducesResponseType(typeof(IEnumerable<CitaDto>), 200)]
    public async Task<IActionResult> GetCalendario(
        [FromQuery] DateTime inicio,
        [FromQuery] DateTime fin)
    {
        var result = await _service.GetByRangoAsync(inicio, fin);
        return Ok(result);
    }

    /// <summary>Obtener cita por ID.</summary>
    [HttpGet("{id:int}")]
    [ProducesResponseType(typeof(CitaDto), 200)]
    [ProducesResponseType(404)]
    public async Task<IActionResult> GetById(int id)
    {
        var result = await _service.GetByIdAsync(id);
        return Ok(result);
    }

    /// <summary>Crear nueva cita.</summary>
    [HttpPost]
    [ProducesResponseType(typeof(CitaDto), 201)]
    public async Task<IActionResult> Create([FromBody] CreateCitaDto dto)
    {
        var result = await _service.CreateAsync(dto, CurrentUser);
        return CreatedAtAction(nameof(GetById), new { id = result.Id }, result);
    }

    /// <summary>Actualizar cita.</summary>
    [HttpPut("{id:int}")]
    [ProducesResponseType(typeof(CitaDto), 200)]
    public async Task<IActionResult> Update(int id, [FromBody] UpdateCitaDto dto)
    {
        var result = await _service.UpdateAsync(id, dto, CurrentUser);
        return Ok(result);
    }

    /// <summary>Cambiar estado de la cita.</summary>
    [HttpPatch("{id:int}/estado")]
    [ProducesResponseType(typeof(CitaDto), 200)]
    public async Task<IActionResult> CambiarEstado(int id, [FromBody] CambiarEstadoRequest req)
    {
        var result = await _service.CambiarEstadoAsync(id, req.Estado, CurrentUser);
        return Ok(result);
    }

    /// <summary>Cancelar/eliminar cita.</summary>
    [HttpDelete("{id:int}")]
    [ProducesResponseType(204)]
    public async Task<IActionResult> Delete(int id)
    {
        await _service.DeleteAsync(id, CurrentUser);
        return NoContent();
    }
}

public record CambiarEstadoRequest(string Estado);
