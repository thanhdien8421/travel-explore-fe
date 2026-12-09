import type { Metadata } from "next";
import { Inter, Playfair_Display, Roboto } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/contexts/auth-context";
import { preconnect } from "react-dom";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "vietnamese"],
});

const roboto = Roboto({
  variable: "--font-roboto",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "700"],
});

// Add Playfair Display
const playfairDisplay = Playfair_Display({
  variable: "--font-playfair-display",
  subsets: ["latin", "vietnamese"],
  weight: ["700"], // Use bold for hero title
});

const description =
  "Khám phá những địa điểm độc đáo, yêu thích của người dân địa phương và những điểm tham quan không thể bỏ lỡ tại Việt Nam";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://travel-explore-fe.vercel.app"),
  title: {
    default: "Travel Explore – Khám phá TP. Hồ Chí Minh",
    template: "%s | Travel Explore",
  },
  description,
  openGraph: {
    title: "Travel Explore",
    description,
    type: "website",
    locale: "vi_VN",
    images: ["/logo.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Every page talks to the API from the browser: open that connection early.
  preconnect(process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000", { crossOrigin: "anonymous" });

  return (
    <html lang="vi">
      <body
        className={`${inter.variable} ${roboto.variable} ${playfairDisplay.variable} antialiased`}
      >
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
