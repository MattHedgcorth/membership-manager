using Microsoft.AspNetCore.Mvc;
using MembershipManager.API.Services;
using System.Text.Json;

namespace MembershipManager.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class RolesController : ControllerBase
{
    /// <summary>
    /// Gets all roles for an application
    /// </summary>
    [HttpGet]
    public async Task<IActionResult> GetRoles([FromQuery] string database, [FromQuery] Guid applicationId)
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
            var roles = await MembershipService.GetRoles(connString, applicationId);
            return Ok(roles);
        }
        catch (Exception ex)
        {
            return BadRequest(new { message = $"Failed to get roles: {ex.Message}" });
        }
    }

    /// <summary>
    /// Creates a new role
    /// </summary>
    [HttpPost]
    public async Task<IActionResult> CreateRole([FromBody] CreateRoleRequest request)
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
            var roleId = await MembershipService.CreateRole(
                connString,
                request.ApplicationId,
                request.RoleName,
                request.Description
            );

            return Ok(new { roleId, message = "Role created successfully" });
        }
        catch (Exception ex)
        {
            return BadRequest(new { message = $"Failed to create role: {ex.Message}" });
        }
    }

    /// <summary>
    /// Deletes a role (cascades to UsersInRoles)
    /// </summary>
    [HttpDelete("{roleId}")]
    public async Task<IActionResult> DeleteRole(Guid roleId, [FromQuery] string database)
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
            await MembershipService.DeleteRole(connString, roleId);
            return Ok(new { message = "Role deleted successfully" });
        }
        catch (Exception ex)
        {
            return BadRequest(new { message = $"Failed to delete role: {ex.Message}" });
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

public class CreateRoleRequest
{
    public string Database { get; set; } = string.Empty;
    public Guid ApplicationId { get; set; }
    public string RoleName { get; set; } = string.Empty;
    public string? Description { get; set; }
}
