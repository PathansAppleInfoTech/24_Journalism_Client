import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";

import { RefreshCw } from "lucide-react";

import ContactStats from "../../components/admin/contacts/ContactStats";
import ContactsToolbar from "../../components/admin/contacts/ContactsToolbar";
import ContactsTable from "../../components/admin/contacts/ContactsTable";
import ContactMessageModal from "../../components/admin/contacts/ContactMessageModal";
import ListPagination from "../../components/admin/shared/ListPagination";
import ConfirmDialog from "../../components/admin/shared/ConfirmDialog";

import {
  PAGE_SIZE,
  getErrorMessage,
} from "../../components/admin/contacts/contactHelpers";

import { headingFont } from "../../components/admin/articles/articleEditorStyles";

import {
  getContactMessages,
  getContactMessageById,
  updateContactMessageReadStatus,
  deleteContactMessage,
} from "../../services/admin/contactService";

export default function Contacts() {
  const [messages, setMessages] = useState([]);

  const [stats, setStats] = useState({
    total: 0,
    unread: 0,
    read_count: 0,
  });

  const [pagination, setPagination] = useState({
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 1,
  });

  const [statusFilter, setStatusFilter] = useState("all");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [actionId, setActionId] = useState(null);

  const [selectedMessage, setSelectedMessage] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [dialog, setDialog] = useState(null);

  const currentPage = pagination.page || 1;

  const hasActiveFilters = statusFilter !== "all" || Boolean(search);

  // Debounce search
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

  // Load messages
  useEffect(() => {
    let active = true;

    const loadMessages = async () => {
      setLoading(true);

      try {
        const response = await getContactMessages({
          page: currentPage,
          limit: PAGE_SIZE,
          status: statusFilter,
          search,
        });

        if (!active) return;

        const data = response?.data || {};

        setMessages(Array.isArray(data.messages) ? data.messages : []);

        setStats({
          total: Number(data.stats?.total || 0),
          unread: Number(data.stats?.unread || 0),
          read_count: Number(data.stats?.read_count || 0),
        });

        setPagination({
          page: Number(data.pagination?.page || currentPage),
          limit: Number(data.pagination?.limit || PAGE_SIZE),
          total: Number(data.pagination?.total || 0),
          totalPages: Math.max(1, Number(data.pagination?.totalPages || 1)),
        });
      } catch (error) {
        if (!active) return;

        toast.error(getErrorMessage(error));
        setMessages([]);
      } finally {
        if (active) setLoading(false);
      }
    };

    loadMessages();

    return () => {
      active = false;
    };
  }, [currentPage, statusFilter, search, refreshKey]);

  const totalPages = useMemo(
    () => Math.max(1, Number(pagination.totalPages) || 1),
    [pagination.totalPages]
  );

  // Refresh inbox
  const handleRefresh = () => {
    setRefreshKey((value) => value + 1);
  };

  // Open message details
  const handleViewMessage = async (message) => {
    setSelectedMessage(message);
    setDetailLoading(true);

    try {
      const response = await getContactMessageById(message.id);

      const detail = response?.data;

      if (detail) {
        setSelectedMessage(detail);
      }
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setDetailLoading(false);
    }
  };

  const closeDetails = () => {
    if (!detailLoading && actionId === null) {
      setSelectedMessage(null);
    }
  };

  // Mark read / unread
  const handleReadStatusChange = async (message, newReadStatus) => {
    if (!message?.id || actionId !== null) return;

    setActionId(message.id);

    try {
      await updateContactMessageReadStatus(message.id, newReadStatus);

      const updatedValue = newReadStatus ? 1 : 0;

      setMessages((current) =>
        current.map((item) =>
          item.id === message.id ? { ...item, is_read: updatedValue } : item
        )
      );

      setSelectedMessage((current) =>
        current?.id === message.id
          ? { ...current, is_read: updatedValue }
          : current
      );

      toast.success(
        newReadStatus ? "Message marked as read." : "Message marked as unread."
      );

      setRefreshKey((value) => value + 1);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setActionId(null);
    }
  };

  // Delete message
  const runDelete = async (message) => {
    setDialog(null);
    setActionId(message.id);

    try {
      await deleteContactMessage(message.id);

      toast.success("Contact message deleted successfully.");

      if (selectedMessage?.id === message.id) {
        setSelectedMessage(null);
      }

      if (messages.length === 1 && currentPage > 1) {
        setPagination((current) => ({
          ...current,
          page: current.page - 1,
        }));
      } else {
        setRefreshKey((value) => value + 1);
      }
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setActionId(null);
    }
  };

  const handleDeleteMessage = (message) => {
    if (!message?.id || actionId !== null) return;

    setDialog({
      title: "Delete this message?",
      message: `The message from ${message.name || "this sender"} will be permanently deleted. This can’t be undone.`,
      confirmLabel: "Delete message",
      tone: "brand",
      onConfirm: () => runDelete(message),
    });
  };

  // Switch inbox filter
  const handleFilterChange = (newFilter) => {
    setStatusFilter(newFilter);

    setPagination((current) => ({
      ...current,
      page: 1,
    }));
  };

  const resetFilters = () => {
    setSearchInput("");
    setSearch("");
    handleFilterChange("all");
  };

  // Pagination
  const handlePageChange = (page) => {
    if (page < 1 || page > totalPages || loading) {
      return;
    }

    setPagination((current) => ({
      ...current,
      page,
    }));
  };

  const summary =
    loading && !messages.length
      ? "Loading your inbox…"
      : stats.unread > 0
        ? `${stats.unread.toLocaleString("en-IN")} unread ${
            stats.unread === 1 ? "message is" : "messages are"
          } waiting for a reply.`
        : "You are all caught up. No unread messages.";

  return (
    <div className="flex w-full min-w-0 flex-col gap-6">
      {/* PAGE HEAD */}

      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1
            className={`${headingFont} text-[46px] font-bold leading-none tracking-[0.2px] text-[#16181d]`}
          >
            Contact Messages
          </h1>

          <p className="mt-3 max-w-xl text-[14px] leading-relaxed text-[#7d8491]">
            {summary} Manage enquiries and messages from your website visitors.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={loading}
          aria-label="Refresh inbox"
          title="Refresh inbox"
          className="grid h-12 w-12 shrink-0 place-items-center self-start rounded-full bg-white text-[#626a76] ring-1 ring-[#e6e8ec] transition-colors hover:text-[#ce2638] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] disabled:cursor-not-allowed disabled:opacity-60 sm:self-auto"
        >
          <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
        </button>
      </div>

      <ContactStats
        stats={stats}
        status={statusFilter}
        onSelect={handleFilterChange}
      />

      {/* INBOX */}

      <section className="min-w-0 overflow-hidden rounded-3xl bg-white ring-1 ring-[#e6e8ec]">
        <ContactsToolbar
          searchInput={searchInput}
          onSearchChange={setSearchInput}
          hasActiveFilters={hasActiveFilters}
          onReset={resetFilters}
        />

        <ContactsTable
          messages={messages}
          loading={loading}
          actionId={actionId}
          hasActiveFilters={hasActiveFilters}
          onReset={resetFilters}
          onView={handleViewMessage}
          onReadStatusChange={handleReadStatusChange}
          onDelete={handleDeleteMessage}
        />

        <ListPagination
          total={pagination.total}
          currentPage={currentPage}
          totalPages={totalPages}
          pageSize={PAGE_SIZE}
          noun="messages"
          loading={loading}
          onPageChange={handlePageChange}
        />
      </section>

      {selectedMessage && (
        <ContactMessageModal
          message={selectedMessage}
          loading={detailLoading}
          actionLoading={actionId === selectedMessage.id}
          escapeEnabled={!dialog}
          onClose={closeDetails}
          onReadStatusChange={handleReadStatusChange}
          onDelete={handleDeleteMessage}
        />
      )}

      {/* Rendered last so it stacks above the message modal */}
      <ConfirmDialog dialog={dialog} onCancel={() => setDialog(null)} />
    </div>
  );
}