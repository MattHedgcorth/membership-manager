namespace MembershipManager.API.Models;

public class AspNetRole
{
    public Guid ApplicationId { get; set; }
    public Guid RoleId { get; set; }
    public string RoleName { get; set; } = string.Empty;
    public string LoweredRoleName { get; set; } = string.Empty;
    public string? Description { get; set; }
}
