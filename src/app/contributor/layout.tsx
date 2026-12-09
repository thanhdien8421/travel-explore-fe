import type { Metadata } from "next";
import AuthRouteGuard from "@/components/auth-route-guard";

export const metadata: Metadata = {
  title: "Cộng tác viên",
};

export default function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AuthRouteGuard allowedRoles={["CONTRIBUTOR", "ADMIN"]}>{children}</AuthRouteGuard>;
}
