"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import LocationPicker from "@/components/location-picker";
import MultiImageUpload from "@/components/multi-image-upload";
import { apiService, API_BASE_URL, CreatePlaceDto, Category, PlaceDetail } from "@/lib/api";
import { MdLightbulb } from "react-icons/md";
import { compressImage } from "@/lib/image-compress";
import { useAuth } from "@/contexts/auth-context";

interface PlaceFormData {
  name: string;
  description: string;
  street_address: string;
  ward: string;
  district: string;
  province_city: string;
  location_description: string;
  cover_image_url: string;
  opening_hours: string;
  price_info: string;
  contact_info: string;
  tips_notes: string;
  is_featured: boolean;
  categoryIds: string[];
  latitude: number | null;
  longitude: number | null;
}

interface LocationFormProps {
  initialData?: PlaceDetail | null;
  onSuccess?: (placeSlug: string) => void;
  isEditing?: boolean;
}

export default function LocationForm({ initialData, onSuccess, isEditing = false }: LocationFormProps) {
  // Featuring a place is an admin decision (the API ignores it for other roles).
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";
  const [activeTab, setActiveTab] = useState<"info" | "map">("info");
  const [formData, setFormData] = useState<PlaceFormData>({
    name: "",
    description: "",
    street_address: "",
    ward: "",
    district: "",
    province_city: "",
    location_description: "",
    cover_image_url: "",
    opening_hours: "",
    price_info: "",
    contact_info: "",
    tips_notes: "",
    is_featured: false,
    categoryIds: [],
    latitude: null,
    longitude: null,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [imageWarning, setImageWarning] = useState(false);
  const [publishedDirectly, setPublishedDirectly] = useState(false);
  const [showCoordWarning, setShowCoordWarning] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [uploadedImages, setUploadedImages] = useState<{
    newImages: Array<{ file: File; preview: string; isCover: boolean }>;
    deletedImageIds: string[];
    existingImages?: Array<{ id: string; image_url: string; is_cover: boolean; caption?: string | null }>;
  }>({
    newImages: [],
    deletedImageIds: [],
    existingImages: [],
  });

  // Stable empty array to prevent infinite loop when existingImages prop changes
  const emptyImages = useMemo(() => [], []);

  // Initialize form with data if editing
  useEffect(() => {
    if (initialData) {
      setFormData({
        name: initialData.name || "",
        description: initialData.description || "",
        street_address: initialData.street_address || "",
        ward: initialData.ward || "",
        district: initialData.district || "",
        province_city: initialData.province_city || "",
        location_description: initialData.location_description || "",
        cover_image_url: initialData.cover_image_url || "",
        opening_hours: initialData.opening_hours || "",
        price_info: initialData.price_info || "",
        contact_info: initialData.contact_info || "",
        tips_notes: initialData.tips_notes || "",
        is_featured: initialData.is_featured || false,
        categoryIds: initialData.categories?.map(c => c.id) || [],
        latitude: initialData.latitude ? Number(initialData.latitude) : null,
        longitude: initialData.longitude ? Number(initialData.longitude) : null,
      });
    }
  }, [initialData]);

  // Fetch categories on component mount
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const data = await apiService.getCategories();
        setCategories(data);
      } catch (err) {
        console.error("Lỗi khi tải danh mục:", err);
      } finally {
        setCategoriesLoading(false);
      }
    };
    fetchCategories();
  }, []);

  const handleCategoryChange = (categoryId: string) => {
    setFormData(prev => {
      const newCategoryIds = prev.categoryIds.includes(categoryId)
        ? prev.categoryIds.filter(id => id !== categoryId)
        : [...prev.categoryIds, categoryId];
      return { ...prev, categoryIds: newCategoryIds };
    });
  };

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value, type } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === "checkbox" ? (e.target as HTMLInputElement).checked : value,
    }));
  };

  const handleLocationChange = (lat: number, lng: number) => {
    setFormData(prev => ({
      ...prev,
      latitude: lat,
      longitude: lng,
    }));
  };

  const clearCoordinates = () => {
    setFormData(prev => ({
      ...prev,
      latitude: null,
      longitude: null,
    }));
    setShowCoordWarning(false);
  };

  const handleImageUpload = (url: string) => {
    setFormData(prev => ({
      ...prev,
      cover_image_url: url,
    }));
  };

  const handleImageRemove = () => {
    setFormData(prev => ({
      ...prev,
      cover_image_url: "",
    }));
  };

  const handleImagesChanged = useCallback((data: {
    newImages: Array<{ file: File; preview: string; isCover: boolean }>;
    deletedImageIds: string[];
    existingImages: Array<{ id: string; image_url: string; is_cover: boolean; caption?: string | null }>;
  }) => {
    setUploadedImages(data);
  }, []);

  const deleteImages = async (imageIds: string[], token: string) => {
    if (!imageIds || imageIds.length === 0) {
      return; // No images to delete
    }

    try {
      const API_URL = API_BASE_URL;

      for (const imageId of imageIds) {
        const deleteResponse = await fetch(`${API_URL}/api/upload/image/${imageId}`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        });

        if (!deleteResponse.ok) {
          const errorData = await deleteResponse.text();
          console.error(`Backend error deleting image ${imageId}:`, errorData);
          throw new Error(`Không thể xóa ảnh: ${deleteResponse.status}`);
        }
      }
    } catch (err) {
      console.error("Error deleting images:", err);
      throw err;
    }
  };

  const updateCoverImages = async (placeId: string, existingImages: Array<{ id: string; image_url: string; is_cover: boolean; caption?: string | null }>, deletedImageIds: string[], token: string) => {
    if (!existingImages || existingImages.length === 0) {
      return; // No images to update
    }

    try {
      const API_URL = API_BASE_URL;

      // Filter out deleted images
      const activeImages = existingImages.filter(img => !deletedImageIds.includes(img.id));
      
      if (activeImages.length === 0) {
        return; // No active images to update
      }

      // Find which image should be cover (is_cover: true)
      const coverImage = activeImages.find(img => img.is_cover === true);

      if (!coverImage) {
        return; // No cover image to set
      }

      // Only update the cover image (backend will handle unsetting other covers)
      const updateResponse = await fetch(`${API_URL}/api/upload/image/${coverImage.id}`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          isCover: true,
        }),
      });

      if (!updateResponse.ok) {
        const errorData = await updateResponse.text();
        console.error(`Backend error updating image ${coverImage.id}:`, errorData);
        throw new Error(`Không thể cập nhật ảnh: ${updateResponse.status}`);
      }
    } catch (err) {
      console.error("Error updating cover images:", err);
      throw err;
    }
  };

  const uploadPlaceImages = async (placeId: string, token: string) => {
    if (!uploadedImages.newImages || uploadedImages.newImages.length === 0) {
      return; // No images to upload
    }

    try {
      const API_URL = API_BASE_URL;

      for (let i = 0; i < uploadedImages.newImages.length; i++) {
        const image = uploadedImages.newImages[i];
        // Large photos are shrunk to <=1920px JPEG first (much faster pages later).
        const file = await compressImage(image.file);
        const fileExt = file.name.split('.').pop();
        // Simple filename without path
        const simpleFileName = `${Date.now()}-${i}-${Math.random().toString(36).substring(7)}.${fileExt}`;

        // Step 1: Get signed URL from backend (include placeId and metadata)
        const signedUrlResponse = await fetch(`${API_URL}/api/upload/signed-url`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ 
            fileName: simpleFileName,
            placeId: placeId,
            isCover: image.isCover,
            caption: `Image ${i + 1}`,
          }),
        });

        if (!signedUrlResponse.ok) {
          const errorData = await signedUrlResponse.text();
          console.error("Backend error:", errorData);
          throw new Error(`Không thể lấy signed URL: ${signedUrlResponse.status}`);
        }

        const { signedUrl, imageId } = await signedUrlResponse.json();

        // Step 2: Upload file to Supabase using signed URL
        const uploadResponse = await fetch(signedUrl, {
          method: 'PUT',
          body: file,
          headers: {
            'Content-Type': file.type,
          },
        }).catch(() => null);

        if (!uploadResponse?.ok) {
          // The backend already saved the image row: remove it, or the place
          // would show a broken image forever.
          if (imageId) {
            await fetch(`${API_URL}/api/upload/image/${imageId}`, {
              method: 'DELETE',
              headers: { 'Authorization': `Bearer ${token}` },
            }).catch(() => undefined);
          }
          throw new Error(`Upload failed with status ${uploadResponse?.status ?? 'network error'}`);
        }
      }
    } catch (err) {
      console.error("Error uploading images:", err);
      throw err;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);
    setImageWarning(false);

    if (formData.latitude === null || formData.longitude === null) {
      setShowCoordWarning(true);
    } else {
      setShowCoordWarning(false);
    }

    try {
      if (!formData.name || !formData.description || !formData.ward) {
        setError("Vui lòng điền đầy đủ thông tin bắt buộc (tên, mô tả, phường)");
        setIsSubmitting(false);
        return;
      }

      if (formData.latitude === null || formData.longitude === null) {
        setError("Vui lòng chọn vị trí trên bản đồ");
        setIsSubmitting(false);
        return;
      }

      const placeData: CreatePlaceDto = {
        name: formData.name,
        description: formData.description,
        streetAddress: formData.street_address,
        ward: formData.ward,
        district: formData.district || undefined,
        provinceCity: formData.province_city || undefined,
        locationDescription: formData.location_description || undefined,
        coverImageUrl: formData.cover_image_url || undefined,
        openingHours: formData.opening_hours || undefined,
        priceInfo: formData.price_info || undefined,
        contactInfo: formData.contact_info || undefined,
        tipsNotes: formData.tips_notes || undefined,
        ...(isAdmin ? { isFeatured: formData.is_featured } : {}),
        categoryIds: formData.categoryIds,
        latitude: formData.latitude ?? undefined,
        longitude: formData.longitude ?? undefined,
      };

      const token = localStorage.getItem("auth_token");
      if (!token) {
        setError("Vui lòng đăng nhập");
        setIsSubmitting(false);
        return;
      }

      let createdPlace: PlaceDetail;
      const API_URL = API_BASE_URL;

      if (isEditing && initialData?.id) {
        // Update place (admin path)
        createdPlace = await apiService.updatePlace(initialData.id, placeData, token);
      } else {
        // Create place - use user submission endpoint for new places
        const submitResponse = await fetch(`${API_URL}/api/places/submit`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(placeData),
        });

        if (!submitResponse.ok) {
          const errorData = await submitResponse.json().catch(() => ({}));
          throw new Error(errorData.message || 'Lỗi khi gửi địa điểm');
        }

        const responseData = await submitResponse.json();
        createdPlace = responseData.place;
        setPublishedDirectly(responseData.place?.status === "APPROVED");
      }

      let imageProblem = false;

      // Handle image operations (delete then upload then update cover)
      if (uploadedImages.deletedImageIds && uploadedImages.deletedImageIds.length > 0) {
        try {
          await deleteImages(uploadedImages.deletedImageIds, token);
        } catch (deleteErr) {
          console.error("Image operation failed:", deleteErr);
          imageProblem = true;
        }
      }

      if (uploadedImages.newImages && uploadedImages.newImages.length > 0) {
        try {
          await uploadPlaceImages(createdPlace.id, token);
        } catch (uploadErr) {
          console.error("Image operation failed:", uploadErr);
          imageProblem = true;
        }
      }

      // Update cover image flags if editing and existing images were modified
      if (isEditing && initialData?.id && uploadedImages.existingImages && uploadedImages.existingImages.length > 0) {
        try {
          await updateCoverImages(initialData.id, uploadedImages.existingImages, uploadedImages.deletedImageIds || [], token);
        } catch (updateErr) {
          console.error("Image operation failed:", updateErr);
          imageProblem = true;
        }
      }

      setImageWarning(imageProblem);
      setSuccess(true);
      setTimeout(() => {
        setSuccess(false);
        if (onSuccess) {
          onSuccess(createdPlace.slug);
        }
      }, imageProblem ? 3500 : 2000);
    } catch (err) {
      const message = err instanceof Error && err.message ? err.message : "";
      setError(`Không thể lưu địa điểm. ${message || "Vui lòng thử lại sau."}`);
      console.error("Failed to save place:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      {/* Success Modal */}
      {success && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-8 text-center animate-in fade-in zoom-in duration-300">
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <svg className="w-10 h-10 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h3 className="text-2xl font-bold text-gray-900 mb-3">Thành công!</h3>
            {isEditing ? (
              <>
                <p className="text-gray-600 mb-2">Địa điểm đã được cập nhật.</p>
                <p className="text-sm text-gray-500">Chuyển đến trang chi tiết</p>
              </>
            ) : (
              <>
                <p className="text-gray-600 mb-2">
                  {publishedDirectly ? "Địa điểm đã được tạo và hiển thị công khai." : "Địa điểm của bạn đã được gửi thành công!"}
                </p>
                {!publishedDirectly && (
                  <p className="text-sm text-gray-500">Đang chờ duyệt từ đội ngũ của chúng tôi...</p>
                )}
              </>
            )}
            {imageWarning && (
              <p className="mt-3 text-sm text-amber-700 bg-amber-50 rounded-lg p-2">
                Một số ảnh chưa được xử lý. Bạn có thể chỉnh sửa địa điểm để thử lại.
              </p>
            )}
            <div className="mt-6">
              <div className="relative mx-auto w-8 h-8">
                <div className="animate-spin rounded-full h-8 w-8 border-4 border-gray-300"></div>
                <div className="animate-spin absolute top-0 left-0 w-8 h-8 rounded-full border-4 border-transparent border-t-green-600 border-r-green-600"></div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center">
            <svg className="h-5 w-5 text-red-400 mr-2" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
            </svg>
            <p className="text-red-800">{error}</p>
          </div>
        </div>
      )}

      {/* Coordinate Warning */}
      {showCoordWarning && (
        <div className="mb-6 bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <div className="flex items-start">
            <svg className="h-5 w-5 text-yellow-400 mr-2 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
            <div>
              <p className="text-yellow-800 font-medium">Chưa chọn vị trí trên bản đồ</p>
              <p className="text-yellow-700 text-sm mt-1">
                Hệ thống sẽ cố gắng xác định tọa độ từ địa chỉ bạn nhập. Để tăng độ chính xác, 
                hãy chuyển sang tab &quot;Bản đồ&quot; và chọn vị trí chính xác.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab("map")}
                className="mt-2 text-sm bg-yellow-600 text-white px-3 py-1 rounded hover:bg-yellow-700 transition-colors"
              >
                Chuyển sang bản đồ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Hình ảnh - Ngoài tab để tránh reset khi chuyển tab */}
      <div className="bg-white rounded-lg shadow-sm overflow-hidden p-6 mb-6">
        <MultiImageUpload
          onImagesChanged={handleImagesChanged}
          label="Hình ảnh địa điểm"
          maxImages={20}
          existingImages={initialData?.images || emptyImages}
        />
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-lg shadow-sm overflow-hidden">
        <div className="flex border-b border-gray-200">
          <button
            type="button"
            onClick={() => setActiveTab("info")}
            className={`flex-1 px-6 py-4 font-semibold text-sm transition-colors ${
              activeTab === "info"
                ? "text-gray-900 border-b-2 border-gray-900 bg-white"
                : "text-gray-500 hover:text-gray-700 hover:bg-gray-50"
            }`}
          >
            <div className="flex items-center justify-center gap-2">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Thông tin cơ bản
            </div>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("map")}
            className={`flex-1 px-6 py-4 font-semibold text-sm transition-colors ${
              activeTab === "map"
                ? "text-gray-900 border-b-2 border-gray-900 bg-white"
                : "text-gray-500 hover:text-gray-700 hover:bg-gray-50"
            }`}
          >
            <div className="flex items-center justify-center gap-2">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
              </svg>
              Thông tin chi tiết & Vị trí
            </div>
          </button>
        </div>

        {/* Tab Content */}
        <div className="p-6">
          {activeTab === "info" && (
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Tên địa điểm */}
              <div>
                <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-2">
                  Tên địa điểm <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  required
                  placeholder="Ví dụ: Chợ Bến Thành"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-gray-500 focus:border-gray-500"
                />
              </div>

              {/* Mô tả */}
              <div>
                <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-2">
                  Mô tả <span className="text-red-500">*</span>
                </label>
                <textarea
                  id="description"
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  required
                  rows={4}
                  placeholder="Mô tả chi tiết về địa điểm này..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-gray-500 focus:border-gray-500"
                />
              </div>

              {/* Đường/Địa chỉ */}
              <div>
                <label htmlFor="street_address" className="block text-sm font-medium text-gray-700 mb-2">
                  Số nhà, tên đường 
                </label>
                <input
                  type="text"
                  id="street_address"
                  name="street_address"
                  value={formData.street_address}
                  onChange={handleInputChange}
                  required
                  placeholder="Ví dụ: 1 Công xã Paris"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-gray-500 focus:border-gray-500"
                />
              </div>

              {/* Phường */}
              <div>
                <label htmlFor="ward" className="block text-sm font-medium text-gray-700 mb-2">
                  Phường <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  id="ward"
                  name="ward"
                  value={formData.ward}
                  onChange={handleInputChange}
                  required
                  placeholder="Ví dụ: Bến Nghé"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-gray-500 focus:border-gray-500"
                />
              </div>

              {/* Quận */}
              <div>
                <label htmlFor="district" className="block text-sm font-medium text-gray-700 mb-2">
                  Quận/Huyện <i>(Nhập đầy đủ cả 3 cấp nếu là địa chỉ cũ)</i>
                </label>
                <input
                  type="text"
                  id="district"
                  name="district"
                  value={formData.district}
                  onChange={handleInputChange}
                  placeholder="Ví dụ: Quận 1"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-gray-500 focus:border-gray-500"
                />
              </div>

              {/* Tỉnh/TP */}
              <div>
                <label htmlFor="province_city" className="block text-sm font-medium text-gray-700 mb-2">
                  Tỉnh/Thành phố
                </label>
                <input
                  type="text"
                  id="province_city"
                  name="province_city"
                  value={formData.province_city}
                  onChange={handleInputChange}
                  placeholder="Ví dụ: Thành phố Hồ Chí Minh"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-gray-500 focus:border-gray-500"
                />
              </div>

              {/* Mô tả vị trí */}
              <div>
                <label htmlFor="location_description" className="block text-sm font-medium text-gray-700 mb-2">
                  Mô tả vị trí
                </label>
                <input
                  type="text"
                  id="location_description"
                  name="location_description"
                  value={formData.location_description}
                  onChange={handleInputChange}
                  placeholder="Ví dụ: Gần tuyến Metro số 1"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-gray-500 focus:border-gray-500"
                />
                <p className="mt-1 text-sm text-gray-500 flex items-center gap-2">
                  <MdLightbulb className="w-4 h-4 text-amber-500 flex-shrink-0" />
                  <span><strong>Mẹo:</strong> Nếu địa chỉ không rõ ràng hoặc không có trên bản đồ, hãy sử dụng tab &quot;Bản đồ&quot; để chọn vị trí chính xác.</span>
                </p>
              </div>

              {/* Danh mục địa điểm */}
              <div className="flex gap-4 pt-4">
                <button
                  type="button"
                  onClick={() => window.history.back()}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("map")}
                  className="flex-1 px-4 py-2 bg-gray-800 text-white rounded-md hover:bg-gray-900 transition-colors"
                >
                  Tiếp tục →
                </button>
              </div>
            </form>
          )}

          {activeTab === "map" && (
            <div className="space-y-6">
              {/* Location picker section */}
              <div className="pt-6">
                <div className="text-center mb-4">
                  <h4 className="text-base font-semibold text-gray-900 mb-2">
                    Chọn vị trí trên bản đồ
                  </h4>
                  <p className="text-sm text-gray-600">
                    Chọn vị trí chính xác bằng cách nhấp vào bản đồ (tùy chọn)
                  </p>
                  
                  {/* Coordinate Status */}
                  <div className="mt-3">
                    {formData.latitude && formData.longitude ? (
                      <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                        ✓ Đã chọn tọa độ chính xác
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                        ⚠ Tùy chọn - Hệ thống sẽ tự động xác định từ địa chỉ
                      </span>
                    )}
                  </div>
                </div>
                
                <LocationPicker
                  latitude={formData.latitude}
                  longitude={formData.longitude}
                  onLocationChange={handleLocationChange}
                />
                
                {/* Show current coordinates and address */}
                {(formData.latitude || formData.street_address) && (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-4">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-medium text-blue-900">Thông tin vị trí:</h4>
                      {formData.latitude && formData.longitude && (
                        <button
                          type="button"
                          onClick={clearCoordinates}
                          className="text-xs text-blue-600 hover:text-blue-800 underline"
                        >
                          Xóa tọa độ
                        </button>
                      )}
                    </div>
                    {formData.latitude && formData.longitude && (
                      <p className="text-sm text-blue-800">
                        <strong>Tọa độ:</strong> {formData.latitude.toFixed(6)}, {formData.longitude.toFixed(6)}
                      </p>
                    )}
                    {formData.street_address && (
                      <p className="text-sm text-blue-800 mt-1">
                        <strong>Địa chỉ:</strong> {formData.street_address}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Additional info section */}
              <div className="border-t pt-6">
                <h4 className="text-base font-semibold text-gray-900 mb-4">
                  Thông tin bổ sung
                </h4>

                {/* Danh mục */}
                <div className="mb-6">
                  <label className="block text-sm font-medium text-gray-700 mb-3">
                    Danh mục <span className="text-gray-500 font-normal">(Tùy chọn)</span>
                  </label>
                  {categoriesLoading ? (
                    <div className="text-center py-4">
                      <div className="inline-block">
                        <div className="relative w-6 h-6">
                          <div className="animate-spin rounded-full h-6 w-6 border-2 border-gray-300"></div>
                          <div className="animate-spin absolute top-0 left-0 w-6 h-6 rounded-full border-2 border-transparent border-t-gray-700 border-r-gray-700"></div>
                        </div>
                      </div>
                    </div>
                  ) : categories.length > 0 ? (
                    <div className="grid grid-cols-2 gap-3">
                      {categories.map((category) => (
                        <label
                          key={category.id}
                          className="flex items-center p-3 border border-gray-300 rounded-md cursor-pointer hover:bg-gray-50 transition-colors"
                        >
                          <input
                            type="checkbox"
                            checked={formData.categoryIds.includes(category.id)}
                            onChange={() => handleCategoryChange(category.id)}
                            className="h-4 w-4 text-gray-600 focus:ring-gray-500 border-gray-300 rounded"
                          />
                          <span className="ml-2 text-sm font-medium text-gray-700">
                            {category.name}
                          </span>
                        </label>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-gray-500">Không có danh mục nào</p>
                  )}
                </div>

                {/* Giờ mở cửa */}
                <div className="mb-6">
                  <label htmlFor="opening_hours" className="block text-sm font-medium text-gray-700 mb-2">
                    Giờ mở cửa
                  </label>
                  <input
                    type="text"
                    id="opening_hours"
                    name="opening_hours"
                    value={formData.opening_hours}
                    onChange={handleInputChange}
                    placeholder="Ví dụ: 8:00 - 17:00 hàng ngày"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-gray-500 focus:border-gray-500"
                  />
                </div>

                {/* Thông tin giá */}
                <div className="mb-6">
                  <label htmlFor="price_info" className="block text-sm font-medium text-gray-700 mb-2">
                    Thông tin giá
                  </label>
                  <input
                    type="text"
                    id="price_info"
                    name="price_info"
                    value={formData.price_info}
                    onChange={handleInputChange}
                    placeholder="Ví dụ: Miễn phí hoặc 50,000 VND/người"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-gray-500 focus:border-gray-500"
                  />
                </div>

                {/* Thông tin liên hệ */}
                <div className="mb-6">
                  <label htmlFor="contact_info" className="block text-sm font-medium text-gray-700 mb-2">
                    Thông tin liên hệ
                  </label>
                  <input
                    type="text"
                    id="contact_info"
                    name="contact_info"
                    value={formData.contact_info}
                    onChange={handleInputChange}
                    placeholder="Ví dụ: 028 3829 7787 hoặc info@example.com"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-gray-500 focus:border-gray-500"
                  />
                </div>

                {/* Ghi chú và mẹo */}
                <div className="mb-6">
                  <label htmlFor="tips_notes" className="block text-sm font-medium text-gray-700 mb-2">
                    Ghi chú và mẹo cho du khách
                  </label>
                  <textarea
                    id="tips_notes"
                    name="tips_notes"
                    value={formData.tips_notes}
                    onChange={handleInputChange}
                    rows={3}
                    placeholder="Các mẹo hữu ích cho du khách, ghi chú đặc biệt..."
                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-gray-500 focus:border-gray-500"
                  />
                </div>

                {/* Địa điểm nổi bật (admin only) */}
                {isAdmin && (
                <div className="mb-6 flex items-center">
                  <input
                    type="checkbox"
                    id="is_featured"
                    name="is_featured"
                    checked={formData.is_featured}
                    onChange={handleInputChange}
                    className="h-4 w-4 text-gray-600 focus:ring-gray-500 border-gray-300 rounded"
                  />
                  <label htmlFor="is_featured" className="ml-2 block text-sm font-medium text-gray-700">
                    Đánh dấu là địa điểm nổi bật
                  </label>
                </div>
                )}
              </div>

              {/* Form submission buttons for map tab */}
              <div className="flex gap-4 pt-4 border-t">
                <button
                  type="button"
                  onClick={() => setActiveTab("info")}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  ← Quay lại
                </button>
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={isSubmitting || !formData.name || !formData.description || !formData.ward || formData.latitude === null || formData.longitude === null}
                  className="flex-1 px-4 py-2 bg-gray-800 text-white rounded-md hover:bg-gray-900 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {isSubmitting ? (isEditing ? "Đang cập nhật..." : "Đang thêm...") : `✓ ${isEditing ? "Cập nhật" : "Hoàn tất"}`}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
