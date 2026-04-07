using MembershipManager.API.Models.DTOs;
using Microsoft.Data.SqlClient;

namespace MembershipManager.API.Services;

public class ConnectionStringBuilder
{
    public static string BuildConnectionString(ConnectionRequest request)
    {
        var builder = new SqlConnectionStringBuilder
        {
            DataSource = request.Server,
            InitialCatalog = request.Database,
            UserID = request.Username,
            Password = request.Password,
            Encrypt = request.Encrypt,
            TrustServerCertificate = request.TrustServerCertificate,
            ConnectTimeout = 30
        };

        return builder.ConnectionString;
    }

    public static string BuildConnectionString(string server, string database, string username, string password, bool encrypt, bool trustCert)
    {
        var builder = new SqlConnectionStringBuilder
        {
            DataSource = server,
            InitialCatalog = database,
            UserID = username,
            Password = password,
            Encrypt = encrypt,
            TrustServerCertificate = trustCert,
            ConnectTimeout = 30
        };

        return builder.ConnectionString;
    }
}
