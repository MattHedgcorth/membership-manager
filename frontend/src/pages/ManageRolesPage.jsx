import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { rolesApi, applicationsApi, connectionApi } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';
import Alert from '../components/Alert';
import Modal from '../components/Modal';

const ManageRolesPage = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState({ type: '', message: '' });
  const [databases, setDatabases] = useState([]);
  const [selectedDatabase, setSelectedDatabase] = useState('');
  const [applications, setApplications] = useState([]);
  const [selectedAppId, setSelectedAppId] = useState('');
  const [roles, setRoles] = useState([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [roleToDelete, setRoleToDelete] = useState(null);
  const [newRole, setNewRole] = useState({ roleName: '', description: '' });

  useEffect(() => {
    loadDatabases();
  }, []);

  const loadDatabases = async () => {
    try {
      const response = await connectionApi.getDatabases();
      const validDbs = response.data.filter(db => db.hasMembershipSchema);
      setDatabases(validDbs);
      if (validDbs.length > 0) {
        setSelectedDatabase(validDbs[0].name);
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
        setSelectedAppId(response.data[0].applicationId);
        loadRoles(database, response.data[0].applicationId);
      }
    } catch (error) {
      setAlert({ type: 'error', message: 'Failed to load applications.' });
    }
  };

  const loadRoles = async (database, applicationId) => {
    setLoading(true);
    try {
      const response = await rolesApi.getAll(database, applicationId);
      setRoles(response.data);
    } catch (error) {
      setAlert({ type: 'error', message: 'Failed to load roles.' });
    } finally {
      setLoading(false);
    }
  };

  const handleDatabaseChange = (database) => {
    setSelectedDatabase(database);
    loadApplications(database);
  };

  const handleApplicationChange = (appId) => {
    setSelectedAppId(appId);
    loadRoles(selectedDatabase, appId);
  };

  const handleAddRole = async () => {
    if (!newRole.roleName) return;

    setLoading(true);
    try {
      await rolesApi.create({
        database: selectedDatabase,
        applicationId: selectedAppId,
        roleName: newRole.roleName,
        description: newRole.description
      });

      setAlert({ type: 'success', message: 'Role created successfully!' });
      setShowAddModal(false);
      setNewRole({ roleName: '', description: '' });
      loadRoles(selectedDatabase, selectedAppId);
    } catch (error) {
      setAlert({ type: 'error', message: 'Failed to create role.' });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteRole = async () => {
    if (!roleToDelete) return;

    setLoading(true);
    try {
      await rolesApi.delete(roleToDelete.roleId, selectedDatabase);
      setAlert({ type: 'success', message: 'Role deleted successfully!' });
      setShowDeleteModal(false);
      setRoleToDelete(null);
      loadRoles(selectedDatabase, selectedAppId);
    } catch (error) {
      setAlert({ type: 'error', message: 'Failed to delete role.' });
    } finally {
      setLoading(false);
    }
  };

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
          Manage Roles
        </h1>
        <button className="btn btn-secondary" onClick={() => navigate('/find-user')}>
          Back to Search
        </button>
      </div>

      <Alert type={alert.type} message={alert.message} onClose={() => setAlert({ type: '', message: '' })} />

      <div className="glass-card" style={{ marginBottom: '24px' }}>
        <div style={{ display: 'flex', gap: '16px', alignItems: 'flex-end' }}>
          <div className="input-group" style={{ flex: 1, marginBottom: 0 }}>
            <label>Database</label>
            <select value={selectedDatabase} onChange={(e) => handleDatabaseChange(e.target.value)}>
              {databases.map(db => (
                <option key={db.name} value={db.name}>{db.name}</option>
              ))}
            </select>
          </div>

          <div className="input-group" style={{ flex: 1, marginBottom: 0 }}>
            <label>Application</label>
            <select value={selectedAppId} onChange={(e) => handleApplicationChange(e.target.value)}>
              {applications.map(app => (
                <option key={app.applicationId} value={app.applicationId}>
                  {app.applicationName}
                </option>
              ))}
            </select>
          </div>

          <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>
            Add Role
          </button>
        </div>
      </div>

      <div className="glass-card">
        {roles.length === 0 ? (
          <p style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '40px' }}>
            No roles found for this application.
          </p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Role Name</th>
                <th>Role ID</th>
                <th>Description</th>
                <th style={{ width: '100px' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {roles.map(role => (
                <tr key={role.roleId}>
                  <td><strong>{role.roleName}</strong></td>
                  <td style={{ fontFamily: 'monospace', fontSize: '12px', color: 'var(--text-secondary)' }}>
                    {role.roleId}
                  </td>
                  <td>{role.description || '-'}</td>
                  <td>
                    <button 
                      className="btn btn-danger" 
                      onClick={() => {
                        setRoleToDelete(role);
                        setShowDeleteModal(true);
                      }}
                      style={{ padding: '6px 12px', fontSize: '12px' }}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Add Role Modal */}
      <Modal
        isOpen={showAddModal}
        onClose={() => {
          setShowAddModal(false);
          setNewRole({ roleName: '', description: '' });
        }}
        title="Add New Role"
      >
        <div className="input-group">
          <label>Role Name *</label>
          <input
            type="text"
            value={newRole.roleName}
            onChange={(e) => setNewRole(prev => ({ ...prev, roleName: e.target.value }))}
            placeholder="e.g., Administrator"
          />
        </div>

        <div className="input-group">
          <label>Description</label>
          <textarea
            value={newRole.description}
            onChange={(e) => setNewRole(prev => ({ ...prev, description: e.target.value }))}
            placeholder="Optional description"
            rows="3"
          />
        </div>

        <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
          <button 
            className="btn btn-primary" 
            onClick={handleAddRole}
            disabled={!newRole.roleName}
            style={{ flex: 1 }}
          >
            Create
          </button>
          <button 
            className="btn btn-secondary" 
            onClick={() => {
              setShowAddModal(false);
              setNewRole({ roleName: '', description: '' });
            }}
            style={{ flex: 1 }}
          >
            Cancel
          </button>
        </div>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false);
          setRoleToDelete(null);
        }}
        title="Confirm Delete"
      >
        <p style={{ marginBottom: '24px', color: 'var(--text-secondary)' }}>
          Are you sure you want to delete the role <strong style={{ color: 'var(--primary-color)' }}>
          {roleToDelete?.roleName}</strong>? This will also remove all user assignments to this role.
        </p>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button 
            className="btn btn-danger" 
            onClick={handleDeleteRole}
            style={{ flex: 1 }}
          >
            Delete
          </button>
          <button 
            className="btn btn-secondary" 
            onClick={() => {
              setShowDeleteModal(false);
              setRoleToDelete(null);
            }}
            style={{ flex: 1 }}
          >
            Cancel
          </button>
        </div>
      </Modal>
    </div>
  );
};

export default ManageRolesPage;
