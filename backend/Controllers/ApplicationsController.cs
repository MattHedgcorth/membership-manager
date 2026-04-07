using Microsoft.AspNetCore.Mvc;
using MembershipManager.API.Services;
using System.Text.Json;

namespace MembershipManager.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ApplicationsController : ControllerBase
{
    /// <summary>
    /// Gets all applications for a database
    /// </summary>
    [HttpGet]
    public async Task<IActionResult> GetApplications([FromQuery] string database)
    {
        var connectionData = GetConnectionFromCookie();
        if (connectionData == null)
            return Unauthorized(new { message = "No active connection" });

        var connString = ConnectionStringBuilder.BuildConnectionString(
            connectionData.Server,
            database,
            connectionData.Username,
            connectionData.Password,
            connectionData.Encrypt,
            connectionData.TrustServerCertificate
        );

        try
        {
            var applications = await MembershipService.GetApplications(connString);
            return Ok(applications);
        }
        catch (Exception ex)
        {
            return BadRequest(new { message = $"Failed to get applications: {ex.Message}" });
        }
    }

    /// <summary>
    /// Creates a new application
    /// </summary>
    [HttpPost]
    public async Task<IActionResult> CreateApplication([FromBody] CreateApplicationRequest request)
    {
        var connectionData = GetConnectionFromCookie();
        if (connectionData == null)
            return Unauthorized(new { message = "No active connection" });

        var connString = ConnectionStringBuilder.BuildConnectionString(
            connectionData.Server,
            request.Database,
            connectionData.Username,
            connectionData.Password,
            connectionData.Encrypt,
            connectionData.TrustServerCertificate
        );

        try
        {
            var applicationId = await MembershipService.CreateApplication(
                connString,
                request.ApplicationName,
                request.Description
            );

            return Ok(new { applicationId, message = "Application created successfully" });
        }
        catch (Exception ex)
        {
            return BadRequest(new { message = $"Failed to create application: {ex.Message}" });
        }
    }

    private ConnectionData? GetConnectionFromCookie()
    {
        if (!Request.Cookies.TryGetValue("MembershipConnection", out var cookieValue))
            return null;

        try
        {
            return JsonSerializer.Deserialize<ConnectionData>(cookieValue);
        }
        catch
        {
            return null;
        }
    }

    private class ConnectionData
    {
        public string Server { get; set; } = string.Empty;
        public string Username { get; set; } = string.Empty;
        public string Password { get; set; } = string.Empty;
        public bool Encrypt { get; set; }
        public bool TrustServerCertificate { get; set; }
    }
}

public class CreateApplicationRequest
{
    public string Database { get; set; } = string.Empty;
    public string ApplicationName { get; set; } = string.Empty;
    public string? Description { get; set; }
}
