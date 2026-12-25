import axiosInstance from "../../api/axiosInstance";

const unwrap = (response) => response?.data ?? {};

// Get all reader polls
export const getAdminReaderPolls = async (params = {}, config = {}) =>
    unwrap(
        await axiosInstance.get("/admin/reader-polls", {
            ...config,
            params,
        })
    );

// Get a single poll with results
export const getAdminReaderPollById = async (id, config = {}) =>
    unwrap(
        await axiosInstance.get(
            `/admin/reader-polls/${encodeURIComponent(id)}`,
            config
        )
    );

// Create a new poll
export const createReaderPoll = async (payload) =>
    unwrap(
        await axiosInstance.post(
            "/admin/reader-polls",
            payload
        )
    );

// Update an existing poll
export const updateReaderPoll = async (id, payload) =>
    unwrap(
        await axiosInstance.put(
            `/admin/reader-polls/${encodeURIComponent(id)}`,
            payload
        )
    );

// Activate a poll
export const activateReaderPoll = async (id) =>
    unwrap(
        await axiosInstance.patch(
            `/admin/reader-polls/${encodeURIComponent(id)}/activate`,
            {}
        )
    );

// Close a poll
export const closeReaderPoll = async (id) =>
    unwrap(
        await axiosInstance.patch(
            `/admin/reader-polls/${encodeURIComponent(id)}/close`,
            {}
        )
    );

// Delete an eligible draft poll
export const deleteReaderPoll = async (id) =>
    unwrap(
        await axiosInstance.delete(
            `/admin/reader-polls/${encodeURIComponent(id)}`
        )
    );