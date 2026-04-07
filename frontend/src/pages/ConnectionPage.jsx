import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { connectionApi } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';
import Alert from '../components/Alert';

const ConnectionPage = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState({ type: '', message: '' });
  const [formData, setFormData] = useState({
    server: '',
    database: '',
    applicationName: '',
    username: '',
    password: '',
    encrypt: true,
    trustServerCertificate: true,
  });

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleTestConnection = async (e) => {
    e.preventDefault();
    setLoading(true);
    setAlert({ type: '', message: '' });

    try {
      const response = await connectionApi.test(formData);
      setAlert({ type: 'success', message: response.data.message });
      
      // Redirect to Find User page after successful connection
      setTimeout(() => {
        navigate('/find-user');
      }, 1500);
    } catch (error) {
      const message = error.response?.data?.message || 'Connection failed. Please check your credentials.';
      setAlert({ type: 'error', message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ 
      minHeight: '100vh', 
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'center',
      padding: '20px'
    }}>
      {loading && <LoadingSpinner message="Testing connection..." />}
      
      <div className="glass-card" style={{ maxWidth: '500px', width: '100%' }}>
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <h1 style={{ 
            fontSize: '32px', 
            background: 'linear-gradient(135deg, #00d4ff, #7b2cbf)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            marginBottom: '8px'
          }}>
            Legacy Membership Manager
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>
            Connect to your SQL Server instance
          </p>
        </div>

        <Alert 
          type={alert.type} 
          message={alert.message} 
          onClose={() => setAlert({ type: '', message: '' })}
        />

        <form onSubmit={handleTestConnection}>
          <div className="input-group">
            <label htmlFor="server">Server</label>
            <input
              type="text"
              id="server"
              name="server"
              value={formData.server}
              onChange={handleChange}
              placeholder="localhost or server.domain.com"
              required
            />
          </div>

          <div className="input-group">
            <label htmlFor="database">Database Name</label>
            <input
              type="text"
              id="database"
              name="database"
              value={formData.database}
              onChange={handleChange}
              placeholder="MyDatabase"
              required
            />
          </div>

          <div className="input-group">
            <label htmlFor="applicationName">Application Name</label>
            <input
              type="text"
              id="applicationName"
              name="applicationName"
              value={formData.applicationName}
              onChange={handleChange}
              placeholder="/"
            />
          </div>

          <div className="input-group">
            <label htmlFor="username">Username</label>
            <input
              type="text"
              id="username"
              name="username"
              value={formData.username}
              onChange={handleChange}
              placeholder="sa or domain\\user"
              required
            />
          </div>

          <div className="input-group">
            <label htmlFor="password">Password</label>
            <input
              type="password"
              id="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              placeholder="••••••••"
              required
            />
          </div>

          <div className="checkbox-group">
            <input
              type="checkbox"
              id="encrypt"
              name="encrypt"
              checked={formData.encrypt}
              onChange={handleChange}
            />
            <label htmlFor="encrypt">Encrypt Connection</label>
          </div>

          <div className="checkbox-group">
            <input
              type="checkbox"
              id="trustServerCertificate"
              name="trustServerCertificate"
              checked={formData.trustServerCertificate}
              onChange={handleChange}
            />
            <label htmlFor="trustServerCertificate">Trust Server Certificate</label>
          </div>

          <button 
            type="submit" 
            className="btn btn-primary" 
            style={{ width: '100%', marginTop: '24px' }}
            disabled={loading}
          >
            Test Connection & Connect
          </button>
        </form>

        <div style={{ 
          marginTop: '24px', 
          padding: '16px', 
          background: 'rgba(255, 170, 0, 0.1)',
          border: '1px solid var(--warning)',
          borderRadius: '8px',
          fontSize: '12px',
          color: 'var(--text-secondary)'
        }}>
          <strong style={{ color: 'var(--warning)' }}>Note:</strong> Your SQL account needs 
          <code style={{ 
            padding: '2px 6px', 
            background: 'rgba(0, 0, 0, 0.3)', 
            borderRadius: '4px',
            margin: '0 4px'
          }}>VIEW ANY DATABASE</code> 
          permission for the "Search All" feature to work.
        </div>
      </div>
    </div>
  );
};

export default ConnectionPage;
