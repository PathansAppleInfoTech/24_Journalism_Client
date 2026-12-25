import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";

import { Plus, RefreshCw } from "lucide-react";

import UsersToolbar from "../../components/admin/users/UsersToolbar";
import UsersTable from "../../components/admin/users/UsersTable";
import UserEditorModal from "../../components/admin/users/UserEditorModal";
import PasswordResetModal from "../../components/admin/users/PasswordResetModal";
import UserPermissionsModal from "../../components/admin/users/UserPermissionsModal";
import ListPagination from "../../components/admin/shared/ListPagination";
import ConfirmDialog from "../../components/admin/shared/ConfirmDialog";

import {
  PAGE_SIZE,
  getErrorMessage,
  getUserRole,
  isActiveUser,
} from "../../components/admin/users/userHelpers";

import { headingFont } from "../../components/admin/articles/articleEditorStyles";

import { useAuth } from "../../context/AuthContext";

import {
  getUsers,
  getUser,
  updateUserStatus,
} from "../../services/admin/userService";

export default function Users() {
  const auth = useAuth();

  const currentUser = auth?.user || auth?.currentUser || {};
  const currentUserId = currentUser?.id;

  const actorRole =
    currentUser?.role || currentUser?.role_name || auth?.role || "";

  const isSuperAdmin = actorRole === "super_admin";

  const [users, setUsers] = useState([]);

  const [pagination, setPagination] = useState({
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 1,
  });

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");

  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [actionId, setActionId] = useState(null);

  const [editorOpen, setEditorOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [editorLoading, setEditorLoading] = useState(false);

  const [passwordUser, setPasswordUser] = useState(null);
  const [permissionsUser, setPermissionsUser] = useState(null);
  const [dialog, setDialog] = useState(null);

  const currentPage = pagination.page || 1;

  const hasActiveFilters =
    Boolean(search) || Boolean(roleFilter) || statusFilter !== "all";

  // Search debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());

      setPagination((current) => ({
        ...current,
        page: 1,
      }));
    }, 350);

    return () => clearTimeout(timer);
  }, [searchInput]);

  // Load users
  useEffect(() => {
    let active = true;

    const loadUsers = async () => {
      setLoading(true);

      try {
        const response = await getUsers({
          page: currentPage,
          limit: PAGE_SIZE,
          search,
          role: roleFilter,
          status: statusFilter,
        });

        if (!active) return;

        setUsers(Array.isArray(response.users) ? response.users : []);

        setPagination({
          page: Number(response.pagination?.page || currentPage),
          limit: Number(response.pagination?.limit || PAGE_SIZE),
          total: Number(response.pagination?.total || 0),
          totalPages: Math.max(1, Number(response.pagination?.totalPages || 1)),
        });
      } catch (error) {
        if (!active) return;

        toast.error(getErrorMessage(error));
        setUsers([]);
      } finally {
        if (active) setLoading(false);
      }
    };

    loadUsers();

    return () => {
      active = false;
    };
  }, [currentPage, search, roleFilter, statusFilter, refreshKey]);

  const totalPages = useMemo(
    () => Math.max(1, Number(pagination.totalPages) || 1),
    [pagination.totalPages]
  );

  const canManageUser = (user) => {
    if (isSuperAdmin) return true;

    return (
      actorRole === "admin" &&
      ["reporter", "editor"].includes(getUserRole(user))
    );
  };

  const refreshUsers = () => {
    setRefreshKey((value) => value + 1);
  };

  const goToFirstPage = () =>
    setPagination((current) => ({
      ...current,
      page: 1,
    }));

  const resetFilters = () => {
    setSearchInput("");
    setSearch("");
    setRoleFilter("");
    setStatusFilter("all");
    goToFirstPage();
  };

  // Create user
  const openCreateModal = () => {
    setSelectedUser(null);
    setEditorOpen(true);
  };

  // Edit user
  const openEditModal = async (user) => {
    if (!canManageUser(user)) {
      return toast.error("You cannot manage this user.");
    }

    setEditorLoading(true);

    try {
      const response = await getUser(user.id);

      if (!response.user) {
        throw new Error("User details were not returned.");
      }

      setSelectedUser(response.user);
      setEditorOpen(true);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setEditorLoading(false);
    }
  };

  // Save user
  const handleUserSaved = async () => {
    setEditorOpen(false);
    setSelectedUser(null);
    refreshUsers();
  };

  // Account status
  const runStatusChange = async (user, nextStatus) => {
    setDialog(null);
    setActionId(user.id);

    try {
      await updateUserStatus(user.id, nextStatus);

      toast.success(
        nextStatus
          ? "User account activated successfully."
          : "User account deactivated successfully."
      );

      refreshUsers();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setActionId(null);
    }
  };

  const handleStatusChange = (user) => {
    if (actionId !== null || !canManageUser(user)) return;

    const currentlyActive = isActiveUser(user.is_active);
    const nextStatus = !currentlyActive;

    if (Number(currentUserId) === Number(user.id) && !nextStatus) {
      return toast.error("You cannot deactivate your own account.");
    }

    setDialog({
      title: nextStatus
        ? `Activate ${user.name}?`
        : `Deactivate ${user.name}?`,
      message: nextStatus
        ? "They will be able to sign in to the admin panel again."
        : "They will no longer be able to sign in until the account is activated again.",
      confirmLabel: nextStatus ? "Activate account" : "Deactivate account",
      tone: nextStatus ? "ink" : "brand",
      onConfirm: () => runStatusChange(user, nextStatus),
    });
  };

  // Reset password
  const openPasswordModal = (user) => {
    if (!isSuperAdmin) return;

    setPasswordUser(user);
  };

  // Open permissions
  const openPermissionsModal = (user) => {
    if (!isSuperAdmin) return;

    if (Number(currentUserId) === Number(user.id)) {
      return toast.error("You cannot change your own individual permissions.");
    }

    setPermissionsUser(user);
  };

  const handlePageChange = (page) => {
    if (page < 1 || page > totalPages || loading) return;

    setPagination((current) => ({
      ...current,
      page,
    }));
  };

  const summary =
    loading && !users.length
      ? "Loading accounts…"
      : `${pagination.total.toLocaleString("en-IN")} ${
          pagination.total === 1 ? "account" : "accounts"
        }${hasActiveFilters ? " match your filters" : " in the newsroom"}.`;

  return (
    <div className="flex w-full min-w-0 flex-col gap-6">
      {/* PAGE HEAD */}

      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1
            className={`${headingFont} text-[46px] font-bold leading-none tracking-[0.2px] text-[#16181d]`}
          >
            Users
          </h1>

          <p className="mt-3 max-w-xl text-[14px] leading-relaxed text-[#7d8491]">
            {summary} Manage newsroom accounts, roles and access.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={refreshUsers}
            disabled={loading}
            aria-label="Refresh users"
            title="Refresh users"
            className="grid h-12 w-12 place-items-center rounded-full bg-white text-[#626a76] ring-1 ring-[#e6e8ec] transition-colors hover:text-[#ce2638] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
          </button>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex h-12 items-center gap-2 rounded-full bg-[#ce2638] px-6 text-[14px] font-bold text-white shadow-[0_10px_24px_rgba(206,38,56,0.28)] transition-colors hover:bg-[#b51f30] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16181d]"
          >
            <Plus size={17} strokeWidth={2.4} />
            Add user
          </button>
        </div>
      </div>

      {/* USER MANAGEMENT */}

      <section className="min-w-0 overflow-hidden rounded-3xl bg-white ring-1 ring-[#e6e8ec]">
        <UsersToolbar
          searchInput={searchInput}
          onSearchChange={setSearchInput}
          roleFilter={roleFilter}
          onRoleChange={(role) => {
            setRoleFilter(role);
            goToFirstPage();
          }}
          statusFilter={statusFilter}
          onStatusChange={(status) => {
            setStatusFilter(status);
            goToFirstPage();
          }}
          hasActiveFilters={hasActiveFilters}
          onReset={resetFilters}
        />

        <UsersTable
          users={users}
          loading={loading}
          currentUserId={currentUserId}
          isSuperAdmin={isSuperAdmin}
          actionId={actionId}
          editorLoading={editorLoading}
          hasActiveFilters={hasActiveFilters}
          canManageUser={canManageUser}
          onReset={resetFilters}
          onCreate={openCreateModal}
          onEdit={openEditModal}
          onStatusChange={handleStatusChange}
          onPermissions={openPermissionsModal}
          onPassword={openPasswordModal}
        />

        <ListPagination
          total={pagination.total}
          currentPage={currentPage}
          totalPages={totalPages}
          pageSize={PAGE_SIZE}
          noun="users"
          loading={loading}
          onPageChange={handlePageChange}
        />
      </section>

      {/* CREATE / EDIT MODAL */}
      {editorOpen && (
        <UserEditorModal
          user={selectedUser}
          isSuperAdmin={isSuperAdmin}
          currentUserId={currentUserId}
          onClose={() => {
            if (!editorLoading) {
              setEditorOpen(false);
              setSelectedUser(null);
            }
          }}
          onSaved={handleUserSaved}
        />
      )}

      {/* PASSWORD RESET MODAL */}
      {passwordUser && isSuperAdmin && (
        <PasswordResetModal
          user={passwordUser}
          onClose={() => setPasswordUser(null)}
          onSaved={() => setPasswordUser(null)}
        />
      )}

      {/* INDIVIDUAL PERMISSIONS MODAL */}
      {permissionsUser && isSuperAdmin && (
        <UserPermissionsModal
          user={permissionsUser}
          onClose={() => setPermissionsUser(null)}
        />
      )}

      <ConfirmDialog dialog={dialog} onCancel={() => setDialog(null)} />
    </div>
  );
}