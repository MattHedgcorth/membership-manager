namespace MembershipManager.API.Models;

public class AspNetProfile
{
    public Guid UserId { get; set; }
    public string PropertyNames { get; set; } = string.Empty;
    public string PropertyValuesString { get; set; } = string.Empty;
    public byte[] PropertyValuesBinary { get; set; } = Array.Empty<byte>();
    public DateTime LastUpdatedDate { get; set; }
}
