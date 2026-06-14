using VetSphereAPI.Data;
using VetSphereAPI.Models;

namespace VetSphereAPI.Seeders;

public static class DatabaseSeeder
{
    public static async Task SeedAsync(VetSphereDbContext context, ILogger logger)
    {
        try
        {
            await context.Database.EnsureCreatedAsync();
            if (!context.Usuarios.Any())  await SeedUsuariosAsync(context, logger);
            if (!context.Clientes.Any())  await SeedClientesYMascotasAsync(context, logger);
            if (!context.Citas.Any())     await SeedCitasEHistorialAsync(context, logger);
            logger.LogInformation("✅ Seeder completado.");
        }
        catch (Exception ex) { logger.LogError(ex, "❌ Error en seeder."); throw; }
    }

    // ── Usuarios ──────────────────────────────────────────────────────────────
    private static async Task SeedUsuariosAsync(VetSphereDbContext context, ILogger logger)
    {
        var usuarios = new List<Usuario>
        {
            new(){ Nombre="Admin",   Apellido="VetSphere",  Email="admin@vetsphere.com",
                PasswordHash=BCrypt.Net.BCrypt.HashPassword("Admin123!"),
                Rol=RolesUsuario.Admin, Telefono="+593-99-000-0001", IsActive=true, CreatedBy="Seeder" },
            new(){ Nombre="María",   Apellido="González",   Email="maria.gonzalez@vetsphere.com",
                PasswordHash=BCrypt.Net.BCrypt.HashPassword("Vet123!"),
                Rol=RolesUsuario.Veterinario, Telefono="+593-99-000-0002", IsActive=true, CreatedBy="Seeder" },
            new(){ Nombre="Carlos",  Apellido="Ramírez",    Email="carlos.ramirez@vetsphere.com",
                PasswordHash=BCrypt.Net.BCrypt.HashPassword("Vet123!"),
                Rol=RolesUsuario.Veterinario, Telefono="+593-99-000-0003", IsActive=true, CreatedBy="Seeder" },
            new(){ Nombre="Lucía",   Apellido="Morales",    Email="lucia.morales@vetsphere.com",
                PasswordHash=BCrypt.Net.BCrypt.HashPassword("Recep123!"),
                Rol=RolesUsuario.Recepcion,  Telefono="+593-99-000-0004", IsActive=true, CreatedBy="Seeder" },
            new(){ Nombre="Diego",   Apellido="Paredes",    Email="diego.paredes@vetsphere.com",
                PasswordHash=BCrypt.Net.BCrypt.HashPassword("Vet123!"),
                Rol=RolesUsuario.Veterinario, Telefono="+593-99-000-0005", IsActive=true, CreatedBy="Seeder" },
        };
        await context.Usuarios.AddRangeAsync(usuarios);
        await context.SaveChangesAsync();
        logger.LogInformation("✅ Usuarios seeded: {Count}", usuarios.Count);
    }

    // ── Clientes y Mascotas ───────────────────────────────────────────────────
    private static async Task SeedClientesYMascotasAsync(VetSphereDbContext context, ILogger logger)
    {
        var vet1 = context.Usuarios.First(u => u.Rol == RolesUsuario.Veterinario);
        var vets = context.Usuarios.Where(u => u.Rol == RolesUsuario.Veterinario).ToList();
        var vet2 = vets.Count > 1 ? vets[1] : vet1;
        var vet3 = vets.Count > 2 ? vets[2] : vet1;

        var clientes = new List<Cliente>
        {
            new(){ Nombre="Juan",    Apellido="Pérez",    Email="juan.perez@email.com",    Telefono="+593-99-111-1111", Direccion="Av. Amazonas N15-23",       Ciudad="Quito",     DocumentoIdentidad="1712345678", IsActive=true, CreatedBy="Seeder" },
            new(){ Nombre="Ana",     Apellido="Torres",   Email="ana.torres@email.com",     Telefono="+593-99-222-2222", Direccion="Calle Sucre 123",           Ciudad="Quito",     DocumentoIdentidad="1798765432", IsActive=true, CreatedBy="Seeder" },
            new(){ Nombre="Roberto", Apellido="Silva",    Email="roberto.silva@email.com",  Telefono="+593-99-333-3333", Direccion="Av. 6 de Diciembre N45-10", Ciudad="Quito",     DocumentoIdentidad="1756789012", IsActive=true, CreatedBy="Seeder" },
            new(){ Nombre="Sofía",   Apellido="Mendoza",  Email="sofia.mendoza@email.com",  Telefono="+593-99-444-4444", Direccion="Calle Colón 567",           Ciudad="Quito",     DocumentoIdentidad="1765432109", IsActive=true, CreatedBy="Seeder" },
            new(){ Nombre="Diego",   Apellido="Vargas",   Email="diego.vargas@email.com",   Telefono="+593-99-555-5555", Direccion="Av. República 234",         Ciudad="Guayaquil", DocumentoIdentidad="0987654321", IsActive=true, CreatedBy="Seeder" },
            new(){ Nombre="Carmen",  Apellido="Ruiz",     Email="carmen.ruiz@email.com",    Telefono="+593-99-666-6666", Direccion="Calle Bolívar 890",         Ciudad="Cuenca",    DocumentoIdentidad="0198765432", IsActive=true, CreatedBy="Seeder" },
            new(){ Nombre="Andrés",  Apellido="Castro",   Email="andres.castro@email.com",  Telefono="+593-99-777-7777", Direccion="Av. Patria 123",            Ciudad="Quito",     DocumentoIdentidad="1723456789", IsActive=true, CreatedBy="Seeder" },
            new(){ Nombre="Valeria", Apellido="Espinoza", Email="valeria.espinoza@email.com",Telefono="+593-99-888-8888", Direccion="Calle García Moreno 45",   Ciudad="Quito",     DocumentoIdentidad="1734567890", IsActive=true, CreatedBy="Seeder" },
        };

        // Mascotas por cliente
        clientes[0].Mascotas = new List<Mascota>
        {
            new(){ Nombre="Max",   Especie="Perro", Raza="Labrador Retriever",  Sexo="Macho",  FechaNacimiento=new DateTime(2020,3,15), PesoActualKg=28.5m, ColorPelaje="Amarillo",        Esterilizado=true,  Alergias="Ninguna",              CreatedBy="Seeder",
                Vacunas=new List<Vacuna>{ new(){ Nombre="Rabia",           FechaAplicacion=new DateTime(2024,1,10), ProximaAplicacion=new DateTime(2025,1,10), Laboratorio="Zoetis",     NumeroLote="LOT-001", VeterinarioId=vet1.Id, CreatedBy="Seeder" },
                                         new(){ Nombre="Polivalente DHPP", FechaAplicacion=new DateTime(2024,1,10), ProximaAplicacion=new DateTime(2025,1,10), Laboratorio="Boehringer", NumeroLote="LOT-002", VeterinarioId=vet1.Id, CreatedBy="Seeder" }},
                RegistrosPeso=new List<RegistroPeso>{ new(){ PesoKg=25.0m, FechaRegistro=new DateTime(2023,6,1), CreatedBy="Seeder" }, new(){ PesoKg=27.2m, FechaRegistro=new DateTime(2023,12,1), CreatedBy="Seeder" }, new(){ PesoKg=28.5m, FechaRegistro=new DateTime(2024,6,1), CreatedBy="Seeder" } }},
            new(){ Nombre="Coco",  Especie="Perro", Raza="Poodle",              Sexo="Macho",  FechaNacimiento=new DateTime(2022,7,20), PesoActualKg=6.8m,  ColorPelaje="Blanco",          Esterilizado=false, Alergias="Polen",                CreatedBy="Seeder" },
        };
        clientes[1].Mascotas = new List<Mascota>
        {
            new(){ Nombre="Luna",  Especie="Gato",  Raza="Persa",               Sexo="Hembra", FechaNacimiento=new DateTime(2021,8,22), PesoActualKg=4.2m,  ColorPelaje="Blanco",          Esterilizado=true,  CreatedBy="Seeder",
                Vacunas=new List<Vacuna>{ new(){ Nombre="Triple Felina", FechaAplicacion=new DateTime(2024,3,5), ProximaAplicacion=new DateTime(2025,3,5), Laboratorio="Zoetis", VeterinarioId=vet2.Id, CreatedBy="Seeder" }}},
            new(){ Nombre="Rocky", Especie="Perro", Raza="Bulldog Francés",     Sexo="Macho",  FechaNacimiento=new DateTime(2022,5,10), PesoActualKg=12.0m, ColorPelaje="Atigrado",        Esterilizado=false, EnfermedadesCronicas="Displasia leve", CreatedBy="Seeder" },
            new(){ Nombre="Michi", Especie="Gato",  Raza="Siamés",              Sexo="Macho",  FechaNacimiento=new DateTime(2023,1,14), PesoActualKg=3.1m,  ColorPelaje="Cream/Chocolate", Esterilizado=false, CreatedBy="Seeder" },
        };
        clientes[2].Mascotas = new List<Mascota>
        {
            new(){ Nombre="Bella", Especie="Perro", Raza="Golden Retriever",    Sexo="Hembra", FechaNacimiento=new DateTime(2019,11,5), PesoActualKg=32.0m, ColorPelaje="Dorado",          Esterilizado=true,  EnfermedadesCronicas="Displasia de cadera", CreatedBy="Seeder",
                RegistrosPeso=new List<RegistroPeso>{ new(){ PesoKg=30.0m, FechaRegistro=new DateTime(2023,1,1), CreatedBy="Seeder" }, new(){ PesoKg=31.5m, FechaRegistro=new DateTime(2023,7,1), CreatedBy="Seeder" }, new(){ PesoKg=32.0m, FechaRegistro=new DateTime(2024,1,1), CreatedBy="Seeder" } }},
        };
        clientes[3].Mascotas = new List<Mascota>
        {
            new(){ Nombre="Toby",  Especie="Conejo", Raza="Holland Lop",        Sexo="Macho",  FechaNacimiento=new DateTime(2023,4,2),  PesoActualKg=1.8m,  ColorPelaje="Gris/Blanco",     Esterilizado=false, CreatedBy="Seeder" },
            new(){ Nombre="Nala",  Especie="Perro",  Raza="Husky Siberiano",    Sexo="Hembra", FechaNacimiento=new DateTime(2021,12,25),PesoActualKg=22.0m, ColorPelaje="Gris/Blanco",     Esterilizado=true,  Alergias="Alimento con trigo", CreatedBy="Seeder",
                Vacunas=new List<Vacuna>{ new(){ Nombre="Rabia", FechaAplicacion=new DateTime(2024,2,14), ProximaAplicacion=new DateTime(2025,2,14), Laboratorio="Boehringer", VeterinarioId=vet1.Id, CreatedBy="Seeder" }}},
        };
        clientes[4].Mascotas = new List<Mascota>
        {
            new(){ Nombre="Thor",  Especie="Perro",  Raza="Rottweiler",          Sexo="Macho", FechaNacimiento=new DateTime(2020,6,15), PesoActualKg=45.0m, ColorPelaje="Negro/Fuego",     Esterilizado=false, CreatedBy="Seeder" },
            new(){ Nombre="Kiwi",  Especie="Ave",    Raza="Periquito",           Sexo="Macho", FechaNacimiento=new DateTime(2022,9,1),  PesoActualKg=0.03m, ColorPelaje="Verde/Amarillo",  Esterilizado=false, CreatedBy="Seeder" },
        };
        clientes[5].Mascotas = new List<Mascota>
        {
            new(){ Nombre="Simba", Especie="Gato",  Raza="Maine Coon",          Sexo="Macho", FechaNacimiento=new DateTime(2020,5,10), PesoActualKg=7.5m,  ColorPelaje="Café/Negro",      Esterilizado=true,  CreatedBy="Seeder" },
            new(){ Nombre="Lola",  Especie="Perro", Raza="Beagle",              Sexo="Hembra",FechaNacimiento=new DateTime(2021,3,20), PesoActualKg=11.0m, ColorPelaje="Tricolor",        Esterilizado=true,  CreatedBy="Seeder" },
        };
        clientes[6].Mascotas = new List<Mascota>
        {
            new(){ Nombre="Oreo",  Especie="Perro", Raza="Dálmata",             Sexo="Macho", FechaNacimiento=new DateTime(2022,11,8), PesoActualKg=24.0m, ColorPelaje="Blanco/Negro",    Esterilizado=false, CreatedBy="Seeder" },
            new(){ Nombre="Mia",   Especie="Gato",  Raza="Angora",              Sexo="Hembra",FechaNacimiento=new DateTime(2023,2,14), PesoActualKg=3.8m,  ColorPelaje="Blanco",          Esterilizado=false, CreatedBy="Seeder" },
        };
        clientes[7].Mascotas = new List<Mascota>
        {
            new(){ Nombre="Zeus",  Especie="Perro", Raza="Pastor Alemán",       Sexo="Macho", FechaNacimiento=new DateTime(2019,8,20), PesoActualKg=38.0m, ColorPelaje="Negro/Café",      Esterilizado=true,  CreatedBy="Seeder" },
            new(){ Nombre="Pipa",  Especie="Ave",   Raza="Cacatúa",             Sexo="Hembra",FechaNacimiento=new DateTime(2021,6,1),  PesoActualKg=0.4m,  ColorPelaje="Blanco/Amarillo", Esterilizado=false, CreatedBy="Seeder" },
        };

        await context.Clientes.AddRangeAsync(clientes);
        await context.SaveChangesAsync();
        logger.LogInformation("✅ Clientes y mascotas seeded: {Clientes} clientes, {Mascotas} mascotas",
            clientes.Count, clientes.Sum(c => c.Mascotas.Count));
    }

    // ── Citas e Historial ─────────────────────────────────────────────────────
    private static async Task SeedCitasEHistorialAsync(VetSphereDbContext context, ILogger logger)
    {
        var vets    = context.Usuarios.Where(u => u.Rol == RolesUsuario.Veterinario).ToList();
        var mascotas = context.Mascotas.ToList();
        if (!mascotas.Any() || !vets.Any()) return;

        var vet1 = vets[0];
        var vet2 = vets.Count > 1 ? vets[1] : vet1;
        var vet3 = vets.Count > 2 ? vets[2] : vet1;

        // 16 citas variadas
        var citas = new List<Cita>
        {
            new(){ FechaHora=DateTime.Today.AddDays(1).AddHours(9),   Estado=EstadoCita.Confirmada, Motivo="Control rutinario",           MascotaId=mascotas[0].Id,  VeterinarioId=vet1.Id, DuracionMinutos=30, CreatedBy="Seeder" },
            new(){ FechaHora=DateTime.Today.AddDays(1).AddHours(10),  Estado=EstadoCita.Pendiente,  Motivo="Vacunación anual",            MascotaId=mascotas[2].Id,  VeterinarioId=vet1.Id, DuracionMinutos=20, CreatedBy="Seeder" },
            new(){ FechaHora=DateTime.Today.AddDays(1).AddHours(11),  Estado=EstadoCita.Confirmada, Motivo="Revisión displasia",          MascotaId=mascotas[3].Id,  VeterinarioId=vet2.Id, DuracionMinutos=45, CreatedBy="Seeder" },
            new(){ FechaHora=DateTime.Today.AddDays(1).AddHours(14),  Estado=EstadoCita.Pendiente,  Motivo="Consulta digestiva",          MascotaId=mascotas[1].Id,  VeterinarioId=vet1.Id, DuracionMinutos=30, CreatedBy="Seeder" },
            new(){ FechaHora=DateTime.Today.AddDays(2).AddHours(9),   Estado=EstadoCita.Pendiente,  Motivo="Primera consulta",            MascotaId=mascotas[4].Id,  VeterinarioId=vet2.Id, DuracionMinutos=40, CreatedBy="Seeder" },
            new(){ FechaHora=DateTime.Today.AddDays(2).AddHours(11),  Estado=EstadoCita.Confirmada, Motivo="Cirugía programada",          MascotaId=mascotas[7].Id,  VeterinarioId=vet3.Id, DuracionMinutos=120,CreatedBy="Seeder" },
            new(){ FechaHora=DateTime.Today.AddDays(3).AddHours(10),  Estado=EstadoCita.Pendiente,  Motivo="Control post-operatorio",     MascotaId=mascotas[5].Id,  VeterinarioId=vet1.Id, DuracionMinutos=30, CreatedBy="Seeder" },
            new(){ FechaHora=DateTime.Today.AddDays(3).AddHours(15),  Estado=EstadoCita.Confirmada, Motivo="Desparasitación",             MascotaId=mascotas[8].Id,  VeterinarioId=vet2.Id, DuracionMinutos=20, CreatedBy="Seeder" },
            // Citas pasadas (completadas)
            new(){ FechaHora=DateTime.Today.AddDays(-1).AddHours(9),  Estado=EstadoCita.Completada, Motivo="Control anual",               MascotaId=mascotas[0].Id,  VeterinarioId=vet1.Id, DuracionMinutos=30, CreatedBy="Seeder" },
            new(){ FechaHora=DateTime.Today.AddDays(-2).AddHours(10), Estado=EstadoCita.Completada, Motivo="Vacunación",                  MascotaId=mascotas[2].Id,  VeterinarioId=vet2.Id, DuracionMinutos=20, CreatedBy="Seeder" },
            new(){ FechaHora=DateTime.Today.AddDays(-3).AddHours(11), Estado=EstadoCita.Completada, Motivo="Emergencia gastrointestinal", MascotaId=mascotas[3].Id,  VeterinarioId=vet1.Id, DuracionMinutos=60, CreatedBy="Seeder" },
            new(){ FechaHora=DateTime.Today.AddDays(-4).AddHours(14), Estado=EstadoCita.Completada, Motivo="Cirugía esterilización",      MascotaId=mascotas[2].Id,  VeterinarioId=vet3.Id, DuracionMinutos=90, CreatedBy="Seeder" },
            new(){ FechaHora=DateTime.Today.AddDays(-5).AddHours(9),  Estado=EstadoCita.Completada, Motivo="Revisión dental",             MascotaId=mascotas[1].Id,  VeterinarioId=vet2.Id, DuracionMinutos=45, CreatedBy="Seeder" },
            new(){ FechaHora=DateTime.Today.AddDays(-6).AddHours(10), Estado=EstadoCita.Cancelada,  Motivo="Control rutinario",           MascotaId=mascotas[4].Id,  VeterinarioId=vet1.Id, DuracionMinutos=30, CreatedBy="Seeder" },
            new(){ FechaHora=DateTime.Today.AddDays(-7).AddHours(11), Estado=EstadoCita.Completada, Motivo="Desparasitación interna",     MascotaId=mascotas[5].Id,  VeterinarioId=vet1.Id, DuracionMinutos=20, CreatedBy="Seeder" },
            new(){ FechaHora=DateTime.Today.AddDays(-8).AddHours(14), Estado=EstadoCita.Completada, Motivo="Control peso y nutrición",    MascotaId=mascotas[7].Id,  VeterinarioId=vet2.Id, DuracionMinutos=30, CreatedBy="Seeder" },
        };

        await context.Citas.AddRangeAsync(citas);
        await context.SaveChangesAsync();

        // 8 historiales médicos
        var citasCompletadas = citas.Where(c => c.Estado == EstadoCita.Completada).ToList();
        var historiales = new List<HistorialMedico>
        {
            new(){ FechaConsulta=citasCompletadas[0].FechaHora, Diagnostico="Paciente en buen estado. Control anual sin novedades.", Tratamiento="Antiparasitario oral Milbemax", Medicamentos="Milbemax 1 tableta vía oral", Observaciones="Próximo control en 12 meses.", PesoEnConsultaKg=28.5m, Temperatura=38.5m, TipoConsulta="Rutina",    Costo=45.00m,  MascotaId=mascotas[0].Id, VeterinarioId=vet1.Id, CitaId=citasCompletadas[0].Id, CreatedBy="Seeder" },
            new(){ FechaConsulta=citasCompletadas[1].FechaHora, Diagnostico="Vacunación anual completada sin reacciones adversas.", Tratamiento="Vacunación triple felina aplicada", Medicamentos="Triple Felina Zoetis", Observaciones="Próxima vacuna en 12 meses.", PesoEnConsultaKg=4.1m, Temperatura=38.3m, TipoConsulta="Vacunación", Costo=35.00m, MascotaId=mascotas[2].Id, VeterinarioId=vet2.Id, CitaId=citasCompletadas[1].Id, CreatedBy="Seeder" },
            new(){ FechaConsulta=citasCompletadas[2].FechaHora, Diagnostico="Gastritis aguda por ingestión de cuerpo extraño. Evolución favorable con tratamiento.", Tratamiento="Omeprazol + dieta blanda 5 días", Medicamentos="Omeprazol 5mg c/12h, Metronidazol 250mg c/8h", Observaciones="Revisar en 7 días si persisten síntomas.", PesoEnConsultaKg=32.0m, Temperatura=39.2m, TipoConsulta="Emergencia", Costo=120.00m, MascotaId=mascotas[3].Id, VeterinarioId=vet1.Id, CitaId=citasCompletadas[2].Id, CreatedBy="Seeder" },
            new(){ FechaConsulta=citasCompletadas[3].FechaHora, Diagnostico="Cirugía de esterilización completada sin complicaciones.", Tratamiento="Post-op: antibiótico 7 días, collar isabelino", Medicamentos="Amoxicilina 250mg c/12h x 7 días, Meloxicam 0.5mg c/24h x 3 días", Observaciones="Retirar puntos en 10 días.", PesoEnConsultaKg=4.0m, Temperatura=38.1m, TipoConsulta="Cirugía", Costo=280.00m, MascotaId=mascotas[2].Id, VeterinarioId=vet3.Id, CitaId=citasCompletadas[3].Id, CreatedBy="Seeder" },
            new(){ FechaConsulta=citasCompletadas[4].FechaHora, Diagnostico="Sarro dental moderado. Extracción preventiva de 2 piezas.", Tratamiento="Limpieza dental bajo anestesia general", Medicamentos="Antibiótico post-operatorio 5 días", Observaciones="Dieta húmeda 3 días.", PesoEnConsultaKg=6.5m, Temperatura=38.4m, TipoConsulta="Cirugía", Costo=150.00m, MascotaId=mascotas[1].Id, VeterinarioId=vet2.Id, CitaId=citasCompletadas[4].Id, CreatedBy="Seeder" },
            new(){ FechaConsulta=citasCompletadas[5].FechaHora, Diagnostico="Desparasitación interna y externa de rutina.", Tratamiento="Antiparasitario sistémico + pipeta spot-on", Medicamentos="Milbemax 1 tab, Frontline Plus pipeta", Observaciones="Repetir en 6 meses.", PesoEnConsultaKg=22.0m, Temperatura=38.6m, TipoConsulta="Rutina", Costo=45.00m, MascotaId=mascotas[5].Id, VeterinarioId=vet1.Id, CitaId=citasCompletadas[5].Id, CreatedBy="Seeder" },
            new(){ FechaConsulta=citasCompletadas[6].FechaHora, Diagnostico="Sobrepeso leve. IMC elevado para la raza.", Tratamiento="Dieta de restricción calórica", Medicamentos="Ninguno. Dieta prescription Hill's Metabolic", Observaciones="Control en 30 días. Ejercicio 30 min/día.", PesoEnConsultaKg=46.5m, Temperatura=38.2m, TipoConsulta="Control", Costo=40.00m, MascotaId=mascotas[7].Id, VeterinarioId=vet2.Id, CitaId=citasCompletadas[6].Id, CreatedBy="Seeder" },
        };

        await context.HistorialesMedicos.AddRangeAsync(historiales);
        await context.SaveChangesAsync();
        logger.LogInformation("✅ Citas ({Citas}) e historiales ({Hist}) seeded.", citas.Count, historiales.Count);
    }
}
