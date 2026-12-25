import axiosInstance from "../../api/axiosInstance";

const unwrap = (response) => response?.data ?? response;

// Get comments with search, status filter and pagination
export const getAdminComments = async (params = {}, config = {}) =>
    unwrap(
        await axiosInstance.get("/admin/comments", {
            ...config,
            params,
        })
    );

// Get a single comment
export const getAdminCommentById = async (id, config = {}) =>
    unwrap(
        await axiosInstance.get(
            `/admin/comments/${encodeURIComponent(id)}`,
            config
        )
    );

// Approve, reject or return a comment to pending
export const updateCommentStatus = async (id, status) =>
    unwrap(
        await axiosInstance.patch(
            `/admin/comments/${encodeURIComponent(id)}/status`,
            { status }
        )
    );

// Delete a comment
export const deleteComment = async (id) =>
    unwrap(
        await axiosInstance.delete(
            `/admin/comments/${encodeURIComponent(id)}`
        )
    );