import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
} from 'react';

import toast, { Toaster } from 'react-hot-toast';

import axiosInstance from '../api/axiosInstance';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    // Restore the existing session.
    // Axios automatically refreshes an expired access token.
    const refreshUser = useCallback(async () => {
        try {
            const response = await axiosInstance.get('/auth/me');

            const account = response.data?.user;

            if (!account) {
                setUser(null);
                return null;
            }

            setUser(account);
            return account;

        } catch {
            setUser(null);
            return null;

        } finally {
            setLoading(false);
        }
    }, []);

    // Login.
    // The backend sets both HttpOnly cookies.
    const login = useCallback(async (credentials) => {
        const response = await axiosInstance.post(
            '/auth/login',
            credentials
        );

        const account = response.data?.user;

        if (!account) {
            throw new Error(
                'Unable to establish an administrator session.'
            );
        }

        setUser(account);

        return account;
    }, []);

    // Logout.
    // The backend revokes the refresh session and clears cookies.
    const logout = useCallback(async () => {
        try {
            await axiosInstance.post('/auth/logout');

        } finally {
            setUser(null);
        }
    }, []);

    // Handle an expired or revoked session.
    useEffect(() => {
        const handleSessionExpired = () => {
            setUser((currentUser) => {
                if (currentUser) {
                    toast.error(
                        'Your administrator session has expired. Please sign in again.',
                        { id: 'admin-session-expired' }
                    );
                }

                return null;
            });
        };

        window.addEventListener(
            '24j:auth-expired',
            handleSessionExpired
        );

        return () => {
            window.removeEventListener(
                '24j:auth-expired',
                handleSessionExpired
            );
        };
    }, []);

    // Check session when the application loads.
    useEffect(() => {
        refreshUser();
    }, [refreshUser]);

    const value = useMemo(() => ({
        user,
        loading,
        isAuthenticated: Boolean(user),
        login,
        logout,
        refreshUser,
    }), [
        user,
        loading,
        login,
        logout,
        refreshUser,
    ]);

    return (
        <AuthContext.Provider value={value}>
            <Toaster
                position="top-right"
                reverseOrder={false}
                gutter={10}
                toastOptions={{
                    duration: 3500,
                    style: {
                        background: '#20242b',
                        color: '#ffffff',
                        fontSize: '12px',
                        fontWeight: 600,
                        borderRadius: '5px',
                        padding: '12px 16px',
                        boxShadow: '0 8px 30px rgba(0,0,0,0.15)',
                    },
                    success: {
                        duration: 3000,
                    },
                    error: {
                        duration: 4500,
                    },
                }}
            />

            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);

    if (!context) {
        throw new Error(
            'useAuth must be used inside AuthProvider'
        );
    }

    return context;
}