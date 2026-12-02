using System.Net;
using System.Text.Json;
using DeliveryPro.Domain.Exceptions;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace DeliveryPro.API.Middleware;

public class ExceptionHandlingMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<ExceptionHandlingMiddleware> _logger;

    public ExceptionHandlingMiddleware(RequestDelegate next, ILogger<ExceptionHandlingMiddleware> logger)
    {
        _next = next;
        _logger = logger;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await _next(context);
        }
        catch (DomainException ex)
        {
            _logger.LogWarning(ex, "Domain exception: {Message}", ex.Message);
            await WriteProblemAsync(context, ex.StatusCode, "Domain Error", ex.Message);
        }
        catch (DbUpdateConcurrencyException ex)
        {
            _logger.LogWarning(ex, "Concurrency conflict");
            await WriteProblemAsync(context, StatusCodes.Status409Conflict, "Concurrency Conflict",
                "The record was modified by another request. Please refresh and try again.");
        }
        catch (DbUpdateException ex)
        {
            _logger.LogWarning(ex, "Database update conflict");
            await WriteProblemAsync(context, StatusCodes.Status409Conflict, "Data Conflict",
                "The operation conflicts with existing data constraints.");
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Unhandled exception");
            await WriteProblemAsync(context, (int)HttpStatusCode.InternalServerError, "Server Error",
                "An unexpected error occurred.");
        }
    }

    private static Task WriteProblemAsync(HttpContext context, int statusCode, string title, string detail)
    {
        context.Response.ContentType = "application/problem+json";
        context.Response.StatusCode = statusCode;
        var problem = new ProblemDetails
        {
            Status = statusCode,
            Title = title,
            Detail = detail,
            Instance = context.Request.Path
        };
        problem.Extensions["message"] = detail;
        problem.Extensions["traceId"] = context.TraceIdentifier;
        problem.Extensions["timestampUtc"] = DateTime.UtcNow;
        return context.Response.WriteAsync(JsonSerializer.Serialize(problem));
    }
}
