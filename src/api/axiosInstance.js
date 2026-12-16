import axios from 'axios';

const API_BASE_URL =
  import.meta.env.VITE_API_URL || '/api';

const axiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  withCredentials: true,
  headers: {
    Accept: 'application/json',
  },
});

// Separate client for refreshing sessions.
// This prevents refresh requests from entering the
// main Axios response interceptor.
const refreshClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  withCredentials: true,
  headers: {
    Accept: 'application/json',
  },
});

let refreshPromise = null;

function notifySessionExpired() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new Event('24j:auth-expired')
    );
  }
}

axiosInstance.interceptors.response.use(
  (response) => response,

  async (error) => {
    const originalRequest = error.config;

    if (!originalRequest || error.response?.status !== 401) {
      return Promise.reject(error);
    }

    const requestUrl = originalRequest.url || '';

    const isAuthenticationEndpoint =
      /\/auth\/(login|refresh|logout)(?:\?|$)/.test(requestUrl);

    if (isAuthenticationEndpoint) {
      return Promise.reject(error);
    }

    // Do not retry the same API request endlessly.
    if (originalRequest._retry) {
      notifySessionExpired();
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    try {
      // Reuse one refresh request when multiple API
      // requests return 401 at the same time.
      if (!refreshPromise) {
        refreshPromise = refreshClient
          .post('/auth/refresh')
          .finally(() => {
            refreshPromise = null;
          });
      }

      await refreshPromise;

      // Browser automatically sends the newly issued
      // access cookie on this retry.
      return axiosInstance(originalRequest);

    } catch (refreshError) {
      notifySessionExpired();

      return Promise.reject(refreshError);
    }
  }
);

export default axiosInstance;