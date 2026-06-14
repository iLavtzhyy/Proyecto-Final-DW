// ============================================================
//  VetSphere — Tests unitarios
//  Estos tests requieren un proyecto xUnit separado.
//
//  Para ejecutarlos:
//    cd VetSphere/backend
//    dotnet new xunit -n VetSphereAPI.Tests -o Tests/Project
//    cd Tests/Project
//    dotnet add reference ../../VetSphereAPI.csproj
//    dotnet add package Moq
//    dotnet add package FluentAssertions
//    dotnet add package Microsoft.EntityFrameworkCore.InMemory
//    dotnet test
//
//  Este archivo es solo documentación. No se compila con el
//  proyecto principal para evitar dependencias de test en producción.
// ============================================================

/*
TESTS DISPONIBLES:

AuthServiceTests
  - Login_ConCredencialesValidas_RetornaAuthResponse
  - Login_ConPasswordIncorrecta_FallaVerificacion
  - Login_ConUsuarioInactivo_BloqueoAcceso
  - GenerarPasswordHash_EsDistintoAlOriginal
  - RolesUsuario_SonValidos (Admin, Veterinario, Recepcion)

JwtServiceTests
  - GenerateAccessToken_RetornaTokenConTresPartes
  - GenerateRefreshToken_CadaTokenEsUnico

RefreshTokenTests
  - IsActive_NoExpiradoNoRevocado_RetornaTrue
  - IsActive_Expirado_RetornaFalse
  - IsActive_Revocado_RetornaFalse

MascotaTests
  - EdadAnios_CalculaCorrectamente
  - EdadAnios_SinFechaNacimiento_RetornaNull

BaseEntityTests
  - SoftDelete_MarcaIsDeletedYFecha
  - NuevoRegistro_TieneIsDeletedFalse
*/
