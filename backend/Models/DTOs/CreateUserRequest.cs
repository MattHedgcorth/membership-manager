namespace MembershipManager.API.Models.DTOs;

public class CreateUserRequest
{
    public string Database { get; set; } = string.Empty;
    public Guid ApplicationId { get; set; }
    public string UserName { get; set; } = string.Empty;
    public string Password { get; set; } = string.Empty;
    public string? Email { get; set; }
    public bool IsApproved { get; set; } = true;
}
