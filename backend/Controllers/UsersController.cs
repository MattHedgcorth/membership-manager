using Microsoft.AspNetCore.Mvc;
using MembershipManager.API.Models.DTOs;
using MembershipManager.API.Services;
using System.Text.Json;

namespace MembershipManager.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class UsersController : ControllerBase
{
    /// <summary>
    /// Searches for users across databases
    /// </summary>
    [HttpGet("search")]
    public async Task<IActionResult> SearchUsers(
        [FromQuery] string? searchTerm = null,
        [FromQuery] string? database = null,
        [FromQuery] string? applicationName = null)
    {
        var connectionData = GetConnectionFromCookie();
        if (connectionData == null)
            return Unauthorized(new { message = "No active connection" });

        var results = await MembershipService.SearchUsers(
            connectionData.Server,
            connectionData.Username,
            connectionData.Password,
            connectionData.Encrypt,
            connectionData.TrustServerCertificate,
            searchTerm,
            database,
            applicationName
        );

        return Ok(results);
    }

    /// <summary>
    /// Gets detailed user information
    /// </summary>
    [HttpGet("{userId}")]
    public async Task<IActionResult> GetUser(Guid userId, [FromQuery] string database)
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

        var user = await MembershipService.GetUserDetail(connString, userId);

        if (user == null)
            return NotFound(new { message = "User not found" });

        return Ok(user);
    }

    /// <summary>
    /// Creates a new user
    /// </summary>
    [HttpPost]
    public async Task<IActionResult> CreateUser([FromBody] CreateUserRequest request)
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
            var userId = await MembershipService.CreateUser(connString, request);
            return Ok(new { userId, message = "User created successfully" });
        }
        catch (Exception ex)
        {
            return BadRequest(new { message = $"Failed to create user: {ex.Message}" });
        }
    }

    /// <summary>
    /// Updates user information
    /// </summary>
    [HttpPut("{userId}")]
    public async Task<IActionResult> UpdateUser(
        Guid userId,
        [FromQuery] string database,
        [FromBody] UpdateUserRequest request)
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
            await MembershipService.UpdateUser(connString, userId, request.Email, request.IsApproved);
            return Ok(new { message = "User updated successfully" });
        }
        catch (Exception ex)
        {
            return BadRequest(new { message = $"Failed to update user: {ex.Message}" });
        }
    }

    /// <summary>
    /// Sets user password
    /// </summary>
    [HttpPost("set-password")]
    public async Task<IActionResult> SetPassword([FromBody] SetPasswordRequest request)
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
            await MembershipService.SetPassword(connString, request.UserId, request.NewPassword);
            return Ok(new { message = "Password updated successfully" });
        }
        catch (Exception ex)
        {
            return BadRequest(new { message = $"Failed to set password: {ex.Message}" });
        }
    }

    /// <summary>
    /// Unlocks users
    /// </summary>
    [HttpPost("unlock")]
    public async Task<IActionResult> UnlockUsers([FromBody] UnlockUsersRequest request)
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
            await MembershipService.UnlockUsers(connString, request.UserIds);
            return Ok(new { message = "Users unlocked successfully" });
        }
        catch (Exception ex)
        {
            return BadRequest(new { message = $"Failed to unlock users: {ex.Message}" });
        }
    }

    /// <summary>
    /// Deletes users
    /// </summary>
    [HttpPost("delete")]
    public async Task<IActionResult> DeleteUsers([FromBody] DeleteUsersRequest request)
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
            await MembershipService.DeleteUsers(connString, request.UserIds);
            return Ok(new { message = "Users deleted successfully" });
        }
        catch (Exception ex)
        {
            return BadRequest(new { message = $"Failed to delete users: {ex.Message}" });
        }
    }

    /// <summary>
    /// Updates user roles
    /// </summary>
    [HttpPut("{userId}/roles")]
    public async Task<IActionResult> UpdateUserRoles(
        Guid userId,
        [FromQuery] string database,
        [FromBody] UpdateRolesRequest request)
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
            await MembershipService.UpdateUserRoles(connString, userId, request.RoleIds);
            return Ok(new { message = "User roles updated successfully" });
        }
        catch (Exception ex)
        {
            return BadRequest(new { message = $"Failed to update roles: {ex.Message}" });
        }
    }

    /// <summary>
    /// Updates user profile
    /// </summary>
    [HttpPut("{userId}/profile")]
    public async Task<IActionResult> UpdateProfile(
        Guid userId,
        [FromQuery] string database,
        [FromBody] UpdateProfileRequest request)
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
            await MembershipService.UpdateProfile(connString, userId, request.Properties);
            return Ok(new { message = "Profile updated successfully" });
        }
        catch (Exception ex)
        {
            return BadRequest(new { message = $"Failed to update profile: {ex.Message}" });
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

public class UpdateUserRequest
{
    public string? Email { get; set; }
    public bool IsApproved { get; set; }
}

public class UnlockUsersRequest
{
    public string Database { get; set; } = string.Empty;
    public List<Guid> UserIds { get; set; } = new();
}

public class DeleteUsersRequest
{
    public string Database { get; set; } = string.Empty;
    public List<Guid> UserIds { get; set; } = new();
}

public class UpdateRolesRequest
{
    public List<Guid> RoleIds { get; set; } = new();
}

public class UpdateProfileRequest
{
    public Dictionary<string, ProfileProperty> Properties { get; set; } = new();
}
