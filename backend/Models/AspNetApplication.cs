namespace MembershipManager.API.Models;

public class AspNetApplication
{
    public string ApplicationName { get; set; } = string.Empty;
    public string LoweredApplicationName { get; set; } = string.Empty;
    public Guid ApplicationId { get; set; }
    public string? Description { get; set; }
}
