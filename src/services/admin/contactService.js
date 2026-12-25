import axiosInstance from "../../api/axiosInstance";

const unwrap = (response) => response?.data ?? {};

// Get contact messages with filters and pagination
export const getContactMessages = async (params = {}, config = {}) =>
    unwrap(
        await axiosInstance.get("/admin/contact-messages", {
            ...config,
            params,
        })
    );

// Get a single contact message
export const getContactMessageById = async (id, config = {}) =>
    unwrap(
        await axiosInstance.get(
            `/admin/contact-messages/${encodeURIComponent(id)}`,
            config
        )
    );

// Mark a message as read or unread
export const updateContactMessageReadStatus = async (id, isRead) =>
    unwrap(
        await axiosInstance.patch(
            `/admin/contact-messages/${encodeURIComponent(id)}/read-status`,
            {
                is_read: Boolean(isRead),
            }
        )
    );

// Delete a contact message
export const deleteContactMessage = async (id) =>
    unwrap(
        await axiosInstance.delete(
            `/admin/contact-messages/${encodeURIComponent(id)}`
        )
    );