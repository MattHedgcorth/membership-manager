namespace MembershipManager.API.Models.DTOs;

public class UserSearchResult
{
    public string DatabaseName { get; set; } = string.Empty;
    public Guid UserId { get; set; }
    public string UserName { get; set; } = string.Empty;
    public string? Email { get; set; }
    public DateTime LastLoginDate { get; set; }
    public Guid ApplicationId { get; set; }
    public string ApplicationName { get; set; } = string.Empty;
    public bool IsLockedOut { get; set; }
    public bool IsApproved { get; set; }
}
