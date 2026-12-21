export default function hasPermission(permissions, permissionKey) {
    if (!permissionKey || permissions == null) {
        return true;
    }

    if (Array.isArray(permissions)) {
        const match = permissions.find((permission) => {
            if (typeof permission === "string") {
                return permission === permissionKey;
            }

            return (
                permission?.key === permissionKey ||
                permission?.permission === permissionKey
            );
        });

        if (typeof match === "string") {
            return true;
        }

        return Boolean(match?.granted ?? match?.allowed ?? false);
    }

    if (typeof permissions === "object") {
        return permissions[permissionKey] === true;
    }

    return false;
}