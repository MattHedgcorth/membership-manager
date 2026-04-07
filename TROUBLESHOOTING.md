# Troubleshooting Guide

## Backend Issues

### Issue: Backend crashes with Swagger/OpenAPI error

**Error Message:**
```
System.Reflection.ReflectionTypeLoadException: Unable to load one or more of the requested types.
Could not load type 'Microsoft.OpenApi.Any.IOpenApiAny'...
```

**Solution:**
This has been fixed. Swagger has been removed from [`Program.cs`](backend/Program.cs) as it's not essential for the application.

### Issue: Port 5000 already in use

**Error Message:**
```
Unable to bind to http://localhost:5000 on the IPv4 loopback interface: 'Address already in use'.
```

**Solution:**
The application is configured to use **port 5013** (not 5000). Check [`launchSettings.json`](backend/Properties/launchSettings.json).

If port 5013 is also in use, you can:

**Windows:**
```cmd
netstat -ano | findstr :5013
taskkill /PID <PID> /F
```

**Linux/Mac:**
```bash
lsof -ti:5013 | xargs kill -9
```

Or change the port in [`launchSettings.json`](backend/Properties/launchSettings.json):
```json
"applicationUrl": "http://localhost:YOUR_PORT"
```

And update [`frontend/src/services/api.js`](frontend/src/services/api.js):
```javascript
const API_BASE_URL = 'http://localhost:YOUR_PORT/api';
```

### Issue: CORS errors in browser console

**Error Message:**
```
Access to XMLHttpRequest at 'http://localhost:5013/api/...' from origin 'http://localhost:5173' 
has been blocked by CORS policy
```

**Solution:**
1. Ensure the backend is running on port 5013
2. Ensure the frontend is running on port 5173
3. Check that CORS is configured in [`Program.cs`](backend/Program.cs) with the correct origins

## Frontend Issues

### Issue: "No active connection" error

**Symptoms:**
- Redirected back to connection page
- Error message: "No active connection"

**Solution:**
1. Ensure cookies are enabled in your browser
2. Check that the backend is running
3. Verify you successfully tested the connection first
4. Clear browser cookies and try connecting again

### Issue: API calls fail with 401 Unauthorized

**Solution:**
The session cookie may have expired (8-hour timeout). Disconnect and reconnect to create a new session.

### Issue: Database not appearing in dropdown

**Symptoms:**
- Database exists but doesn't show in "Search All Databases" dropdown

**Solution:**
The database must contain the `aspnet_Users` table. Verify with:
```sql
SELECT COUNT(*) 
FROM INFORMATION_SCHEMA.TABLES 
WHERE TABLE_NAME = 'aspnet_Users'
```

If the table doesn't exist, the database doesn't have ASP.NET Membership schema.

### Issue: Profile properties not displaying

**Symptoms:**
- User detail page shows no profile properties
- Profile section is empty

**Possible Causes:**
1. User has no profile data in `aspnet_Profile` table
2. PropertyNames or PropertyValuesString are malformed

**Solution:**
Check the profile data:
```sql
SELECT PropertyNames, PropertyValuesString 
FROM aspnet_Profile 
WHERE UserId = 'YOUR_USER_GUID'
```

Expected format:
```
PropertyNames: Name:Type:StartPos:Length:Name:Type:StartPos:Length...
PropertyValuesString: concatenated values
```

## Database Connection Issues

### Issue: Login failed for user

**Error Message:**
```
Connection failed: Login failed for user 'username'
```

**Solutions:**
1. Verify SQL Server is running
2. Check username/password are correct
3. Ensure SQL Server authentication is enabled (if using SQL auth)
4. For Windows auth, use format: `DOMAIN\username`

### Issue: "Search All" feature not working

**Error Message:**
```
Failed to load databases
```

**Solution:**
Your SQL account needs `VIEW ANY DATABASE` permission:

```sql
USE master;
GRANT VIEW ANY DATABASE TO [your_username];
```

Without this permission, the app can only see databases you explicitly have access to.

### Issue: Cannot create users

**Error Message:**
```
Failed to create user: Cannot insert duplicate key...
```

**Solution:**
A user with that username already exists in the application. Usernames must be unique per application.

## Performance Issues

### Issue: Search is slow across all databases

**Solution:**
1. Use specific database selection instead of "Search All"
2. Add indexes to `aspnet_Users` and `aspnet_Membership` tables:

```sql
CREATE INDEX IX_aspnet_Users_UserName ON aspnet_Users(LoweredUserName);
CREATE INDEX IX_aspnet_Membership_Email ON aspnet_Membership(LoweredEmail);
```

### Issue: Large profile data causes timeouts

**Solution:**
The profile parser handles large blobs, but very large profiles (>1MB) may cause issues. Consider:
1. Increasing request timeout in [`Program.cs`](backend/Program.cs)
2. Optimizing profile data structure
3. Removing unused profile properties

## Development Issues

### Issue: Hot reload not working

**Frontend:**
```bash
# Stop the dev server (Ctrl+C)
# Clear node_modules and reinstall
rm -rf node_modules
npm install
npm run dev
```

**Backend:**
```bash
# Clean and rebuild
dotnet clean
dotnet build
dotnet run
```

### Issue: Changes not reflecting

**Solution:**
1. Hard refresh browser (Ctrl+Shift+R or Cmd+Shift+R)
2. Clear browser cache
3. Check browser console for errors
4. Verify both backend and frontend are running

## Common Mistakes

### ❌ Wrong: Trying to edit roles before creating user
The "Roles" and "Profile" buttons are disabled until the user is created.

### ❌ Wrong: Using "Search All" without VIEW ANY DATABASE permission
You'll only see databases you have explicit access to.

### ❌ Wrong: Expecting password complexity validation
The app bypasses all password complexity requirements - this is intentional for legacy system management.

### ❌ Wrong: Trying to connect to a database without Membership schema
The connection test will fail if `aspnet_Users` table doesn't exist.

## Still Having Issues?

1. Check the browser console (F12) for JavaScript errors
2. Check the backend terminal for .NET exceptions
3. Verify all prerequisites are installed (see [README.md](README.md))
4. Ensure you're using .NET 6+ and Node.js 16+
5. Try the Quick Start guide: [QUICKSTART.md](QUICKSTART.md)

## Getting Help

If you're still experiencing issues:
1. Check existing GitHub issues
2. Create a new issue with:
   - Error message (full stack trace)
   - Steps to reproduce
   - Your environment (.NET version, Node version, OS)
   - Browser and version (for frontend issues)
