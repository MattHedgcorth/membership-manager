import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { usersApi, connectionApi, applicationsApi } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';
import Alert from '../components/Alert';

const AddUserPage = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState({ type: '', message: '' });
  const [databases, setDatabases] = useState([]);
  const [applications, setApplications] = useState([]);
  const [formData, setFormData] = useState({
    database: '',
    applicationId: '',
    userName: '',
    password: '',
    email: '',
    isApproved: true
  });

  useEffect(() => {
    loadDatabases();
  }, []);

  const loadDatabases = async () => {
    try {
      const response = await connectionApi.getDatabases();
      const validDbs = response.data.filter(db => db.hasMembershipSchema);
      setDatabases(validDbs);
      if (validDbs.length > 0) {
        setFormData(prev => ({ ...prev, database: validDbs[0].name }));
        loadApplications(validDbs[0].name);
      }
    } catch (error) {
      setAlert({ type: 'error', message: 'Failed to load databases.' });
    }
  };

  const loadApplications = async (database) => {
    try {
      const response = await applicationsApi.getAll(database);
      setApplications(response.data);
      if (response.data.length > 0) {
        setFormData(prev => ({ ...prev, applicationId: response.data[0].applicationId }));
      }
    } catch (error) {
      setAlert({ type: 'error', message: 'Failed to load applications.' });
    }
  };

  const handleDatabaseChange = (database) => {
    setFormData(prev => ({ ...prev, database, applicationId: '' }));
    loadApplications(database);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setAlert({ type: '', message: '' });

    try {
      const response = await usersApi.createUser(formData);
      setAlert({ type: 'success', message: 'User created successfully!' });
      
      // Reset form
      setFormData(prev => ({
        ...prev,
        userName: '',
        password: '',
        email: '',
        isApproved: true
      }));

      // Navigate to user detail after a delay
      setTimeout(() => {
        navigate(`/user/${response.data.userId}?database=${formData.database}`);
      }, 1500);
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to create user.';
      setAlert({ type: 'error', message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: '40px 20px', maxWidth: '800px', margin: '0 auto' }}>
      {loading && <LoadingSpinner message="Creating user..." />}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
        <h1 style={{ 
          fontSize: '32px', 
          background: 'linear-gradient(135deg, #00d4ff, #7b2cbf)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent'
        }}>
          Add New User
        </h1>
        <button className="btn btn-secondary" onClick={() => navigate('/find-user')}>
          Back to Search
        </button>
      </div>

      <Alert type={alert.type} message={alert.message} onClose={() => setAlert({ type: '', message: '' })} />

      <div className="glass-card">
        <form onSubmit={handleSubmit}>
          <div className="input-group">
            <label>Database *</label>
            <select
              value={formData.database}
              onChange={(e) => handleDatabaseChange(e.target.value)}
              required
            >
              <option value="">Select Database</option>
              {databases.map(db => (
                <option key={db.name} value={db.name}>{db.name}</option>
              ))}
            </select>
          </div>

          <div className="input-group">
            <label>Application *</label>
            <select
              value={formData.applicationId}
              onChange={(e) => setFormData(prev => ({ ...prev, applicationId: e.target.value }))}
              required
              disabled={!formData.database}
            >
              <option value="">Select Application</option>
              {applications.map(app => (
                <option key={app.applicationId} value={app.applicationId}>
                  {app.applicationName}
                </option>
              ))}
            </select>
          </div>

          <div className="input-group">
            <label>Username *</label>
            <input
              type="text"
              value={formData.userName}
              onChange={(e) => setFormData(prev => ({ ...prev, userName: e.target.value }))}
              placeholder="Enter username"
              required
            />
          </div>

          <div className="input-group">
            <label>Password *</label>
            <input
              type="password"
              value={formData.password}
              onChange={(e) => setFormData(prev => ({ ...prev, password: e.target.value }))}
              placeholder="Enter password"
              required
            />
          </div>

          <div className="input-group">
            <label>Email</label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
              placeholder="user@example.com"
            />
          </div>

          <div className="checkbox-group">
            <input
              type="checkbox"
              id="isApproved"
              checked={formData.isApproved}
              onChange={(e) => setFormData(prev => ({ ...prev, isApproved: e.target.checked }))}
            />
            <label htmlFor="isApproved">Is Approved</label>
          </div>

          <div style={{ 
            marginTop: '24px', 
            padding: '16px', 
            background: 'rgba(0, 212, 255, 0.1)',
            border: '1px solid var(--primary-color)',
            borderRadius: '8px',
            fontSize: '13px',
            color: 'var(--text-secondary)'
          }}>
            <strong style={{ color: 'var(--primary-color)' }}>Note:</strong> After creating the user, 
            you'll be able to assign roles and edit profile properties on the user detail page.
          </div>

          <div style={{ marginTop: '32px', display: 'flex', gap: '12px' }}>
            <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
              Create User
            </button>
            <button 
              type="button" 
              className="btn btn-secondary" 
              onClick={() => navigate('/find-user')}
              style={{ flex: 1 }}
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddUserPage;
