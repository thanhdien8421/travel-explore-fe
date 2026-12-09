import type { Metadata } from "next";
import AuthRouteGuard from "@/components/auth-route-guard";

export const metadata: Metadata = {
  title: "Trang cá nhân",
};

export default function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AuthRouteGuard>{children}</AuthRouteGuard>;
}
