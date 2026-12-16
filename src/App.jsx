import { Routes, Route, Navigate } from 'react-router-dom';

import Home from './pages/Home';
import Article from './pages/Article';

import Login from './pages/admin/Login';
import Dashboard from './pages/admin/Dashboard';

import RequireAuth from './components/admin/RequireAuth';
import GuestOnly from './components/admin/GuestOnly';

export default function App() {
  return (
    <Routes>
      {/* PUBLIC WEBSITE */}
      <Route path="/" element={<Home />} />
      <Route path="/news/:slug" element={<Article />} />

      {/* ADMIN LOGIN - ONLY FOR GUESTS */}
      <Route
        path="/admin/login"
        element={
          <GuestOnly>
            <Login />
          </GuestOnly>
        }
      />

      {/* PROTECTED ADMIN ROUTES */}
      <Route path="/admin" element={<RequireAuth />}>
        {/* /admin redirects to dashboard */}
        <Route
          index
          element={<Navigate to="/admin/dashboard" replace />}
        />

        {/* ADMIN DASHBOARD */}
        <Route
          path="dashboard"
          element={<Dashboard />}
        />

        {/* ALL UNDEFINED ADMIN PAGES */}
        <Route
          path="*"
          element={<Navigate to="/admin/dashboard" replace />}
        />
      </Route>

      {/* WEBSITE FALLBACK */}
      <Route path="*" element={<Home />} />
    </Routes>
  );
}