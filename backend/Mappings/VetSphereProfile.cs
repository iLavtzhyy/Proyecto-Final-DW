// AutoMapper removido — los servicios mapean manualmente con métodos estáticos privados.
// Esto elimina la vulnerabilidad GHSA-rvv3-g6hj-g44x y el conflicto de versiones.
// Ver: Services/ClienteService.cs → MapToDto(), Services/MascotaService.cs → MapToDto(), etc.
namespace VetSphereAPI.Mappings;
