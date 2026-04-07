namespace MembershipManager.API.Models;

public class AspNetUser
{
    public Guid ApplicationId { get; set; }
    public Guid UserId { get; set; }
    public string UserName { get; set; } = string.Empty;
    public string LoweredUserName { get; set; } = string.Empty;
    public string? MobileAlias { get; set; }
    public bool IsAnonymous { get; set; }
    public DateTime LastActivityDate { get; set; }
}
