# Legacy Membership Manager (v1.1)

A modern, full-stack administrative tool for managing legacy ASP.NET Membership (SQLMembershipProvider) data. Built with React and .NET 6+ Core, featuring a professional technical aesthetic with glassmorphism UI elements and real-time working indicators.

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![.NET](https://img.shields.io/badge/.NET-6.0+-purple.svg)
![React](https://img.shields.io/badge/React-18+-blue.svg)

## 🌟 Features

### Core Functionality
- **Database Discovery & Validation**: Automatically scans SQL Server instances and validates databases for ASP.NET Membership schema
- **Secure Session Management**: HttpOnly cookie-based authentication for secure connection persistence
- **Profile Blob Parsing**: Advanced utility to parse and edit PropertyNames/PropertyValuesString blobs from aspnet_Profile table
- **Cross-Database Search**: Search users across all databases with validated Membership schema
- **Password Management**: Direct password setting that bypasses provider complexity requirements
- **Role Management**: Full CRUD operations for roles with cascade delete support
- **Application Management**: Create and manage ASP.NET applications

### User Interface
- **Glassmorphism Design**: Modern, translucent UI elements with backdrop blur effects
- **Fluid Animations**: Smooth transitions and hover effects throughout the application
- **Real-time Indicators**: Loading spinners and status messages for all background operations
- **Responsive Layout**: Optimized for various screen sizes
- **Interactive Tooltips**: Hover over usernames and applications to view GUIDs

## 📸 Screenshots

### Database Connection
![Database Connection](screenshots/connect.png)
*Connect to SQL Server instances and select databases with ASP.NET Membership schema*

### Find Users
![Find Users](screenshots/find-user.png)
*Search and browse users across databases with advanced filtering*

### Create New User
![Create New User](screenshots/new-user.png)
*Add new users with customizable profile properties*

### Edit User Details
![Edit User](screenshots/edit-user.png)
*Manage user information, passwords, roles, and profile data*

### Role Management
![Role Management](screenshots/roles.png)
*Create and manage roles with cascade delete support*

### Application Management
![Application Management](screenshots/applications.png)
*View and create ASP.NET applications*

## 📋 Prerequisites

Before you begin, ensure you have the following installed:

- **.NET 6+ SDK**: [Download here](https://dotnet.microsoft.com/download)
- **Node.js** (v16 or higher): [Download here](https://nodejs.org/)
- **SQL Server** with appropriate permissions:
  - `VIEW ANY DATABASE` permission (required for "Search All Databases" feature)
  - Read/Write access to target databases

## 🚀 Installation

### 1. Clone the Repository

```bash
git clone <repository-url>
cd membership-manager
```

### 2. Backend Setup

```bash
cd backend
dotnet restore
dotnet build
```

### 3. Frontend Setup

```bash
cd frontend
npm install
```

## 🏃 Running the Application

### Start the Backend API

```bash
cd backend
dotnet run
```

The API will start on `http://localhost:5000` (or `https://localhost:5001` for HTTPS).

### Start the Frontend

In a separate terminal:

```bash
cd frontend
npm run dev
```

The React application will start on `http://localhost:5173`.

### Access the Application

Open your browser and navigate to `http://localhost:5173`.

## 🔧 Configuration

### Backend Configuration

The backend uses the following default settings in [`Program.cs`](backend/Program.cs):

- **CORS**: Configured to allow requests from `http://localhost:5173` and `http://localhost:3000`
- **Cookies**: Secure, HttpOnly cookies with 8-hour expiration
- **API Port**: 5000 (HTTP) / 5001 (HTTPS)

### Frontend Configuration

The frontend API base URL is configured in [`src/services/api.js`](frontend/src/services/api.js):

```javascript
const API_BASE_URL = 'http://localhost:5000/api';
```

Modify this if your backend runs on a different port.

## 📚 Implementation Notes

### Database Schema Validation

The application implements a robust schema validation system to prevent runtime errors:

```csharp
public static async Task<bool> CheckMembershipSchema(
    string server, string database, string username, 
    string password, bool encrypt, bool trustCert)
{
    var connString = ConnectionStringBuilder.BuildConnectionString(
        server, database, username, password, encrypt, trustCert);
    
    using var connection = new SqlConnection(connString);
    await connection.OpenAsync();

    var tableExists = await connection.QueryFirstOrDefaultAsync<int>(
        @"SELECT COUNT(*) 
          FROM INFORMATION_SCHEMA.TABLES 
          WHERE TABLE_NAME = 'aspnet_Users'"
    );

    return tableExists > 0;
}
```

**Key Points:**
- Validates presence of `aspnet_Users` table before including database in search
- Prevents crashes when scanning databases without Membership schema
- Excludes system databases (master, model, msdb, tempdb) automatically

### Profile Parsing Logic

The profile parser handles the complex PropertyNames/PropertyValuesString format:

**PropertyNames Format:**
```
Name:Type:StartPos:Length:Name:Type:StartPos:Length...
```

**Example:**
```
FirstName:System.String:0:4:Age:System.Int32:4:2:IsActive:System.Boolean:6:4
```

**Implementation:**

```csharp
public static Dictionary<string, ProfileProperty> ParseProfile(
    string propertyNames, string propertyValuesString)
{
    var properties = new Dictionary<string, ProfileProperty>();
    var nameSegments = propertyNames.Split(':');
    
    for (int i = 0; i < nameSegments.Length; i += 4)
    {
        var name = nameSegments[i];
        var type = nameSegments[i + 1];
        var startPos = int.Parse(nameSegments[i + 2]);
        var length = int.Parse(nameSegments[i + 3]);

        var valueString = propertyValuesString.Substring(startPos, length);
        var value = ParseValue(valueString, type);

        properties[name] = new ProfileProperty
        {
            Name = name,
            Type = type,
            Value = value
        };
    }
    
    return properties;
}
```

**Supported Types:**
- `System.String` - Text input
- `System.Int32` - Number input
- `System.Boolean` - Checkbox
- `System.DateTime` - Date/time picker
- `System.Decimal` - Decimal number
- `System.Double` - Floating-point number

### Cookie-Based Connection Management

The application uses secure HttpOnly cookies to persist connection information:

**Backend (Setting Cookie):**

```csharp
var cookieOptions = new CookieOptions
{
    HttpOnly = true,
    Secure = true,
    SameSite = SameSiteMode.Strict,
    Expires = DateTimeOffset.UtcNow.AddHours(8)
};

var connectionData = JsonSerializer.Serialize(new
{
    request.Server,
    request.Username,
    request.Password,
    request.Encrypt,
    request.TrustServerCertificate
});

Response.Cookies.Append("MembershipConnection", connectionData, cookieOptions);
```

**Frontend (Axios Configuration):**

```javascript
const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true, // Critical for cookie support
  headers: {
    'Content-Type': 'application/json',
  },
});
```

**Security Features:**
- `HttpOnly`: Prevents JavaScript access to cookies
- `Secure`: Requires HTTPS in production
- `SameSite=Strict`: Prevents CSRF attacks
- 8-hour expiration: Automatic session timeout

### Password Hashing

The application uses SHA1 hashing compatible with legacy ASP.NET Membership:

```csharp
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
```

**Note:** PasswordFormat is set to `1` (Hashed) in the database.

## 🗂️ Project Structure

```
membership-manager/
├── backend/
│   ├── Controllers/
│   │   ├── ConnectionController.cs    # Connection & session management
│   │   ├── UsersController.cs         # User CRUD operations
│   │   ├── ApplicationsController.cs  # Application management
│   │   └── RolesController.cs         # Role management
│   ├── Models/
│   │   ├── AspNetUser.cs              # User entity
│   │   ├── AspNetMembership.cs        # Membership entity
│   │   ├── AspNetProfile.cs           # Profile entity
│   │   ├── AspNetApplication.cs       # Application entity
│   │   ├── AspNetRole.cs              # Role entity
│   │   └── DTOs/                      # Data transfer objects
│   ├── Services/
│   │   ├── MembershipService.cs       # Core business logic
│   │   ├── ProfileParser.cs           # Profile blob parser
│   │   ├── PasswordHasher.cs          # Password hashing utility
│   │   └── ConnectionStringBuilder.cs # Connection string helper
│   └── Program.cs                     # Application entry point
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── LoadingSpinner.jsx     # Loading indicator
│   │   │   ├── Modal.jsx              # Modal dialog
│   │   │   └── Alert.jsx              # Alert messages
│   │   ├── pages/
│   │   │   ├── ConnectionPage.jsx     # Database connection
│   │   │   ├── FindUserPage.jsx       # User search & grid
│   │   │   ├── UserDetailPage.jsx     # User editing
│   │   │   ├── AddUserPage.jsx        # User creation
│   │   │   ├── ManageApplicationsPage.jsx
│   │   │   └── ManageRolesPage.jsx
│   │   ├── services/
│   │   │   └── api.js                 # API client
│   │   ├── App.jsx                    # Main app component
│   │   ├── App.css                    # Global styles
│   │   └── main.jsx                   # Entry point
│   └── package.json
└── README.md
```

## 🎨 UI Features

### Glassmorphism Elements

The application uses modern glassmorphism design:

```css
.glass-card {
  background: rgba(255, 255, 255, 0.05);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 16px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
}
```

### Animations

- **Button Ripple Effect**: Expanding circle on click
- **Hover Transitions**: Smooth color and transform changes
- **Loading Spinner**: Rotating border animation
- **Modal Slide-Up**: Entrance animation for dialogs
- **Fade-In**: Smooth appearance for overlays

## 🔒 Security Considerations

1. **Cookie Security**: HttpOnly, Secure, and SameSite flags prevent XSS and CSRF attacks
2. **SQL Injection Prevention**: Dapper parameterized queries throughout
3. **Connection Validation**: Schema checks before operations
4. **CORS Configuration**: Restricted to specific origins
5. **Password Hashing**: SHA1 with salt (legacy compatibility)

## 📝 API Endpoints

### Connection
- `POST /api/connection/test` - Test connection and validate schema
- `GET /api/connection/databases` - Get databases with Membership schema
- `POST /api/connection/disconnect` - Clear session
- `GET /api/connection/status` - Check connection status

### Users
- `GET /api/users/search` - Search users
- `GET /api/users/{userId}` - Get user details
- `POST /api/users` - Create user
- `PUT /api/users/{userId}` - Update user
- `POST /api/users/set-password` - Set password
- `POST /api/users/unlock` - Unlock users
- `POST /api/users/delete` - Delete users
- `PUT /api/users/{userId}/roles` - Update user roles
- `PUT /api/users/{userId}/profile` - Update user profile

### Applications
- `GET /api/applications` - Get all applications
- `POST /api/applications` - Create application

### Roles
- `GET /api/roles` - Get all roles
- `POST /api/roles` - Create role
- `DELETE /api/roles/{roleId}` - Delete role (cascade)

## 🐛 Troubleshooting

### Connection Issues

**Problem:** "No active connection" error

**Solution:** Ensure cookies are enabled and the backend is running. Check CORS configuration.

### Database Not Listed

**Problem:** Database doesn't appear in dropdown

**Solution:** Verify the database contains the `aspnet_Users` table and your SQL account has `VIEW ANY DATABASE` permission.

### Profile Parsing Errors

**Problem:** Profile properties not displaying

**Solution:** Check that PropertyNames and PropertyValuesString are properly formatted in the database.

## 📄 License

This project is licensed under the MIT License.

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📧 Support

For issues and questions, please open an issue on the GitHub repository.

---

**Built with ❤️ using React, .NET Core, and Dapper**
