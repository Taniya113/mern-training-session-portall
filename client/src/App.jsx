import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { authService } from './services';
import { clearCredentials, setCredentials } from './store/authSlice';
import { ProtectedRoute, PublicRoute } from './components/ProtectedRoute';
import Home from './components/Home';
import Login from './components/Login';
import Sidebar from './components/Sidebar';
import Navbar from './components/Navbar';
import Dashboard from './components/Dashboard';
import Sessions from './components/Sessions';
import Instructors from './components/Instructors';
import Trainees from './components/Trainees';
import './App.css';

function ProtectedLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="workspace-shell">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="workspace-body">
        <Navbar onToggleSidebar={() => setSidebarOpen((prev) => !prev)} />
        <main className="main-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

function App() {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const { authChecked } = useSelector((state) => state.auth);

  useEffect(() => {
    let active = true;

    authService
      .getMe()
      .then((res) => {
        if (active && res?.user) {
          dispatch(setCredentials(res.user));
        } else if (active) {
          dispatch(clearCredentials());
        }
      })
      .catch(() => {
        if (active) {
          dispatch(clearCredentials());
        }
      });

    return () => {
      active = false;
    };
  }, [dispatch]);

  useEffect(() => {
    function handleUnauthorized() {
      dispatch(clearCredentials());
      queryClient.clear();
    }

    window.addEventListener('auth:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('auth:unauthorized', handleUnauthorized);
  }, [dispatch, queryClient]);

  if (!authChecked) {
    return (
      <div className="app-loading">
        <div className="spinner" />
        <p>Restoring session...</p>
      </div>
    );
  }

  return (
    <Routes>
      <Route path="/" element={<Home />} />

      <Route element={<PublicRoute />}>
        <Route path="/login" element={<Login key="login" initialMode="login" />} />
        <Route path="/register" element={<Login key="register" initialMode="register" />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route element={<ProtectedLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/sessions" element={<Sessions />} />
          <Route path="/instructors" element={<Instructors />} />
          <Route path="/trainees" element={<Trainees />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
