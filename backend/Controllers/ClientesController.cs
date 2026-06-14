using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using VetSphereAPI.DTOs.Clientes;
using VetSphereAPI.DTOs.Common;
using VetSphereAPI.Services;

namespace VetSphereAPI.Controllers;

[ApiController]
[Route("api/v1/clientes")]
[Authorize]
[Produces("application/json")]
public class ClientesController : ControllerBase
{
    private readonly IClienteService _service;

    public ClientesController(IClienteService service) => _service = service;

    private string CurrentUser => User.FindFirst("userId")?.Value ?? "Sistema";

    /// <summary>Obtener todos los clientes con búsqueda y paginación.</summary>
    [HttpGet]
    [ProducesResponseType(typeof(PagedResponseDto<ClienteListDto>), 200)]
    public async Task<IActionResult> GetAll([FromQuery] QueryParamsDto query)
    {
        var result = await _service.GetAllAsync(query);
        return Ok(result);
    }

    /// <summary>Obtener cliente por ID con sus mascotas.</summary>
    [HttpGet("{id:int}")]
    [ProducesResponseType(typeof(ClienteDto), 200)]
    [ProducesResponseType(404)]
    public async Task<IActionResult> GetById(int id)
    {
        var result = await _service.GetByIdAsync(id);
        return Ok(result);
    }

    /// <summary>Crear nuevo cliente.</summary>
    [HttpPost]
    [ProducesResponseType(typeof(ClienteDto), 201)]
    [ProducesResponseType(400)]
    public async Task<IActionResult> Create([FromBody] CreateClienteDto dto)
    {
        var result = await _service.CreateAsync(dto, CurrentUser);
        return CreatedAtAction(nameof(GetById), new { id = result.Id }, result);
    }

    /// <summary>Actualizar cliente.</summary>
    [HttpPut("{id:int}")]
    [ProducesResponseType(typeof(ClienteDto), 200)]
    [ProducesResponseType(404)]
    public async Task<IActionResult> Update(int id, [FromBody] UpdateClienteDto dto)
    {
        var result = await _service.UpdateAsync(id, dto, CurrentUser);
        return Ok(result);
    }

    /// <summary>Eliminar cliente (soft delete).</summary>
    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    [ProducesResponseType(204)]
    [ProducesResponseType(404)]
    public async Task<IActionResult> Delete(int id)
    {
        await _service.DeleteAsync(id, CurrentUser);
        return NoContent();
    }
}
