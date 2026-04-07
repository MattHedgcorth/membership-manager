namespace MembershipManager.API.Models.DTOs;

public class ConnectionRequest
{
    public string Server { get; set; } = string.Empty;
    public string Database { get; set; } = string.Empty;
    public string ApplicationName { get; set; } = string.Empty;
    public string Username { get; set; } = string.Empty;
    public string Password { get; set; } = string.Empty;
    public bool Encrypt { get; set; }
    public bool TrustServerCertificate { get; set; }
}
