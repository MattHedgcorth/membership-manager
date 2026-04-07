namespace MembershipManager.API.Models.DTOs;

public class SetPasswordRequest
{
    public string Database { get; set; } = string.Empty;
    public Guid UserId { get; set; }
    public string NewPassword { get; set; } = string.Empty;
}
