"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import NavBar from "@/components/nav-bar";
import Footer from "@/components/footer";
import LocationForm from "@/components/location-form";
import { useAuth } from "@/contexts/auth-context";
import { openLoginModal } from "@/lib/auth-events";

export default function AddLocationPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading } = useAuth();

  // Ask anonymous visitors to log in right away; the form appears once they do.
  useEffect(() => {
    if (!isLoading && !isAuthenticated) openLoginModal();
  }, [isLoading, isAuthenticated]);

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-50">
        <NavBar />
        <main className="max-w-xl mx-auto px-4 py-24 text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-3">Thêm Địa Điểm Mới</h1>
          <p className="text-gray-600 mb-6">Vui lòng đăng nhập để chia sẻ địa điểm với cộng đồng.</p>
          <button
            type="button"
            onClick={openLoginModal}
            className="px-6 py-2.5 bg-gray-900 text-white font-semibold rounded-lg hover:bg-gray-800 transition-colors"
          >
            Đăng nhập
          </button>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <NavBar />

      <main className="max-w-4xl mx-auto px-4 py-12">
        {/* Page Header */}
        <div className="mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-3">
            Thêm Địa Điểm Mới
          </h1>
          <p className="text-gray-600 text-lg">
            Chia sẻ những địa điểm yêu thích của bạn với cộng đồng.
            <br />
            Các địa điểm mới sẽ được duyệt bởi đội ngũ của chúng tôi trước khi công khai.
          </p>
        </div>

        {/* Info Alert */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-8">
          <div className="flex gap-3">
            <svg className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
            </svg>
            <div className="text-sm text-blue-800">
              <p className="font-medium mb-1">Hướng dẫn:</p>
              <ul className="list-disc list-inside space-y-1">
                <li>Điền đầy đủ thông tin cơ bản (tên, mô tả, phường)</li>
                <li>Chọn vị trí chính xác trên bản đồ để tăng tính xác thực</li>
                <li>Thêm hình ảnh chất lượng cao để làm nổi bật địa điểm</li>
                <li>Thời gian duyệt thường là 24-48 giờ</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Location Form */}
        <LocationForm
          onSuccess={(slug) => {
            router.push(`/locations/${slug}`);
          }}
        />
      </main>
      <Footer />
    </div>
  );
}
