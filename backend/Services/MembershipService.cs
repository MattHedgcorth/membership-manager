using Dapper;
using Microsoft.Data.SqlClient;
using MembershipManager.API.Models;
using MembershipManager.API.Models.DTOs;

namespace MembershipManager.API.Services;

public class MembershipService
{
    /// <summary>
    /// Discovers all databases on the SQL Server instance and validates which have the Membership schema
    /// </summary>
    public static async Task<List<DatabaseInfo>> DiscoverDatabases(string server, string username, string password, bool encrypt, bool trustCert)
    {
        var databases = new List<DatabaseInfo>();
        var systemDatabases = new[] { "master", "model", "msdb", "tempdb" };

        // Connect to master to get database list
        var masterConnString = ConnectionStringBuilder.BuildConnectionString(server, "master", username, password, encrypt, trustCert);

        using var masterConnection = new SqlConnection(masterConnString);
        await masterConnection.OpenAsync();

        // Get all databases
        var allDatabases = await masterConnection.QueryAsync<string>("SELECT name FROM sys.databases WHERE state = 0"); // state = 0 means ONLINE

        foreach (var dbName in allDatabases)
        {
            // Skip system databases
            if (systemDatabases.Contains(dbName, StringComparer.OrdinalIgnoreCase))
                continue;

            // Check if database has aspnet_Users table
            var hasSchema = await CheckMembershipSchema(server, dbName, username, password, encrypt, trustCert);

            databases.Add(new DatabaseInfo
            {
                Name = dbName,
                HasMembershipSchema = hasSchema
            });
        }

        return databases;
    }

    /// <summary>
    /// Validates that a database contains the aspnet_Users table (Membership schema check)
    /// </summary>
    public static async Task<bool> CheckMembershipSchema(string server, string database, string username, string password, bool encrypt, bool trustCert)
    {
        try
        {
            var connString = ConnectionStringBuilder.BuildConnectionString(server, database, username, password, encrypt, trustCert);
            using var connection = new SqlConnection(connString);
            await connection.OpenAsync();

            var tableExists = await connection.QueryFirstOrDefaultAsync<int>(
                @"SELECT COUNT(*) 
                  FROM INFORMATION_SCHEMA.TABLES 
                  WHERE TABLE_NAME = 'aspnet_Users'"
            );

            return tableExists > 0;
        }
        catch
        {
            return false;
        }
    }

    /// <summary>
    /// Tests database connection and validates Membership schema
    /// </summary>
    public static async Task<(bool Success, string Message)> TestConnection(ConnectionRequest request)
    {
        try
        {
            var connString = ConnectionStringBuilder.BuildConnectionString(request);
            using var connection = new SqlConnection(connString);
            await connection.OpenAsync();

            // Check for aspnet_Users table
            var hasSchema = await connection.QueryFirstOrDefaultAsync<int>(
                @"SELECT COUNT(*) 
                  FROM INFORMATION_SCHEMA.TABLES 
                  WHERE TABLE_NAME = 'aspnet_Users'"
            );

            if (hasSchema == 0)
            {
                return (false, "Database does not contain ASP.NET Membership schema (aspnet_Users table not found)");
            }

            return (true, "Connection successful and Membership schema validated");
        }
        catch (Exception ex)
        {
            return (false, $"Connection failed: {ex.Message}");
        }
    }

    /// <summary>
    /// Searches for users across one or all databases
    /// </summary>
    public static async Task<List<UserSearchResult>> SearchUsers(
        string server, 
        string username, 
        string password, 
        bool encrypt, 
        bool trustCert,
        string? searchTerm = null,
        string? specificDatabase = null,
        string? applicationName = null)
    {
        var results = new List<UserSearchResult>();
        var databases = new List<string>();

        if (!string.IsNullOrEmpty(specificDatabase))
        {
            databases.Add(specificDatabase);
        }
        else
        {
            // Search all databases with Membership schema
            var allDbs = await DiscoverDatabases(server, username, password, encrypt, trustCert);
            databases = allDbs.Where(db => db.HasMembershipSchema).Select(db => db.Name).ToList();
        }

        foreach (var dbName in databases)
        {
            try
            {
                var connString = ConnectionStringBuilder.BuildConnectionString(server, dbName, username, password, encrypt, trustCert);
                using var connection = new SqlConnection(connString);
                await connection.OpenAsync();

                var sql = @"
                    SELECT 
                        u.UserId,
                        u.UserName,
                        m.Email,
                        m.LastLoginDate,
                        u.ApplicationId,
                        a.ApplicationName,
                        m.IsLockedOut,
                        m.IsApproved
                    FROM aspnet_Users u
                    INNER JOIN aspnet_Membership m ON u.UserId = m.UserId
                    INNER JOIN aspnet_Applications a ON u.ApplicationId = a.ApplicationId
                    WHERE 1=1";

                var parameters = new DynamicParameters();

                if (!string.IsNullOrEmpty(searchTerm))
                {
                    sql += " AND (u.UserName LIKE @SearchTerm OR m.Email LIKE @SearchTerm)";
                    parameters.Add("SearchTerm", $"%{searchTerm}%");
                }

                if (!string.IsNullOrEmpty(applicationName))
                {
                    sql += " AND a.ApplicationName = @ApplicationName";
                    parameters.Add("ApplicationName", applicationName);
                }

                sql += " ORDER BY u.UserName";

                var users = await connection.QueryAsync<UserSearchResult>(sql, parameters);

                foreach (var user in users)
                {
                    user.DatabaseName = dbName;
                    results.Add(user);
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Error searching database {dbName}: {ex.Message}");
            }
        }

        return results;
    }

    /// <summary>
    /// Gets detailed user information including roles and profile
    /// </summary>
    public static async Task<UserDetailDto?> GetUserDetail(string connString, Guid userId)
    {
        using var connection = new SqlConnection(connString);
        await connection.OpenAsync();

        var sql = @"
            SELECT 
                u.UserId,
                u.UserName,
                u.ApplicationId,
                a.ApplicationName,
                m.Email,
                m.IsApproved,
                m.IsLockedOut,
                m.CreateDate,
                m.LastLoginDate
            FROM aspnet_Users u
            INNER JOIN aspnet_Membership m ON u.UserId = m.UserId
            INNER JOIN aspnet_Applications a ON u.ApplicationId = a.ApplicationId
            WHERE u.UserId = @UserId";

        var user = await connection.QueryFirstOrDefaultAsync<UserDetailDto>(sql, new { UserId = userId });

        if (user == null)
            return null;

        // Get roles
        var rolesSql = @"
            SELECT RoleId 
            FROM aspnet_UsersInRoles 
            WHERE UserId = @UserId";
        
        var roleIds = await connection.QueryAsync<Guid>(rolesSql, new { UserId = userId });
        user.RoleIds = roleIds.ToList();

        // Get profile
        var profileSql = @"
            SELECT PropertyNames, PropertyValuesString 
            FROM aspnet_Profile 
            WHERE UserId = @UserId";
        
        var profile = await connection.QueryFirstOrDefaultAsync<AspNetProfile>(profileSql, new { UserId = userId });
        
        if (profile != null)
        {
            user.ProfileProperties = ProfileParser.ParseProfile(profile.PropertyNames, profile.PropertyValuesString);
        }

        return user;
    }

    /// <summary>
    /// Gets all applications for a database
    /// </summary>
    public static async Task<List<AspNetApplication>> GetApplications(string connString)
    {
        using var connection = new SqlConnection(connString);
        await connection.OpenAsync();

        var sql = "SELECT * FROM aspnet_Applications ORDER BY ApplicationName";
        var apps = await connection.QueryAsync<AspNetApplication>(sql);
        return apps.ToList();
    }

    /// <summary>
    /// Gets all roles for an application
    /// </summary>
    public static async Task<List<AspNetRole>> GetRoles(string connString, Guid applicationId)
    {
        using var connection = new SqlConnection(connString);
        await connection.OpenAsync();

        var sql = "SELECT * FROM aspnet_Roles WHERE ApplicationId = @ApplicationId ORDER BY RoleName";
        var roles = await connection.QueryAsync<AspNetRole>(sql, new { ApplicationId = applicationId });
        return roles.ToList();
    }

    /// <summary>
    /// Creates a new user
    /// </summary>
    public static async Task<Guid> CreateUser(string connString, CreateUserRequest request)
    {
        using var connection = new SqlConnection(connString);
        await connection.OpenAsync();

        var userId = Guid.NewGuid();
        var now = DateTime.UtcNow;
        var (hashedPassword, salt) = PasswordHasher.HashPassword(request.Password);

        // Insert into aspnet_Users
        await connection.ExecuteAsync(@"
            INSERT INTO aspnet_Users (ApplicationId, UserId, UserName, LoweredUserName, IsAnonymous, LastActivityDate)
            VALUES (@ApplicationId, @UserId, @UserName, @LoweredUserName, 0, @LastActivityDate)",
            new
            {
                request.ApplicationId,
                UserId = userId,
                request.UserName,
                LoweredUserName = request.UserName.ToLower(),
                LastActivityDate = now
            });

        // Insert into aspnet_Membership
        await connection.ExecuteAsync(@"
            INSERT INTO aspnet_Membership (
                ApplicationId, UserId, Password, PasswordFormat, PasswordSalt,
                Email, LoweredEmail, IsApproved, IsLockedOut, CreateDate,
                LastLoginDate, LastPasswordChangedDate, LastLockoutDate,
                FailedPasswordAttemptCount, FailedPasswordAttemptWindowStart,
                FailedPasswordAnswerAttemptCount, FailedPasswordAnswerAttemptWindowStart
            )
            VALUES (
                @ApplicationId, @UserId, @Password, 1, @PasswordSalt,
                @Email, @LoweredEmail, @IsApproved, 0, @CreateDate,
                @CreateDate, @CreateDate, @CreateDate,
                0, @CreateDate, 0, @CreateDate
            )",
            new
            {
                request.ApplicationId,
                UserId = userId,
                Password = hashedPassword,
                PasswordSalt = salt,
                request.Email,
                LoweredEmail = request.Email?.ToLower(),
                request.IsApproved,
                CreateDate = now
            });

        return userId;
    }

    /// <summary>
    /// Updates user information
    /// </summary>
    public static async Task UpdateUser(string connString, Guid userId, string? email, bool isApproved)
    {
        using var connection = new SqlConnection(connString);
        await connection.OpenAsync();

        await connection.ExecuteAsync(@"
            UPDATE aspnet_Membership 
            SET Email = @Email, LoweredEmail = @LoweredEmail, IsApproved = @IsApproved
            WHERE UserId = @UserId",
            new
            {
                UserId = userId,
                Email = email,
                LoweredEmail = email?.ToLower(),
                IsApproved = isApproved
            });
    }

    /// <summary>
    /// Sets a new password for a user (bypasses complexity requirements)
    /// </summary>
    public static async Task SetPassword(string connString, Guid userId, string newPassword)
    {
        using var connection = new SqlConnection(connString);
        await connection.OpenAsync();

        var (hashedPassword, salt) = PasswordHasher.HashPassword(newPassword);

        await connection.ExecuteAsync(@"
            UPDATE aspnet_Membership 
            SET Password = @Password, PasswordSalt = @PasswordSalt, LastPasswordChangedDate = @Now
            WHERE UserId = @UserId",
            new
            {
                UserId = userId,
                Password = hashedPassword,
                PasswordSalt = salt,
                Now = DateTime.UtcNow
            });
    }

    /// <summary>
    /// Unlocks user accounts
    /// </summary>
    public static async Task UnlockUsers(string connString, List<Guid> userIds)
    {
        using var connection = new SqlConnection(connString);
        await connection.OpenAsync();

        await connection.ExecuteAsync(@"
            UPDATE aspnet_Membership 
            SET IsLockedOut = 0, FailedPasswordAttemptCount = 0, FailedPasswordAnswerAttemptCount = 0
            WHERE UserId IN @UserIds",
            new { UserIds = userIds });
    }

    /// <summary>
    /// Deletes users
    /// </summary>
    public static async Task DeleteUsers(string connString, List<Guid> userIds)
    {
        using var connection = new SqlConnection(connString);
        await connection.OpenAsync();

        // Delete in correct order due to foreign keys
        await connection.ExecuteAsync("DELETE FROM aspnet_UsersInRoles WHERE UserId IN @UserIds", new { UserIds = userIds });
        await connection.ExecuteAsync("DELETE FROM aspnet_Profile WHERE UserId IN @UserIds", new { UserIds = userIds });
        await connection.ExecuteAsync("DELETE FROM aspnet_Membership WHERE UserId IN @UserIds", new { UserIds = userIds });
        await connection.ExecuteAsync("DELETE FROM aspnet_Users WHERE UserId IN @UserIds", new { UserIds = userIds });
    }

    /// <summary>
    /// Updates user roles
    /// </summary>
    public static async Task UpdateUserRoles(string connString, Guid userId, List<Guid> roleIds)
    {
        using var connection = new SqlConnection(connString);
        await connection.OpenAsync();

        // Remove existing roles
        await connection.ExecuteAsync("DELETE FROM aspnet_UsersInRoles WHERE UserId = @UserId", new { UserId = userId });

        // Add new roles
        if (roleIds.Any())
        {
            var insertSql = "INSERT INTO aspnet_UsersInRoles (UserId, RoleId) VALUES (@UserId, @RoleId)";
            foreach (var roleId in roleIds)
            {
                await connection.ExecuteAsync(insertSql, new { UserId = userId, RoleId = roleId });
            }
        }
    }

    /// <summary>
    /// Updates user profile
    /// </summary>
    public static async Task UpdateProfile(string connString, Guid userId, Dictionary<string, ProfileProperty> properties)
    {
        using var connection = new SqlConnection(connString);
        await connection.OpenAsync();

        var (propertyNames, propertyValues) = ProfileParser.SerializeProfile(properties);

        // Check if profile exists
        var exists = await connection.QueryFirstOrDefaultAsync<int>(
            "SELECT COUNT(*) FROM aspnet_Profile WHERE UserId = @UserId",
            new { UserId = userId });

        if (exists > 0)
        {
            await connection.ExecuteAsync(@"
                UPDATE aspnet_Profile 
                SET PropertyNames = @PropertyNames, 
                    PropertyValuesString = @PropertyValuesString,
                    LastUpdatedDate = @Now
                WHERE UserId = @UserId",
                new
                {
                    UserId = userId,
                    PropertyNames = propertyNames,
                    PropertyValuesString = propertyValues,
                    Now = DateTime.UtcNow
                });
        }
        else
        {
            await connection.ExecuteAsync(@"
                INSERT INTO aspnet_Profile (UserId, PropertyNames, PropertyValuesString, PropertyValuesBinary, LastUpdatedDate)
                VALUES (@UserId, @PropertyNames, @PropertyValuesString, 0x, @Now)",
                new
                {
                    UserId = userId,
                    PropertyNames = propertyNames,
                    PropertyValuesString = propertyValues,
                    Now = DateTime.UtcNow
                });
        }
    }

    /// <summary>
    /// Creates a new application
    /// </summary>
    public static async Task<Guid> CreateApplication(string connString, string applicationName, string? description)
    {
        using var connection = new SqlConnection(connString);
        await connection.OpenAsync();

        var applicationId = Guid.NewGuid();

        await connection.ExecuteAsync(@"
            INSERT INTO aspnet_Applications (ApplicationName, LoweredApplicationName, ApplicationId, Description)
            VALUES (@ApplicationName, @LoweredApplicationName, @ApplicationId, @Description)",
            new
            {
                ApplicationName = applicationName,
                LoweredApplicationName = applicationName.ToLower(),
                ApplicationId = applicationId,
                Description = description
            });

        return applicationId;
    }

    /// <summary>
    /// Creates a new role
    /// </summary>
    public static async Task<Guid> CreateRole(string connString, Guid applicationId, string roleName, string? description)
    {
        using var connection = new SqlConnection(connString);
        await connection.OpenAsync();

        var roleId = Guid.NewGuid();

        await connection.ExecuteAsync(@"
            INSERT INTO aspnet_Roles (ApplicationId, RoleId, RoleName, LoweredRoleName, Description)
            VALUES (@ApplicationId, @RoleId, @RoleName, @LoweredRoleName, @Description)",
            new
            {
                ApplicationId = applicationId,
                RoleId = roleId,
                RoleName = roleName,
                LoweredRoleName = roleName.ToLower(),
                Description = description
            });

        return roleId;
    }

    /// <summary>
    /// Deletes a role and cascades to UsersInRoles
    /// </summary>
    public static async Task DeleteRole(string connString, Guid roleId)
    {
        using var connection = new SqlConnection(connString);
        await connection.OpenAsync();

        // Cascade delete
        await connection.ExecuteAsync("DELETE FROM aspnet_UsersInRoles WHERE RoleId = @RoleId", new { RoleId = roleId });
        await connection.ExecuteAsync("DELETE FROM aspnet_Roles WHERE RoleId = @RoleId", new { RoleId = roleId });
    }
}
