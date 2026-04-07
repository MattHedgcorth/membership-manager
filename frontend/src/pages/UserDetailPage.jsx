import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { usersApi, rolesApi } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';
import Alert from '../components/Alert';

const UserDetailPage = () => {
  const { userId } = useParams();
  const [searchParams] = useSearchParams();
  const database = searchParams.get('database');
  const navigate = useNavigate();
  
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState({ type: '', message: '' });
  const [user, setUser] = useState(null);
  const [roles, setRoles] = useState([]);
  const [formData, setFormData] = useState({
    email: '',
    isApproved: true,
    selectedRoles: [],
    profileProperties: {}
  });

  useEffect(() => {
    loadUserData();
  }, [userId, database]);

  const loadUserData = async () => {
    setLoading(true);
    try {
      const userResponse = await usersApi.getUser(userId, database);
      const userData = userResponse.data;
      setUser(userData);

      // Load roles for the application
      const rolesResponse = await rolesApi.getAll(database, userData.applicationId);
      setRoles(rolesResponse.data);

      setFormData({
        email: userData.email || '',
        isApproved: userData.isApproved,
        selectedRoles: userData.roleIds || [],
        profileProperties: userData.profileProperties || {}
      });
    } catch (error) {
      setAlert({ type: 'error', message: 'Failed to load user data.' });
    } finally {
      setLoading(false);
    }
  };

  const handleSaveUser = async () => {
    setLoading(true);
    try {
      // Update user basic info
      await usersApi.updateUser(userId, database, {
        email: formData.email,
        isApproved: formData.isApproved
      });

      // Update roles
      await usersApi.updateRoles(userId, database, {
        roleIds: formData.selectedRoles
      });

      // Update profile
      await usersApi.updateProfile(userId, database, {
        properties: formData.profileProperties
      });

      setAlert({ type: 'success', message: 'User updated successfully!' });
    } catch (error) {
      setAlert({ type: 'error', message: 'Failed to update user.' });
    } finally {
      setLoading(false);
    }
  };

  const handleRoleToggle = (roleId) => {
    setFormData(prev => ({
      ...prev,
      selectedRoles: prev.selectedRoles.includes(roleId)
        ? prev.selectedRoles.filter(id => id !== roleId)
        : [...prev.selectedRoles, roleId]
    }));
  };

  const handleProfileChange = (propName, value) => {
    setFormData(prev => ({
      ...prev,
      profileProperties: {
        ...prev.profileProperties,
        [propName]: {
          ...prev.profileProperties[propName],
          value
        }
      }
    }));
  };

  const renderProfileField = (propName, prop) => {
    const type = prop.type;
    
    if (type === 'System.Boolean') {
      return (
        <div className="checkbox-group" key={propName}>
          <input
            type="checkbox"
            id={propName}
            checked={prop.value === true || prop.value === 'true'}
            onChange={(e) => handleProfileChange(propName, e.target.checked)}
          />
          <label htmlFor={propName}>{propName}</label>
        </div>
      );
    }

    if (type === 'System.Int32') {
      return (
        <div className="input-group" key={propName}>
          <label>{propName}</label>
          <input
            type="number"
            value={prop.value || ''}
            onChange={(e) => handleProfileChange(propName, parseInt(e.target.value) || 0)}
          />
        </div>
      );
    }

    if (type === 'System.DateTime') {
      return (
        <div className="input-group" key={propName}>
          <label>{propName}</label>
          <input
            type="datetime-local"
            value={prop.value ? new Date(prop.value).toISOString().slice(0, 16) : ''}
            onChange={(e) => handleProfileChange(propName, e.target.value)}
          />
        </div>
      );
    }

    // Default to text input
    return (
      <div className="input-group" key={propName}>
        <label>{propName}</label>
        <input
          type="text"
          value={prop.value || ''}
          onChange={(e) => handleProfileChange(propName, e.target.value)}
        />
      </div>
    );
  };

  if (loading && !user) {
    return <LoadingSpinner message="Loading user data..." />;
  }

  return (
    <div style={{ padding: '40px 20px', maxWidth: '1200px', margin: '0 auto' }}>
      {loading && <LoadingSpinner />}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
        <h1 style={{ 
          fontSize: '32px', 
          background: 'linear-gradient(135deg, #00d4ff, #7b2cbf)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent'
        }}>
          Edit User: {user?.userName}
        </h1>
        <button className="btn btn-secondary" onClick={() => navigate('/find-user')}>
          Back to Search
        </button>
      </div>

      <Alert type={alert.type} message={alert.message} onClose={() => setAlert({ type: '', message: '' })} />

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
        {/* User Info */}
        <div className="glass-card">
          <h2 style={{ color: 'var(--primary-color)', marginBottom: '24px' }}>User Information</h2>
          
          <div className="input-group">
            <label>Username</label>
            <input type="text" value={user?.userName || ''} disabled />
          </div>

          <div className="input-group">
            <label>Email</label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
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

          <div style={{ marginTop: '16px', padding: '12px', background: 'rgba(0, 212, 255, 0.1)', borderRadius: '8px' }}>
            <p style={{ fontSize: '12px', color: 'var(--text-secondary)', margin: 0 }}>
              <strong>Application:</strong> {user?.applicationName}
            </p>
            <p style={{ fontSize: '12px', color: 'var(--text-secondary)', margin: '4px 0 0 0' }}>
              <strong>Created:</strong> {user?.createDate ? new Date(user.createDate).toLocaleString() : '-'}
            </p>
          </div>
        </div>

        {/* Roles */}
        <div className="glass-card">
          <h2 style={{ color: 'var(--primary-color)', marginBottom: '24px' }}>Roles</h2>
          
          {roles.length === 0 ? (
            <p style={{ color: 'var(--text-secondary)' }}>No roles available for this application.</p>
          ) : (
            <div style={{ 
              display: 'grid', 
              gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', 
              gap: '12px' 
            }}>
              {roles.map(role => (
                <div className="checkbox-group" key={role.roleId}>
                  <input
                    type="checkbox"
                    id={role.roleId}
                    checked={formData.selectedRoles.includes(role.roleId)}
                    onChange={() => handleRoleToggle(role.roleId)}
                  />
                  <label htmlFor={role.roleId}>{role.roleName}</label>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Profile Properties */}
      {Object.keys(formData.profileProperties).length > 0 && (
        <div className="glass-card" style={{ marginTop: '24px' }}>
          <h2 style={{ color: 'var(--primary-color)', marginBottom: '24px' }}>Profile Properties</h2>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '16px' }}>
            {Object.entries(formData.profileProperties).map(([propName, prop]) => 
              renderProfileField(propName, prop)
            )}
          </div>
        </div>
      )}

      {/* Save Button */}
      <div style={{ marginTop: '32px', display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
        <button className="btn btn-secondary" onClick={() => navigate('/find-user')}>
          Cancel
        </button>
        <button className="btn btn-primary" onClick={handleSaveUser}>
          Save Changes
        </button>
      </div>
    </div>
  );
};

export default UserDetailPage;
