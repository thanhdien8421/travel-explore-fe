import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Bản đồ địa điểm",
  description: "Xem các địa điểm du lịch tại TP. Hồ Chí Minh trên bản đồ.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
