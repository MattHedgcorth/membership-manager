import axios from 'axios';

const API_BASE_URL = 'http://localhost:5013/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true, // Important for cookies
  headers: {
    'Content-Type': 'application/json',
  },
});

// Connection API
export const connectionApi = {
  test: (connectionData) => api.post('/connection/test', connectionData),
  getDatabases: () => api.get('/connection/databases'),
  disconnect: () => api.post('/connection/disconnect'),
  getStatus: () => api.get('/connection/status'),
};

// Users API
export const usersApi = {
  search: (params) => api.get('/users/search', { params }),
  getUser: (userId, database) => api.get(`/users/${userId}`, { params: { database } }),
  createUser: (userData) => api.post('/users', userData),
  updateUser: (userId, database, userData) => api.put(`/users/${userId}`, userData, { params: { database } }),
  setPassword: (passwordData) => api.post('/users/set-password', passwordData),
  unlockUsers: (data) => api.post('/users/unlock', data),
  deleteUsers: (data) => api.post('/users/delete', data),
  updateRoles: (userId, database, roleData) => api.put(`/users/${userId}/roles`, roleData, { params: { database } }),
  updateProfile: (userId, database, profileData) => api.put(`/users/${userId}/profile`, profileData, { params: { database } }),
};

// Applications API
export const applicationsApi = {
  getAll: (database) => api.get('/applications', { params: { database } }),
  create: (appData) => api.post('/applications', appData),
};

// Roles API
export const rolesApi = {
  getAll: (database, applicationId) => api.get('/roles', { params: { database, applicationId } }),
  create: (roleData) => api.post('/roles', roleData),
  delete: (roleId, database) => api.delete(`/roles/${roleId}`, { params: { database } }),
};

export default api;
