using System.Text;
using System.Threading.RateLimiting;
using FluentValidation;
using FluentValidation.AspNetCore;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using Serilog;
using VetSphereAPI.Data;
using VetSphereAPI.Middleware;
using VetSphereAPI.Repositories;
using VetSphereAPI.Seeders;
using VetSphereAPI.Services;
using VetSphereAPI.Validators;

// ─── Bootstrap Logger ─────────────────────────────────────────────────────────
Log.Logger = new LoggerConfiguration()
    .WriteTo.Console()
    .CreateBootstrapLogger();

Log.Information("🐾 Iniciando VetSphere API (.NET 10)...");

try
{
    var builder = WebApplication.CreateBuilder(args);

    // ─── Serilog ──────────────────────────────────────────────────────────────
    builder.Host.UseSerilog((ctx, lc) =>
        lc.ReadFrom.Configuration(ctx.Configuration));

    // ─── Database ─────────────────────────────────────────────────────────────
    var connStr = builder.Configuration.GetConnectionString("DefaultConnection");
    builder.Services.AddDbContext<VetSphereDbContext>(options =>
        options.UseSqlServer(connStr, sql => sql.EnableRetryOnFailure(3)));
    // Factory para DashboardService (evita concurrent DbContext operations)
    builder.Services.AddDbContextFactory<VetSphereDbContext>(options =>
        options.UseSqlServer(connStr, sql => sql.EnableRetryOnFailure(3)),
        ServiceLifetime.Scoped);

    // ─── JWT Authentication ───────────────────────────────────────────────────
    var jwtSettings = builder.Configuration.GetSection("JwtSettings");
    var secretKey = jwtSettings["SecretKey"]
        ?? throw new InvalidOperationException("JWT SecretKey no configurada.");

    builder.Services.AddAuthentication(opt =>
    {
        opt.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
        opt.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
    })
    .AddJwtBearer(opt =>
    {
        opt.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secretKey)),
            ValidateIssuer = true,
            ValidIssuer = jwtSettings["Issuer"],
            ValidateAudience = true,
            ValidAudience = jwtSettings["Audience"],
            ValidateLifetime = true,
            ClockSkew = TimeSpan.Zero
        };
    });

    builder.Services.AddAuthorization();

    // ─── CORS ─────────────────────────────────────────────────────────────────
    var corsOrigins = builder.Configuration
        .GetSection("CorsSettings:AllowedOrigins")
        .Get<string[]>() ?? new[] { "http://localhost:5173" };

    builder.Services.AddCors(opt =>
        opt.AddPolicy("VetSphereCors", policy =>
            policy.WithOrigins(corsOrigins)
                  .AllowAnyMethod()
                  .AllowAnyHeader()
                  .AllowCredentials()));

    // ─── Rate Limiting nativo (.NET 7+) ───────────────────────────────────────
    builder.Services.AddRateLimiter(options =>
    {
        // Límite global: 100 requests por minuto por IP
        options.GlobalLimiter = PartitionedRateLimiter.Create<HttpContext, string>(ctx =>
            RateLimitPartition.GetFixedWindowLimiter(
                partitionKey: ctx.Connection.RemoteIpAddress?.ToString() ?? "unknown",
                factory: _ => new FixedWindowRateLimiterOptions
                {
                    PermitLimit = 100,
                    Window = TimeSpan.FromMinutes(1),
                    QueueProcessingOrder = QueueProcessingOrder.OldestFirst,
                    QueueLimit = 5
                }));

        // Límite estricto para login: 10 intentos por 5 minutos
        options.AddFixedWindowLimiter("login", opt =>
        {
            opt.PermitLimit = 10;
            opt.Window = TimeSpan.FromMinutes(5);
            opt.QueueLimit = 0;
        });

        options.OnRejected = async (context, token) =>
        {
            context.HttpContext.Response.StatusCode = StatusCodes.Status429TooManyRequests;
            await context.HttpContext.Response.WriteAsJsonAsync(
                new { success = false, message = "Demasiadas solicitudes. Intente más tarde." }, token);
        };
    });

    // ─── Controllers + FluentValidation ──────────────────────────────────────
    builder.Services.AddControllers();
    builder.Services.AddFluentValidationAutoValidation();
    builder.Services.AddValidatorsFromAssemblyContaining<LoginValidator>();

    // ─── Swagger / OpenAPI ────────────────────────────────────────────────────
    builder.Services.AddEndpointsApiExplorer();
    builder.Services.AddSwaggerGen(c =>
    {
        c.SwaggerDoc("v1", new OpenApiInfo
        {
            Title = "VetSphere API",
            Version = "v1",
            Description = "API REST para gestión de clínica veterinaria. .NET 10 + SQL Server.",
            Contact = new OpenApiContact { Name = "VetSphere", Email = "dev@vetsphere.com" }
        });

        c.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
        {
            Description = "JWT Bearer Token. Ingrese: Bearer {su_token}",
            Name = "Authorization",
            In = ParameterLocation.Header,
            Type = SecuritySchemeType.ApiKey,
            Scheme = "Bearer"
        });

        c.AddSecurityRequirement(new OpenApiSecurityRequirement
        {
            {
                new OpenApiSecurityScheme
                {
                    Reference = new OpenApiReference
                        { Type = ReferenceType.SecurityScheme, Id = "Bearer" }
                },
                Array.Empty<string>()
            }
        });
    });

    // ─── Repositories ─────────────────────────────────────────────────────────
    builder.Services.AddScoped<IUsuarioRepository, UsuarioRepository>();
    builder.Services.AddScoped<IClienteRepository, ClienteRepository>();
    builder.Services.AddScoped<IMascotaRepository, MascotaRepository>();
    builder.Services.AddScoped<ICitaRepository, CitaRepository>();
    builder.Services.AddScoped<IHistorialRepository, HistorialRepository>();
    builder.Services.AddScoped(typeof(IRepository<>), typeof(Repository<>));

    // ─── Services ─────────────────────────────────────────────────────────────
    builder.Services.AddScoped<IJwtService, JwtService>();
    builder.Services.AddScoped<IAuthService, AuthService>();
    builder.Services.AddScoped<IClienteService, ClienteService>();
    builder.Services.AddScoped<IMascotaService, MascotaService>();
    builder.Services.AddScoped<ICitaService, CitaService>();
    builder.Services.AddScoped<IHistorialService, HistorialService>();
    builder.Services.AddScoped<IVacunaService, VacunaService>();
    builder.Services.AddScoped<IDashboardService, DashboardService>();
    builder.Services.AddScoped<IEmailService, EmailService>();
    builder.Services.AddScoped<ITwoFactorService, TwoFactorService>();

    builder.Services.AddHttpContextAccessor();

    // ─────────────────────────────────────────────────────────────────────────
    var app = builder.Build();
    // ─────────────────────────────────────────────────────────────────────────

    app.UseMiddleware<ExceptionHandlingMiddleware>();

    if (app.Environment.IsDevelopment())
    {
        app.UseSwagger();
        app.UseSwaggerUI(c =>
        {
            c.SwaggerEndpoint("/swagger/v1/swagger.json", "VetSphere API v1");
            c.RoutePrefix = "swagger";
            c.DocExpansion(Swashbuckle.AspNetCore.SwaggerUI.DocExpansion.None);
        });
    }

    app.UseSerilogRequestLogging();
    app.UseRateLimiter();                  // Rate limiting nativo .NET 10
    app.UseHttpsRedirection();
    app.UseStaticFiles();
    app.UseCors("VetSphereCors");
    app.UseAuthentication();
    app.UseAuthorization();
    app.MapControllers();

    // ─── Migrations + Seeder automático ───────────────────────────────────────
    using (var scope = app.Services.CreateScope())
    {
        var db     = scope.ServiceProvider.GetRequiredService<VetSphereDbContext>();
        var logger = scope.ServiceProvider.GetRequiredService<ILogger<Program>>();

        try
        {
            logger.LogInformation("Aplicando migraciones...");
            await db.Database.MigrateAsync();
            logger.LogInformation("✅ Migraciones aplicadas.");
            await DatabaseSeeder.SeedAsync(db, logger);
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "❌ Error al inicializar la base de datos.");
        }
    }

    Log.Information("✅ VetSphere API lista en {Env}", app.Environment.EnvironmentName);
    await app.RunAsync();
}
catch (Exception ex)
{
    Log.Fatal(ex, "❌ VetSphere API falló al iniciar.");
    throw;
}
finally
{
    Log.CloseAndFlush();
}
