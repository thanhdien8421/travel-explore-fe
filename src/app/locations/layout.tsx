import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "Địa điểm", template: "%s | Travel Explore" },
  description: "Khám phá các địa điểm du lịch tại TP. Hồ Chí Minh: tìm kiếm, lọc theo danh mục và xem đánh giá.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
