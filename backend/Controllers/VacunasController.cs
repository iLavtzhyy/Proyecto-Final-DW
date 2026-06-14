using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using VetSphereAPI.DTOs.Dashboard;
using VetSphereAPI.DTOs.Vacunas;
using VetSphereAPI.Services;

namespace VetSphereAPI.Controllers;

[ApiController]
[Route("api/v1/vacunas")]
[Authorize]
[Produces("application/json")]
public class VacunasController : ControllerBase
{
    private readonly IVacunaService _service;

    public VacunasController(IVacunaService service) => _service = service;

    private string CurrentUser => User.FindFirst("userId")?.Value ?? "Sistema";

    /// <summary>Obtener vacunas de una mascota.</summary>
    [HttpGet("mascota/{mascotaId:int}")]
    public async Task<IActionResult> GetByMascota(int mascotaId)
    {
        var result = await _service.GetByMascotaAsync(mascotaId);
        return Ok(result);
    }

    /// <summary>Registrar vacuna.</summary>
    [HttpPost]
    [Authorize(Roles = "Admin,Veterinario")]
    public async Task<IActionResult> Create([FromBody] CreateVacunaDto dto)
    {
        var result = await _service.CreateAsync(dto, CurrentUser);
        return Created("", result);
    }

    /// <summary>Eliminar registro de vacuna.</summary>
    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Delete(int id)
    {
        await _service.DeleteAsync(id, CurrentUser);
        return NoContent();
    }
}

// ─── Dashboard ────────────────────────────────────────────────────────────────

[ApiController]
[Route("api/v1/dashboard")]
[Authorize]
[Produces("application/json")]
public class DashboardController : ControllerBase
{
    private readonly IDashboardService _service;

    public DashboardController(IDashboardService service) => _service = service;

    /// <summary>Obtener estadísticas generales del dashboard.</summary>
    [HttpGet]
    [ProducesResponseType(typeof(DashboardDto), 200)]
    public async Task<IActionResult> Get()
    {
        var result = await _service.GetDashboardAsync();
        return Ok(result);
    }
}
