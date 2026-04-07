using System.Security.Cryptography;
using System.Text;

namespace MembershipManager.API.Services;

/// <summary>
/// Handles password hashing compatible with legacy ASP.NET Membership
/// </summary>
public class PasswordHasher
{
    /// <summary>
    /// Generates a new password hash using SHA1 (legacy format)
    /// PasswordFormat: 1 = Hashed
    /// </summary>
    public static (string HashedPassword, string Salt) HashPassword(string password)
    {
        // Generate random salt
        var saltBytes = new byte[16];
        using (var rng = RandomNumberGenerator.Create())
        {
            rng.GetBytes(saltBytes);
        }
        var salt = Convert.ToBase64String(saltBytes);

        // Hash password with salt
        var passwordBytes = Encoding.Unicode.GetBytes(password);
        var saltBytesDecoded = Convert.FromBase64String(salt);
        var combinedBytes = new byte[saltBytesDecoded.Length + passwordBytes.Length];
        
        Buffer.BlockCopy(saltBytesDecoded, 0, combinedBytes, 0, saltBytesDecoded.Length);
        Buffer.BlockCopy(passwordBytes, 0, combinedBytes, saltBytesDecoded.Length, passwordBytes.Length);

        using var sha1 = SHA1.Create();
        var hashBytes = sha1.ComputeHash(combinedBytes);
        var hashedPassword = Convert.ToBase64String(hashBytes);

        return (hashedPassword, salt);
    }

    /// <summary>
    /// Verifies a password against a hash
    /// </summary>
    public static bool VerifyPassword(string password, string hashedPassword, string salt)
    {
        var passwordBytes = Encoding.Unicode.GetBytes(password);
        var saltBytes = Convert.FromBase64String(salt);
        var combinedBytes = new byte[saltBytes.Length + passwordBytes.Length];
        
        Buffer.BlockCopy(saltBytes, 0, combinedBytes, 0, saltBytes.Length);
        Buffer.BlockCopy(passwordBytes, 0, combinedBytes, saltBytes.Length, passwordBytes.Length);

        using var sha1 = SHA1.Create();
        var hashBytes = sha1.ComputeHash(combinedBytes);
        var computedHash = Convert.ToBase64String(hashBytes);

        return computedHash == hashedPassword;
    }
}
