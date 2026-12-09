import Link from "next/link";
import Image from "next/image";

export const CONTACT_EMAIL = "contact@travelexplore.vn";

export default function Footer() {
  return (
    <footer id="contact" className="bg-gray-900 text-white">
      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="col-span-1 md:col-span-2">
            <Link href="/" className="inline-flex items-center">
              <Image
                src="/logo.png"
                alt="Travel Explore"
                width={226}
                height={64}
                className="h-16 w-auto mr-3 mb-2 rounded-2xl"
              />
            </Link>
            <p className="text-gray-400 mb-4 max-w-md text-sm">
              Khám phá những điểm đến mới mẻ và những trải nghiệm độc đáo <br /> tại Việt Nam cùng chúng tôi.
            </p>
          </div>
          <div>
            <h3 className="text-lg font-semibold mb-4">Liên kết</h3>
            <ul className="space-y-2">
              <li><Link href="/" className="text-gray-400 hover:text-white transition-colors">Trang chủ</Link></li>
              <li><Link href="/locations" className="text-gray-400 hover:text-white transition-colors">Địa điểm</Link></li>
              <li><Link href="/locations/map" className="text-gray-400 hover:text-white transition-colors">Bản đồ</Link></li>
              <li><Link href="/partner" className="text-gray-400 hover:text-white transition-colors">Trở thành đối tác</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="text-lg font-semibold mb-4">Liên hệ</h3>
            <ul className="space-y-2 text-gray-400">
              <li>
                Email:{" "}
                <a href={`mailto:${CONTACT_EMAIL}`} className="hover:text-white transition-colors">
                  {CONTACT_EMAIL}
                </a>
              </li>
              <li>Địa chỉ: TP. Hồ Chí Minh, Việt Nam</li>
            </ul>
          </div>
        </div>
        <div className="border-t border-gray-800 mt-8 pt-8 text-center text-gray-400">
          <p>&copy; {new Date().getFullYear()} Travel Explore. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
