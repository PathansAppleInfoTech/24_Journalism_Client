import { Navigate } from 'react-router-dom';

export default function RequireAuth({ children }) {
  return localStorage.getItem('24j_token') ? children : <Navigate to="/admin/login" replace />;
}
