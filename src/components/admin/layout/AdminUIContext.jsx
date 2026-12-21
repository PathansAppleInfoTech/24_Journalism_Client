import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

const AdminUIContext = createContext(null);

const STORAGE_KEY = "24journalism-admin-sidebar-collapsed";

export function AdminUIProvider({ children }) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) === "true";
    } catch {
      return false;
    }
  });

  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, String(sidebarCollapsed));
    } catch {
      // Sidebar state still works when browser storage is unavailable.
    }
  }, [sidebarCollapsed]);

  const toggleSidebar = () => {
    setSidebarCollapsed((current) => !current);
  };

  const toggleMobileSidebar = () => {
    setMobileSidebarOpen((current) => !current);
  };

  const openMobileSidebar = () => {
    setMobileSidebarOpen(true);
  };

  const closeMobileSidebar = () => {
    setMobileSidebarOpen(false);
  };

  const value = useMemo(
    () => ({
      sidebarCollapsed,
      mobileSidebarOpen,
      setSidebarCollapsed,
      toggleSidebar,
      toggleMobileSidebar,
      openMobileSidebar,
      closeMobileSidebar,
    }),
    [sidebarCollapsed, mobileSidebarOpen]
  );

  return (
    <AdminUIContext.Provider value={value}>
      {children}
    </AdminUIContext.Provider>
  );
}

export function useAdminUI() {
  const context = useContext(AdminUIContext);

  if (!context) {
    throw new Error(
      "useAdminUI must be used inside AdminUIProvider."
    );
  }

  return context;
}