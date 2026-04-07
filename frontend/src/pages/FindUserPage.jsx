import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { usersApi, connectionApi, applicationsApi } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';
import Alert from '../components/Alert';
import Modal from '../components/Modal';

const FindUserPage = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState({ type: '', message: '' });
  const [databases, setDatabases] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDatabase, setSelectedDatabase] = useState('all');
  const [users, setUsers] = useState([]);
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const usersPerPage = 10;

  useEffect(() => {
    checkConnection();
    loadDatabases();
  }, []);

  const checkConnection = async () => {
    try {
      const response = await connectionApi.getStatus();
      if (!response.data.connected) {
        navigate('/');
      }
    } catch (error) {
      navigate('/');
    }
  };

  const loadDatabases = async () => {
    try {
      const response = await connectionApi.getDatabases();
      setDatabases(response.data.filter(db => db.hasMembershipSchema));
    } catch (error) {
      console.error('Failed to load databases:', error);
    }
  };

  const handleSearch = async () => {
    setLoading(true);
    setAlert({ type: '', message: '' });
    setSelectedUsers([]);
    
    try {
      const params = {
        searchTerm: searchTerm || undefined,
        database: selectedDatabase === 'all' ? undefined : selectedDatabase,
      };
      
      const response = await usersApi.search(params);
      setUsers(response.data);
      setCurrentPage(1);
      
      if (response.data.length === 0) {
        setAlert({ type: 'warning', message: 'No users found matching your criteria.' });
      }
    } catch (error) {
      setAlert({ type: 'error', message: 'Failed to search users.' });
    } finally {
      setLoading(false);
    }
  };

  const handleSelectUser = (userId) => {
    setSelectedUsers(prev => {
      if (prev.includes(userId)) {
        return prev.filter(id => id !== userId);
      } else {
        return [...prev, userId];
      }
    });
  };

  const handleSelectAll = () => {
    const currentUsers = getCurrentPageUsers();
    const currentUserIds = currentUsers.map(u => u.userId);
    
    if (currentUserIds.every(id => selectedUsers.includes(id))) {
      setSelectedUsers(prev => prev.filter(id => !currentUserIds.includes(id)));
    } else {
      setSelectedUsers(prev => [...new Set([...prev, ...currentUserIds])]);
    }
  };

  const handleUnlock = async () => {
    if (selectedUsers.length === 0) return;
    
    setLoading(true);
    try {
      // Group by database
      const usersByDb = {};
      selectedUsers.forEach(userId => {
        const user = users.find(u => u.userId === userId);
        if (user) {
          if (!usersByDb[user.databaseName]) {
            usersByDb[user.databaseName] = [];
          }
          usersByDb[user.databaseName].push(userId);
        }
      });

      // Unlock users in each database
      for (const [database, userIds] of Object.entries(usersByDb)) {
        await usersApi.unlockUsers({ database, userIds });
      }

      setAlert({ type: 'success', message: `${selectedUsers.length} user(s) unlocked successfully.` });
      setSelectedUsers([]);
      handleSearch(); // Refresh
    } catch (error) {
      setAlert({ type: 'error', message: 'Failed to unlock users.' });
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    setLoading(true);
    try {
      // Group by database
      const usersByDb = {};
      selectedUsers.forEach(userId => {
        const user = users.find(u => u.userId === userId);
        if (user) {
          if (!usersByDb[user.databaseName]) {
            usersByDb[user.databaseName] = [];
          }
          usersByDb[user.databaseName].push(userId);
        }
      });

      // Delete users in each database
      for (const [database, userIds] of Object.entries(usersByDb)) {
        await usersApi.deleteUsers({ database, userIds });
      }

      setAlert({ type: 'success', message: `${selectedUsers.length} user(s) deleted successfully.` });
      setSelectedUsers([]);
      setShowDeleteModal(false);
      handleSearch(); // Refresh
    } catch (error) {
      setAlert({ type: 'error', message: 'Failed to delete users.' });
    } finally {
      setLoading(false);
    }
  };

  const handleSetPassword = async () => {
    if (selectedUsers.length !== 1 || !newPassword) return;
    
    setLoading(true);
    try {
      const user = users.find(u => u.userId === selectedUsers[0]);
      await usersApi.setPassword({
        database: user.databaseName,
        userId: user.userId,
        newPassword
      });

      setAlert({ type: 'success', message: 'Password updated successfully.' });
      setShowPasswordModal(false);
      setNewPassword('');
      setSelectedUsers([]);
    } catch (error) {
      setAlert({ type: 'error', message: 'Failed to set password.' });
    } finally {
      setLoading(false);
    }
  };

  const handleEditUser = () => {
    if (selectedUsers.length !== 1) return;
    const user = users.find(u => u.userId === selectedUsers[0]);
    navigate(`/user/${user.userId}?database=${user.databaseName}`);
  };

  const handleDisconnect = async () => {
    try {
      await connectionApi.disconnect();
      navigate('/');
    } catch (error) {
      console.error('Disconnect failed:', error);
    }
  };

  const getCurrentPageUsers = () => {
    const startIndex = (currentPage - 1) * usersPerPage;
    const endIndex = startIndex + usersPerPage;
    return users.slice(startIndex, endIndex);
  };

  const totalPages = Math.ceil(users.length / usersPerPage);
  const currentUsers = getCurrentPageUsers();

  return (
    <div style={{ padding: '40px 20px', maxWidth: '1400px', margin: '0 auto' }}>
      {loading && <LoadingSpinner />}

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
        <h1 style={{ 
          fontSize: '32px', 
          background: 'linear-gradient(135deg, #00d4ff, #7b2cbf)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent'
        }}>
          Find / Edit User
        </h1>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn btn-secondary" onClick={() => navigate('/add-user')}>
            Add User
          </button>
          <button className="btn btn-secondary" onClick={() => navigate('/manage-applications')}>
            Manage Applications
          </button>
          <button className="btn btn-secondary" onClick={() => navigate('/manage-roles')}>
            Manage Roles
          </button>
          <button className="btn btn-danger" onClick={handleDisconnect}>
            Disconnect
          </button>
        </div>
      </div>

      <Alert type={alert.type} message={alert.message} onClose={() => setAlert({ type: '', message: '' })} />

      {/* Search Section */}
      <div className="glass-card" style={{ marginBottom: '24px' }}>
        <div style={{ display: 'flex', gap: '16px', alignItems: 'flex-end' }}>
          <div className="input-group" style={{ flex: 1, marginBottom: 0 }}>
            <label>Search (Username or Email)</label>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Enter username or email..."
              onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
            />
          </div>
          
          <div className="input-group" style={{ minWidth: '250px', marginBottom: 0 }}>
            <label>Database</label>
            <select value={selectedDatabase} onChange={(e) => setSelectedDatabase(e.target.value)}>
              <option value="all">Search All Databases</option>
              {databases.map(db => (
                <option key={db.name} value={db.name}>{db.name}</option>
              ))}
            </select>
          </div>

          <button className="btn btn-primary" onClick={handleSearch}>
            Search
          </button>
        </div>
      </div>

      {/* Actions Bar */}
      {users.length > 0 && (
        <div className="glass-card" style={{ marginBottom: '24px', padding: '16px' }}>
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
            <span style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>
              {selectedUsers.length} selected
            </span>
            <button 
              className="btn btn-secondary" 
              onClick={handleUnlock}
              disabled={selectedUsers.length === 0}
            >
              Unlock
            </button>
            <button 
              className="btn btn-danger" 
              onClick={() => setShowDeleteModal(true)}
              disabled={selectedUsers.length === 0}
            >
              Delete
            </button>
            <button 
              className="btn btn-primary" 
              onClick={handleEditUser}
              disabled={selectedUsers.length !== 1}
            >
              Edit User
            </button>
            <button 
              className="btn btn-primary" 
              onClick={() => setShowPasswordModal(true)}
              disabled={selectedUsers.length !== 1}
            >
              Set Password
            </button>
          </div>
        </div>
      )}

      {/* Results Table */}
      {users.length > 0 && (
        <div className="glass-card">
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: '50px' }}>
                  <input
                    type="checkbox"
                    onChange={handleSelectAll}
                    checked={currentUsers.length > 0 && currentUsers.every(u => selectedUsers.includes(u.userId))}
                  />
                </th>
                <th>Database</th>
                <th>Username</th>
                <th>Email</th>
                <th>Last Login</th>
                <th>Application</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {currentUsers.map(user => (
                <tr 
                  key={`${user.databaseName}-${user.userId}`}
                  className={selectedUsers.includes(user.userId) ? 'selected' : ''}
                >
                  <td>
                    <input
                      type="checkbox"
                      checked={selectedUsers.includes(user.userId)}
                      onChange={() => handleSelectUser(user.userId)}
                    />
                  </td>
                  <td>{user.databaseName}</td>
                  <td>
                    <div className="tooltip">
                      {user.userName}
                      <span className="tooltip-text">{user.userId}</span>
                    </div>
                  </td>
                  <td>{user.email || '-'}</td>
                  <td>{new Date(user.lastLoginDate).toLocaleString()}</td>
                  <td>
                    <div className="tooltip">
                      {user.applicationName}
                      <span className="tooltip-text">{user.applicationId}</span>
                    </div>
                  </td>
                  <td>
                    {user.isLockedOut && (
                      <span style={{ color: 'var(--error)', fontSize: '12px' }}>🔒 Locked</span>
                    )}
                    {!user.isApproved && (
                      <span style={{ color: 'var(--warning)', fontSize: '12px' }}>⚠️ Not Approved</span>
                    )}
                    {!user.isLockedOut && user.isApproved && (
                      <span style={{ color: 'var(--success)', fontSize: '12px' }}>✓ Active</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="pagination">
              <button 
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
              >
                Previous
              </button>
              
              {[...Array(totalPages)].map((_, i) => (
                <button
                  key={i + 1}
                  onClick={() => setCurrentPage(i + 1)}
                  className={currentPage === i + 1 ? 'active' : ''}
                >
                  {i + 1}
                </button>
              ))}
              
              <button 
                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                disabled={currentPage === totalPages}
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}

      {/* Set Password Modal */}
      <Modal
        isOpen={showPasswordModal}
        onClose={() => {
          setShowPasswordModal(false);
          setNewPassword('');
        }}
        title="Set Password"
      >
        <div className="input-group">
          <label>New Password</label>
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Enter new password"
          />
        </div>
        <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
          <button 
            className="btn btn-primary" 
            onClick={handleSetPassword}
            disabled={!newPassword}
            style={{ flex: 1 }}
          >
            Set Password
          </button>
          <button 
            className="btn btn-secondary" 
            onClick={() => {
              setShowPasswordModal(false);
              setNewPassword('');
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
        onClose={() => setShowDeleteModal(false)}
        title="Confirm Delete"
      >
        <p style={{ marginBottom: '24px', color: 'var(--text-secondary)' }}>
          Are you sure you want to delete {selectedUsers.length} user(s)? This action cannot be undone.
        </p>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button 
            className="btn btn-danger" 
            onClick={handleDelete}
            style={{ flex: 1 }}
          >
            Delete
          </button>
          <button 
            className="btn btn-secondary" 
            onClick={() => setShowDeleteModal(false)}
            style={{ flex: 1 }}
          >
            Cancel
          </button>
        </div>
      </Modal>
    </div>
  );
};

export default FindUserPage;
