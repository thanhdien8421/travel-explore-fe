import type { Metadata } from "next";
import AdminRouteGuard from "@/components/admin-route-guard";

export const metadata: Metadata = {
  title: "Quản trị",
};

export default function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AdminRouteGuard>{children}</AdminRouteGuard>;
}
