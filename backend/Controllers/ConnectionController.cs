using Microsoft.AspNetCore.Mvc;
using MembershipManager.API.Models.DTOs;
using MembershipManager.API.Services;
using System.Text.Json;

namespace MembershipManager.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ConnectionController : ControllerBase
{
    /// <summary>
    /// Tests database connection and validates Membership schema
    /// </summary>
    [HttpPost("test")]
    public async Task<IActionResult> TestConnection([FromBody] ConnectionRequest request)
    {
        var (success, message) = await MembershipService.TestConnection(request);

        if (success)
        {
            // Store connection info in secure HttpOnly cookie
            var cookieOptions = new CookieOptions
            {
                HttpOnly = true,
                Secure = true,
                SameSite = SameSiteMode.Strict,
                Expires = DateTimeOffset.UtcNow.AddHours(8)
            };

            var connectionData = JsonSerializer.Serialize(new
            {
                request.Server,
                request.Username,
                request.Password,
                request.Encrypt,
                request.TrustServerCertificate
            });

            Response.Cookies.Append("MembershipConnection", connectionData, cookieOptions);

            return Ok(new { success = true, message });
        }

        return BadRequest(new { success = false, message });
    }

    /// <summary>
    /// Discovers all databases with Membership schema
    /// </summary>
    [HttpGet("databases")]
    public async Task<IActionResult> GetDatabases()
    {
        var connectionData = GetConnectionFromCookie();
        if (connectionData == null)
            return Unauthorized(new { message = "No active connection" });

        var databases = await MembershipService.DiscoverDatabases(
            connectionData.Server,
            connectionData.Username,
            connectionData.Password,
            connectionData.Encrypt,
            connectionData.TrustServerCertificate
        );

        return Ok(databases);
    }

    /// <summary>
    /// Disconnects and clears session
    /// </summary>
    [HttpPost("disconnect")]
    public IActionResult Disconnect()
    {
        Response.Cookies.Delete("MembershipConnection");
        return Ok(new { message = "Disconnected successfully" });
    }

    /// <summary>
    /// Checks if there's an active connection
    /// </summary>
    [HttpGet("status")]
    public IActionResult GetStatus()
    {
        var connectionData = GetConnectionFromCookie();
        if (connectionData == null)
            return Ok(new { connected = false });

        return Ok(new { connected = true, server = connectionData.Server });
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
