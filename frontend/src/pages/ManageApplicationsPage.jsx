import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { applicationsApi, connectionApi } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';
import Alert from '../components/Alert';
import Modal from '../components/Modal';

const ManageApplicationsPage = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState({ type: '', message: '' });
  const [databases, setDatabases] = useState([]);
  const [selectedDatabase, setSelectedDatabase] = useState('');
  const [applications, setApplications] = useState([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newApp, setNewApp] = useState({ applicationName: '', description: '' });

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
    setLoading(true);
    try {
      const response = await applicationsApi.getAll(database);
      setApplications(response.data);
    } catch (error) {
      setAlert({ type: 'error', message: 'Failed to load applications.' });
    } finally {
      setLoading(false);
    }
  };

  const handleDatabaseChange = (database) => {
    setSelectedDatabase(database);
    loadApplications(database);
  };

  const handleAddApplication = async () => {
    if (!newApp.applicationName) return;

    setLoading(true);
    try {
      await applicationsApi.create({
        database: selectedDatabase,
        applicationName: newApp.applicationName,
        description: newApp.description
      });

      setAlert({ type: 'success', message: 'Application created successfully!' });
      setShowAddModal(false);
      setNewApp({ applicationName: '', description: '' });
      loadApplications(selectedDatabase);
    } catch (error) {
      setAlert({ type: 'error', message: 'Failed to create application.' });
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
          Manage Applications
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
          <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>
            Add Application
          </button>
        </div>
      </div>

      <div className="glass-card">
        {applications.length === 0 ? (
          <p style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '40px' }}>
            No applications found in this database.
          </p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Application Name</th>
                <th>Application ID</th>
                <th>Description</th>
              </tr>
            </thead>
            <tbody>
              {applications.map(app => (
                <tr key={app.applicationId}>
                  <td><strong>{app.applicationName}</strong></td>
                  <td style={{ fontFamily: 'monospace', fontSize: '12px', color: 'var(--text-secondary)' }}>
                    {app.applicationId}
                  </td>
                  <td>{app.description || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Modal
        isOpen={showAddModal}
        onClose={() => {
          setShowAddModal(false);
          setNewApp({ applicationName: '', description: '' });
        }}
        title="Add New Application"
      >
        <div className="input-group">
          <label>Application Name *</label>
          <input
            type="text"
            value={newApp.applicationName}
            onChange={(e) => setNewApp(prev => ({ ...prev, applicationName: e.target.value }))}
            placeholder="e.g., /"
          />
        </div>

        <div className="input-group">
          <label>Description</label>
          <textarea
            value={newApp.description}
            onChange={(e) => setNewApp(prev => ({ ...prev, description: e.target.value }))}
            placeholder="Optional description"
            rows="3"
          />
        </div>

        <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
          <button 
            className="btn btn-primary" 
            onClick={handleAddApplication}
            disabled={!newApp.applicationName}
            style={{ flex: 1 }}
          >
            Create
          </button>
          <button 
            className="btn btn-secondary" 
            onClick={() => {
              setShowAddModal(false);
              setNewApp({ applicationName: '', description: '' });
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

export default ManageApplicationsPage;
