-- ============================================================
-- VetSphere — Ejecutar en SSMS conectado al servidor BLEXSYY
-- Paso 1: Seleccionar la base "master" en el dropdown de SSMS
-- Paso 2: Pegar todo este script y ejecutar (F5)
-- ============================================================

USE master;
GO

-- Si la BD existe, cerrar conexiones activas y eliminarla
IF EXISTS (SELECT name FROM sys.databases WHERE name = 'VetSphereDB')
BEGIN
    ALTER DATABASE VetSphereDB SET SINGLE_USER WITH ROLLBACK IMMEDIATE;
    DROP DATABASE VetSphereDB;
    PRINT '✅ Base de datos VetSphereDB eliminada.';
END
ELSE
    PRINT '⚠️  VetSphereDB no existía, se procede a crear.';

-- Crear la BD limpia
CREATE DATABASE VetSphereDB;
PRINT '✅ Base de datos VetSphereDB creada limpiamente.';
PRINT '   Ahora ejecuta en PowerShell:';
PRINT '   dotnet ef database update';
PRINT '   dotnet run';
GO
