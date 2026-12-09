"use client";

import { usePathname } from "next/navigation";
import AuthRouteGuard from "@/components/auth-route-guard";

/**
 * /partner is the public partner sign-up page; everything below it
 * (dashboard, locations, bookings) needs a PARTNER or ADMIN account.
 */
export default function PartnerRouteGuard({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (pathname === "/partner") {
    return <>{children}</>;
  }
  return <AuthRouteGuard allowedRoles={["PARTNER", "ADMIN"]}>{children}</AuthRouteGuard>;
}
