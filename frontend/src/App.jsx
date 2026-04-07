import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import ConnectionPage from './pages/ConnectionPage';
import FindUserPage from './pages/FindUserPage';
import UserDetailPage from './pages/UserDetailPage';
import AddUserPage from './pages/AddUserPage';
import ManageApplicationsPage from './pages/ManageApplicationsPage';
import ManageRolesPage from './pages/ManageRolesPage';
import './App.css';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<ConnectionPage />} />
        <Route path="/find-user" element={<FindUserPage />} />
        <Route path="/user/:userId" element={<UserDetailPage />} />
        <Route path="/add-user" element={<AddUserPage />} />
        <Route path="/manage-applications" element={<ManageApplicationsPage />} />
        <Route path="/manage-roles" element={<ManageRolesPage />} />
      </Routes>
    </Router>
  );
}

export default App;
