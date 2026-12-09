import type { Metadata } from "next";
import PartnerRouteGuard from "@/components/partner-route-guard";

export const metadata: Metadata = {
  title: "Đối tác",
};

export default function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <PartnerRouteGuard>{children}</PartnerRouteGuard>;
}
