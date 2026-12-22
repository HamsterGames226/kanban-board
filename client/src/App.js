import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import { ToastProvider } from './context/ToastContext';
import { I18nProvider } from './i18n';
import { HotkeyProvider } from './components/Hotkeys/HotkeyProvider';
import HotkeyHelp from './components/Hotkeys/HotkeyHelp';
import Login from './components/Auth/Login';
import Register from './components/Auth/Register';
import Dashboard from './components/Dashboard/Dashboard';
import Board from './components/Board/Board';
import Profile from './components/Profile/Profile';
import Navbar from './components/common/Navbar';
import './App.css';

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading-screen"><div className="loading-spinner" /></div>;
  return user ? children : <Navigate to="/login" />;
}

function AppContent() {
  const { user } = useAuth();
  return (
    <Router>
      {user && <Navbar />}
      <Routes>
        <Route path="/login" element={user ? <Navigate to="/dashboard" /> : <Login />} />
        <Route path="/register" element={user ? <Navigate to="/dashboard" /> : <Register />} />
        <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
        <Route path="/board/:id" element={
          <ProtectedRoute><Board /></ProtectedRoute>
        } />
        <Route path="/" element={<Navigate to="/dashboard" />} />
      </Routes>
      <HotkeyHelp />
    </Router>
  );
}

function App() {
  return (
    <I18nProvider>
      <ToastProvider>
        <AuthProvider>
          <SocketProvider>
            <HotkeyProvider>
              <AppContent />
            </HotkeyProvider>
          </SocketProvider>
        </AuthProvider>
      </ToastProvider>
    </I18nProvider>
  );
}

export default App;