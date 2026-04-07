# Quick Start Guide

## 🚀 Get Started in 3 Steps

### Step 1: Start the Backend

```bash
cd backend
dotnet run
```

Wait for the message: `Now listening on: http://localhost:5013`

### Step 2: Start the Frontend

Open a **new terminal** and run:

```bash
cd frontend
npm run dev
```

Wait for the message: `Local: http://localhost:5173/`

### Step 3: Open the Application

Open your browser and navigate to:
```
http://localhost:5173
```

## 📝 First Connection

1. Enter your SQL Server details:
   - **Server**: `localhost` or your server address
   - **Database**: Name of a database with ASP.NET Membership tables
   - **Username**: SQL Server username
   - **Password**: SQL Server password
   - Check **Trust Server Certificate** if using local SQL Server

2. Click **Test Connection & Connect**

3. If successful, you'll be redirected to the Find User page

## ✅ Verify Installation

### Backend Health Check

The backend should display:
```
info: Microsoft.Hosting.Lifetime[14]
      Now listening on: http://localhost:5013
```

You can test the API by visiting: `http://localhost:5013/api/connection/status`

### Frontend Health Check

The React app should display the connection page with glassmorphism styling.

## 🔧 Common Issues

### Backend won't start

**Error:** Port 5000 already in use

**Solution:**
```bash
# Windows
netstat -ano | findstr :5000
taskkill /PID <PID> /F

# Linux/Mac
lsof -ti:5000 | xargs kill -9
```

### Frontend won't start

**Error:** Port 5173 already in use

**Solution:** The Vite dev server will automatically try the next available port (5174, 5175, etc.)

### CORS Errors

**Error:** "Access to XMLHttpRequest has been blocked by CORS policy"

**Solution:** Ensure both backend and frontend are running on the correct ports:
- Backend: `http://localhost:5013`
- Frontend: `http://localhost:5173`

### Database Connection Fails

**Error:** "Connection failed: Login failed for user"

**Solution:**
1. Verify SQL Server is running
2. Check username/password
3. Ensure the database exists
4. Verify the database has `aspnet_Users` table

## 🎯 Next Steps

1. **Search Users**: Use the search bar to find users by username or email
2. **Edit User**: Select a user and click "Edit User" to modify details
3. **Manage Roles**: Assign roles to users from the user detail page
4. **Add Users**: Create new users with the "Add User" button
5. **Manage Applications**: View and create ASP.NET applications
6. **Manage Roles**: Create and delete roles (with cascade delete)

## 📚 Learn More

See the full [README.md](README.md) for:
- Detailed implementation notes
- API documentation
- Security considerations
- Troubleshooting guide

---

**Happy Managing! 🎉**
