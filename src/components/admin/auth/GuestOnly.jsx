import { Navigate, useLocation } from 'react-router-dom';
import { LoaderCircle } from 'lucide-react';

import { useAuth } from '../../../context/AuthContext';

export default function GuestOnly({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f6f7f8]">
        <div className="flex flex-col items-center gap-3">
          <LoaderCircle
            className="animate-spin text-[#ce2638]"
            size={30}
          />

          <p className="text-sm font-medium text-[#737d89]">
            Checking administrator session...
          </p>
        </div>
      </div>
    );
  }

  if (user) {
    const requestedPath = location.state?.from?.pathname;

    const redirectTo =
      requestedPath &&
      requestedPath !== '/admin/login'
        ? requestedPath
        : '/admin/dashboard';

    return <Navigate to={redirectTo} replace />;
  }

  return children;
}