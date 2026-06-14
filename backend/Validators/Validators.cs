using FluentValidation;
using VetSphereAPI.DTOs.Auth;
using VetSphereAPI.DTOs.Clientes;
using VetSphereAPI.DTOs.Mascotas;
using VetSphereAPI.DTOs.Citas;
using VetSphereAPI.DTOs.Historial;

namespace VetSphereAPI.Validators;

// ─── Auth ─────────────────────────────────────────────────────────────────────

public class LoginValidator : AbstractValidator<LoginRequestDto>
{
    public LoginValidator()
    {
        RuleFor(x => x.Email)
            .NotEmpty().WithMessage("El email es requerido.")
            .EmailAddress().WithMessage("El email no tiene un formato válido.");

        RuleFor(x => x.Password)
            .NotEmpty().WithMessage("La contraseña es requerida.")
            .MinimumLength(6).WithMessage("La contraseña debe tener al menos 6 caracteres.");
    }
}

public class RegisterValidator : AbstractValidator<RegisterRequestDto>
{
    private static readonly string[] RolesValidos = { "Admin", "Veterinario", "Recepcion" };

    public RegisterValidator()
    {
        RuleFor(x => x.Nombre).NotEmpty().MaximumLength(100);
        RuleFor(x => x.Apellido).NotEmpty().MaximumLength(100);
        RuleFor(x => x.Email)
            .NotEmpty().EmailAddress()
            .WithMessage("Email inválido.");
        RuleFor(x => x.Password)
            .NotEmpty().MinimumLength(8)
            .Matches(@"[A-Z]").WithMessage("Debe tener al menos una mayúscula.")
            .Matches(@"[0-9]").WithMessage("Debe tener al menos un número.")
            .Matches(@"[!@#$%^&*]").WithMessage("Debe tener al menos un carácter especial.");
        RuleFor(x => x.Rol)
            .Must(r => RolesValidos.Contains(r))
            .WithMessage($"Rol inválido. Permitidos: {string.Join(", ", RolesValidos)}");
    }
}

// ─── Cliente ──────────────────────────────────────────────────────────────────

public class CreateClienteValidator : AbstractValidator<CreateClienteDto>
{
    public CreateClienteValidator()
    {
        RuleFor(x => x.Nombre).NotEmpty().MaximumLength(100).WithMessage("Nombre requerido (máx 100 chars).");
        RuleFor(x => x.Apellido).NotEmpty().MaximumLength(100);
        RuleFor(x => x.Email).NotEmpty().EmailAddress().WithMessage("Email inválido.");
        RuleFor(x => x.Telefono).MaximumLength(20).When(x => x.Telefono != null);
        RuleFor(x => x.Direccion).MaximumLength(200).When(x => x.Direccion != null);
        RuleFor(x => x.DocumentoIdentidad).MaximumLength(20).When(x => x.DocumentoIdentidad != null);
    }
}

public class UpdateClienteValidator : AbstractValidator<UpdateClienteDto>
{
    public UpdateClienteValidator()
    {
        RuleFor(x => x.Nombre).NotEmpty().MaximumLength(100);
        RuleFor(x => x.Apellido).NotEmpty().MaximumLength(100);
        RuleFor(x => x.Email).NotEmpty().EmailAddress();
    }
}

// ─── Mascota ──────────────────────────────────────────────────────────────────

public class CreateMascotaValidator : AbstractValidator<CreateMascotaDto>
{
    private static readonly string[] EspeciesValidas = { "Perro", "Gato", "Ave", "Conejo", "Reptil", "Otro" };
    private static readonly string[] SexosValidos = { "Macho", "Hembra" };

    public CreateMascotaValidator()
    {
        RuleFor(x => x.Nombre).NotEmpty().MaximumLength(100);
        RuleFor(x => x.Especie)
            .NotEmpty()
            .Must(e => EspeciesValidas.Contains(e))
            .WithMessage($"Especie inválida. Válidas: {string.Join(", ", EspeciesValidas)}");
        RuleFor(x => x.Sexo)
            .NotEmpty()
            .Must(s => SexosValidos.Contains(s))
            .WithMessage("Sexo inválido. Use 'Macho' o 'Hembra'.");
        RuleFor(x => x.PesoActualKg)
            .GreaterThan(0).LessThan(1000)
            .When(x => x.PesoActualKg.HasValue)
            .WithMessage("Peso debe estar entre 0 y 1000 kg.");
        RuleFor(x => x.ClienteId).GreaterThan(0);
        RuleFor(x => x.FechaNacimiento)
            .LessThanOrEqualTo(DateTime.Today)
            .When(x => x.FechaNacimiento.HasValue)
            .WithMessage("La fecha de nacimiento no puede ser futura.");
    }
}

// ─── Cita ─────────────────────────────────────────────────────────────────────

public class CreateCitaValidator : AbstractValidator<CreateCitaDto>
{
    public CreateCitaValidator()
    {
        RuleFor(x => x.FechaHora)
            .GreaterThan(DateTime.UtcNow)
            .WithMessage("La fecha de la cita debe ser futura.");
        RuleFor(x => x.Motivo).NotEmpty().MaximumLength(100);
        RuleFor(x => x.DuracionMinutos).InclusiveBetween(10, 240);
        RuleFor(x => x.MascotaId).GreaterThan(0);
        RuleFor(x => x.VeterinarioId).GreaterThan(0);
    }
}

// ─── HistorialMedico ──────────────────────────────────────────────────────────

public class CreateHistorialValidator : AbstractValidator<CreateHistorialDto>
{
    public CreateHistorialValidator()
    {
        RuleFor(x => x.Diagnostico).NotEmpty().MaximumLength(500);
        RuleFor(x => x.MascotaId).GreaterThan(0);
        RuleFor(x => x.VeterinarioId).GreaterThan(0);
        RuleFor(x => x.PesoEnConsultaKg)
            .GreaterThan(0).LessThan(1000)
            .When(x => x.PesoEnConsultaKg.HasValue);
        RuleFor(x => x.Temperatura)
            .InclusiveBetween(30m, 45m)
            .When(x => x.Temperatura.HasValue)
            .WithMessage("Temperatura corporal inválida (30-45°C).");
        RuleFor(x => x.Costo)
            .GreaterThanOrEqualTo(0)
            .When(x => x.Costo.HasValue);
    }
}
