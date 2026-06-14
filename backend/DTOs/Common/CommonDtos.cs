namespace VetSphereAPI.DTOs.Common;

/// <summary>Respuesta paginada genérica.</summary>
public record PagedResponseDto<T>(
    IEnumerable<T> Data,
    int TotalItems,
    int TotalPages,
    int CurrentPage,
    int PageSize,
    bool HasNextPage,
    bool HasPreviousPage
);

/// <summary>Respuesta estándar de la API.</summary>
public record ApiResponseDto<T>(
    bool Success,
    string Message,
    T? Data,
    IEnumerable<string>? Errors = null
);

/// <summary>Parámetros de paginación y búsqueda.</summary>
public record QueryParamsDto(
    int Page = 1,
    int PageSize = 10,
    string? Search = null,
    string? SortBy = null,
    string? SortOrder = "asc"
);
