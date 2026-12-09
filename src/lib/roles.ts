/** Vietnamese display label for a user role. */
export const getRoleLabel = (role: string | undefined | null): string => {
  switch (role) {
    case "ADMIN": return "Quản trị viên";
    case "PARTNER": return "Đối tác";
    case "CONTRIBUTOR": return "Cộng tác viên";
    default: return "Người dùng";
  }
};
