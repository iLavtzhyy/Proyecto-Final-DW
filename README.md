# 🐾 VetSphere — Sistema de Gestión Veterinaria Premium

> Plataforma empresarial full-stack para gestión integral de clínicas veterinarias.  
> Backend: **ASP.NET Core 9 + C#** · Frontend: **React + TypeScript + Vite**

---

## 📋 Tabla de Contenidos

- [Stack Tecnológico](#stack-tecnológico)
- [Arquitectura del Proyecto](#arquitectura-del-proyecto)
- [Requisitos Previos](#requisitos-previos)
- [Instalación y Configuración](#instalación-y-configuración)
- [Variables de Entorno](#variables-de-entorno)
- [Credenciales Demo](#credenciales-demo)
- [Estructura del Proyecto](#estructura-del-proyecto)
- [API Endpoints](#api-endpoints)
- [Funcionalidades](#funcionalidades)
- [Tests](#tests)

---

## 🛠 Stack Tecnológico

### Backend
| Tecnología | Versión | Uso |
|---|---|---|
| ASP.NET Core | 9.0 | Web API Framework |
| C# | 13 | Lenguaje principal |
| Entity Framework Core | 9.0 | ORM |
| SQL Server | 2019+ | Base de datos |
| JWT Bearer | 9.0 | Autenticación |
| BCrypt.Net | 4.0 | Hash de contraseñas |
| FluentValidation | 11.x | Validaciones |
| Serilog | 8.x | Logging centralizado |
| AutoMapper | 13.x | Mapeo de objetos |
| Swashbuckle | 6.x | Documentación Swagger |
| AspNetCoreRateLimit | 5.0 | Rate Limiting |

### Frontend
| Tecnología | Versión | Uso |
|---|---|---|
| React | 18.3 | UI Framework |
| TypeScript | 5.5 | Tipado estático |
| Vite | 5.3 | Build tool |
| Tailwind CSS | 3.4 | Estilos |
| Zustand | 4.5 | Estado global |
| TanStack Query | 5.x | Server state |
| React Hook Form | 7.x | Formularios |
| Zod | 3.x | Validación de esquemas |
| Recharts | 2.x | Gráficas |
| Framer Motion | 11.x | Animaciones |
| Axios | 1.7 | Cliente HTTP |
| React Hot Toast | 2.x | Notificaciones |

---

## 🏗 Arquitectura del Proyecto

```
VetSphere/
├── backend/                    # ASP.NET Core Web API
│   ├── Controllers/            # Endpoints HTTP (Auth, Clientes, Mascotas, Citas, Historial, Dashboard)
│   ├── Services/               # Lógica de negocio
│   ├── Repositories/           # Acceso a datos (Repository Pattern)
│   ├── DTOs/                   # Data Transfer Objects
│   ├── Models/                 # Entidades de dominio
│   ├── Data/                   # DbContext + configuraciones EF
│   ├── Validators/             # FluentValidation rules
│   ├── Middleware/             # Exception handling global
│   ├── Seeders/                # Datos iniciales demo
│   ├── Tests/                  # Unit Tests
│   ├── Program.cs              # Entry point + DI container
│   └── appsettings.json        # Configuración
│
└── frontend/                   # React + TypeScript + Vite
    └── src/
        ├── components/         # Componentes reutilizables (UI, Layout)
        ├── pages/              # Páginas de la aplicación
        ├── layouts/            # Layouts principales
        ├── routes/             # React Router + rutas protegidas
        ├── services/           # Axios services
        ├── store/              # Zustand stores (auth, UI)
        ├── types/              # TypeScript interfaces
        └── utils/              # Funciones utilitarias
```

### Patrones Aplicados
- **Clean Architecture** — separación clara de capas
- **Repository Pattern** — abstracción del acceso a datos
- **Service Layer** — lógica de negocio desacoplada
- **CQRS-light** — DTOs de entrada/salida diferenciados
- **Soft Delete** — eliminación lógica con filtros globales
- **Auditoría** — campos `CreatedAt`, `UpdatedAt`, `CreatedBy`, `UpdatedBy` automáticos

---

## ✅ Requisitos Previos

| Requisito | Versión mínima |
|---|---|
| .NET SDK | 9.0 |
| SQL Server | 2019 (o SQL Server Express / LocalDB) |
| Node.js | 18.x |
| npm | 9.x |

> **¿Sin SQL Server?** Puedes usar SQL Server Express (gratuito) o LocalDB que viene con Visual Studio.

---

## 🚀 Instalación y Configuración

### 1. Clonar / abrir el proyecto

```bash
# Asegúrate de tener la carpeta VetSphere con backend/ y frontend/
cd VetSphere
```

### 2. Configurar Backend

```bash
cd backend
```

Edita `appsettings.json` y ajusta la cadena de conexión:

```json
"ConnectionStrings": {
  "DefaultConnection": "Server=localhost;Database=VetSphereDB;Trusted_Connection=True;TrustServerCertificate=True;"
}
```

> Para **SQL Server Express**: usa `Server=localhost\\SQLEXPRESS`  
> Para **LocalDB**: usa `Server=(localdb)\\mssqllocaldb`

```bash
# Restaurar paquetes
dotnet restore

# Crear y aplicar migraciones
dotnet ef migrations add InitialCreate
dotnet ef database update

# Ejecutar el backend (puerto 5000 / 5001)
dotnet run
```

> El seeder se ejecuta automáticamente al iniciar. Creará usuarios y datos demo.

### 3. Configurar Frontend

```bash
cd ../frontend

# Instalar dependencias
npm install

# Ejecutar en modo desarrollo (puerto 5173)
npm run dev
```

### 4. ¡Listo!

| Servicio | URL |
|---|---|
| Frontend | http://localhost:5173 |
| Backend API | http://localhost:5000 |
| Swagger UI | http://localhost:5000/swagger |

---

## 🔐 Variables de Entorno

### Backend — `appsettings.json`

```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Server=localhost;Database=VetSphereDB;Trusted_Connection=True;TrustServerCertificate=True;"
  },
  "JwtSettings": {
    "SecretKey": "CAMBIA_ESTO_EN_PRODUCCION_MinLength32Chars!",
    "Issuer": "VetSphereAPI",
    "Audience": "VetSphereClient",
    "AccessTokenExpirationMinutes": 60,
    "RefreshTokenExpirationDays": 7
  },
  "CorsSettings": {
    "AllowedOrigins": ["http://localhost:5173"]
  }
}
```

### Frontend — `.env`

```env
VITE_API_URL=http://localhost:5000/api/v1
```

---

## 👤 Credenciales Demo

El seeder crea automáticamente estos usuarios:

| Rol | Email | Contraseña |
|---|---|---|
| **Admin** | admin@vetsphere.com | Admin123! |
| **Veterinario** | maria.gonzalez@vetsphere.com | Vet123! |
| **Veterinario** | carlos.ramirez@vetsphere.com | Vet123! |
| **Recepción** | lucia.morales@vetsphere.com | Recep123! |

---

## 📁 Estructura del Proyecto (detallada)

```
backend/
├── Controllers/
│   ├── AuthController.cs          # POST /login, /register, /refresh, /logout
│   ├── ClientesController.cs      # CRUD Clientes
│   ├── MascotasController.cs      # CRUD Mascotas + foto upload
│   ├── CitasController.cs         # CRUD Citas + calendario + cambio estado
│   ├── HistorialController.cs     # CRUD Historial médico
│   ├── VacunasController.cs       # CRUD Vacunas
│   ├── UsuariosController.cs      # Gestión de usuarios
│   └── DashboardController.cs     # KPIs y estadísticas
│
├── Services/
│   ├── AuthService.cs             # Login, register, refresh token
│   ├── JwtService.cs              # Generación/validación JWT
│   ├── ClienteService.cs          # Lógica de clientes
│   ├── MascotaService.cs          # Lógica de mascotas + fotos
│   ├── CitaService.cs             # Lógica de citas
│   ├── HistorialService.cs        # Historial + VacunaService
│   └── DashboardService.cs        # Estadísticas y KPIs
│
├── Repositories/
│   ├── IRepository.cs             # Interfaz genérica
│   ├── Repository.cs              # Implementación base
│   ├── ClienteRepository.cs
│   ├── MascotaRepository.cs
│   ├── CitaRepository.cs
│   ├── HistorialRepository.cs
│   └── UsuarioRepository.cs
│
├── Models/
│   ├── BaseEntity.cs              # Auditoría + soft delete
│   ├── Usuario.cs                 # Usuarios del sistema
│   ├── RefreshToken.cs            # Tokens de sesión
│   ├── Cliente.cs                 # Propietarios
│   ├── Mascota.cs                 # Pacientes
│   ├── Cita.cs                    # Agenda
│   ├── HistorialMedico.cs         # Consultas
│   ├── Vacuna.cs                  # Vacunación
│   └── RegistroPeso.cs            # Seguimiento de peso
│
├── DTOs/
│   ├── Auth/AuthDtos.cs
│   ├── Clientes/ClienteDtos.cs
│   ├── Mascotas/MascotaDtos.cs
│   ├── Citas/CitaDtos.cs
│   ├── Historial/HistorialDtos.cs
│   ├── Vacunas/VacunaDtos.cs
│   ├── Usuarios/UsuarioDtos.cs
│   └── Common/CommonDtos.cs       # Paginación, respuesta estándar
│
├── Data/
│   └── VetSphereDbContext.cs      # EF Core DbContext con filtros globales
│
├── Middleware/
│   └── ExceptionHandlingMiddleware.cs  # Manejo global de errores
│
├── Validators/
│   └── Validators.cs              # FluentValidation para todos los DTOs
│
└── Seeders/
    └── DatabaseSeeder.cs          # Datos demo automáticos
```

---

## 🌐 API Endpoints

Base URL: `http://localhost:5000/api/v1`

### 🔑 Auth
| Método | Endpoint | Descripción | Auth |
|---|---|---|---|
| POST | `/auth/login` | Iniciar sesión | ❌ |
| POST | `/auth/register` | Registrar usuario | Admin |
| POST | `/auth/refresh` | Renovar token | ❌ |
| POST | `/auth/logout` | Cerrar sesión | ✅ |
| GET | `/auth/me` | Info del usuario actual | ✅ |

### 👥 Clientes
| Método | Endpoint | Descripción | Auth |
|---|---|---|---|
| GET | `/clientes` | Listar con paginación y búsqueda | ✅ |
| GET | `/clientes/:id` | Obtener por ID + mascotas | ✅ |
| POST | `/clientes` | Crear cliente | ✅ |
| PUT | `/clientes/:id` | Actualizar cliente | ✅ |
| DELETE | `/clientes/:id` | Soft delete | Admin |

### 🐾 Mascotas
| Método | Endpoint | Descripción |
|---|---|---|
| GET | `/mascotas` | Listar con filtros |
| GET | `/mascotas/:id` | Detalle completo |
| POST | `/mascotas` | Crear mascota |
| PUT | `/mascotas/:id` | Actualizar |
| POST | `/mascotas/:id/foto` | Subir foto |
| DELETE | `/mascotas/:id` | Soft delete |

### 📅 Citas
| Método | Endpoint | Descripción |
|---|---|---|
| GET | `/citas` | Listar con filtros |
| GET | `/citas/calendario` | Citas por rango de fechas |
| POST | `/citas` | Crear cita |
| PUT | `/citas/:id` | Actualizar |
| PATCH | `/citas/:id/estado` | Cambiar estado |
| DELETE | `/citas/:id` | Eliminar |

### 📋 Historial Médico
| Método | Endpoint | Descripción |
|---|---|---|
| GET | `/historial/mascota/:id` | Historial de mascota |
| POST | `/historial` | Registrar consulta |
| PUT | `/historial/:id` | Actualizar |
| DELETE | `/historial/:id` | Eliminar (Admin) |

### 📊 Dashboard
| Método | Endpoint | Descripción |
|---|---|---|
| GET | `/dashboard` | KPIs y estadísticas |

---

## 🧪 Tests

```bash
cd backend

# Opción 1: Crear proyecto de tests separado
dotnet new xunit -n VetSphereAPI.Tests -o Tests/VetSphereAPI.Tests
cd Tests/VetSphereAPI.Tests
dotnet add reference ../../VetSphereAPI.csproj
dotnet add package Moq
dotnet add package FluentAssertions
dotnet add package Microsoft.EntityFrameworkCore.InMemory

# Copiar Tests/VetSphereTests.cs al nuevo proyecto
# Ejecutar
dotnet test
```

---

## 🔒 Seguridad

- **BCrypt** para hash de contraseñas (cost factor 11)
- **JWT HS256** con expiración configurable
- **Refresh Tokens** rotativos con revocación
- **Rate Limiting** (100 req/min global, 10 intentos login/5min)
- **CORS** configurado solo para orígenes permitidos
- **FluentValidation** en todos los endpoints
- **Soft Delete** para preservar integridad referencial
- **SQL Injection** protegido por EF Core + queries parametrizadas

---

## 📦 Producción

### Backend
```bash
dotnet publish -c Release -o ./publish
```

Recuerda cambiar en `appsettings.json`:
- `JwtSettings:SecretKey` → clave segura de 64+ chars
- `ConnectionStrings` → servidor de producción
- Remover datos de seeder o usar solo en primera ejecución

### Frontend
```bash
npm run build
# Archivos listos en ./dist/
```

---

## 🐛 Solución de Problemas

**Error de conexión a SQL Server:**
```
Server=localhost\SQLEXPRESS;Database=VetSphereDB;Trusted_Connection=True;TrustServerCertificate=True;
```

**Puerto ocupado (backend):**
```bash
# Cambiar en Properties/launchSettings.json o
dotnet run --urls "http://localhost:5001"
```

**CORS error en frontend:**
Verificar que `CorsSettings:AllowedOrigins` en `appsettings.json` incluya `http://localhost:5173`

---

## 📝 Licencia

MIT — VetSphere Team 2024
