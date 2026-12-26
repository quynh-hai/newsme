'use client';

import React, { useState } from 'react';
import { ArrowLeft, Shield, CheckCircle2, Lock, Eye, Database, FileText, AlertCircle, Mail } from 'lucide-react';
import Link from 'next/link';

export default function PrivacyPolicyPage() {
  const [lang, setLang] = useState<'vi' | 'en'>('vi');

  return (
    <div className="flex-1 flex flex-col px-4 pt-3 pb-12 max-w-2xl mx-auto w-full">
      {/* Header */}
      <header className="flex items-center justify-between pb-3 border-b border-border/50">
        <Link
          href="/settings"
          className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Quay lại Cài đặt</span>
        </Link>

        <div className="flex bg-muted/60 p-0.5 rounded-lg text-xs font-medium">
          <button
            onClick={() => setLang('vi')}
            className={`px-2.5 py-1 rounded-md transition-all ${lang === 'vi' ? 'bg-primary text-white font-bold' : 'text-muted-foreground'}`}
          >
            🇻🇳 Tiếng Việt
          </button>
          <button
            onClick={() => setLang('en')}
            className={`px-2.5 py-1 rounded-md transition-all ${lang === 'en' ? 'bg-primary text-white font-bold' : 'text-muted-foreground'}`}
          >
            🇺🇸 English
          </button>
        </div>
      </header>

      {lang === 'vi' ? (
        <div className="article-prose max-w-none text-foreground/90 text-xs sm:text-sm mt-4 space-y-4">
          <div className="flex items-center gap-2 text-primary font-bold text-lg">
            <Shield className="w-6 h-6 text-emerald-500" />
            <span>Chính Sách Quyền Riêng Tư & Quy Chuẩn Báo Chí (Privacy & News Policy)</span>
          </div>

          <p className="text-muted-foreground">
            <em>Cập nhật lần cuối: Tháng 11/2026. Đáp ứng 100% chính sách Google Play Data Safety, Google News Policy & GDPR.</em>
          </p>

          <section className="p-3.5 bg-emerald-500/10 border border-emerald-500/20 rounded-xl space-y-1.5">
            <h3 className="text-sm font-bold text-emerald-600 dark:text-emerald-400 m-0">Cam kết cốt lõi: 100% Local-First & Bảo vệ quyền riêng tư</h3>
            <p className="text-xs text-foreground/80 m-0 leading-relaxed">
              Ứng dụng <strong>Newme</strong> không tạo tài khoản, không yêu cầu email/số điện thoại, không thu thập lịch sử vị trí và <strong>không lưu trữ lịch sử đọc tin tức của bạn trên bất kỳ máy chủ bên thứ ba nào</strong>. Mọi phân tích sở thích bằng AI diễn ra hoàn toàn cục bộ trên thiết bị của bạn.
            </p>
          </section>

          <h3 className="text-sm font-bold text-foreground">1. Minh bạch Nguồn tin & Tác quyền (Google Play News Policy)</h3>
          <p className="text-xs leading-relaxed">
            Newme hoạt động theo mô hình tổng hợp tin tức công khai (RSS Syndication Aggregator):
          </p>
          <ul className="list-disc pl-5 space-y-1 text-xs">
            <li><strong>Nguồn phát hành chính thức:</strong> Ứng dụng chỉ sử dụng các luồng RSS phân phối công khai được các tòa soạn báo và cơ quan truyền thông chính thức cung cấp (như VnExpress, Tuổi Trẻ, CafeF, VnEconomy, BBC, CNBC, Le Monde, v.v.).</li>
            <li><strong>Trích dẫn đầy đủ:</strong> Mỗi bài viết luôn hiển thị rõ ràng tên cơ quan báo chí xuất bản, thời gian phát hành, và nút truy cập trực tiếp về trang báo gốc (Canonical URL).</li>
            <li><strong>Chế độ Reader & Tóm tắt:</strong> Tính năng tóm tắt trích xuất ~500 từ được thực hiện tự động bằng thuật toán client-side trên thiết bị để hỗ trợ bạn đọc nắm bắt thông tin nhanh, luôn kèm theo liên kết dẫn về bài viết toàn văn của tòa soạn gốc.</li>
          </ul>

          <h3 className="text-sm font-bold text-foreground">2. Chính sách Đính chính & Xử lý Khiếu nại (Corrections & Takedown Policy)</h3>
          <p className="text-xs leading-relaxed">
            Nhằm đảm bảo tính chuẩn xác và bảo vệ tác quyền theo đúng tiêu chuẩn Google Play News Policy:
          </p>
          <ul className="list-disc pl-5 space-y-1 text-xs">
            <li>Độc giả hoặc đại diện cơ quan báo chí có thể ấn nút <strong>"Góp ý / Báo lỗi" (biểu tượng cờ báo cáo)</strong> ngay trên màn hình đọc của từng bài viết để gửi yêu cầu đính chính hoặc gỡ bỏ.</li>
            <li>Bạn đọc có thể gửi email trực tiếp tới Ban biên tập & Phát triển Newme qua hòm thư: <code className="bg-muted px-1.5 py-0.5 rounded text-primary font-semibold">contact@newme.app</code>. Chúng tôi cam kết phản hồi và xử lý trong vòng 24–48 giờ làm việc.</li>
            <li>Người dùng có thể chủ động ẩn và xóa ngay lập tức bất kỳ bài viết nào khỏi thiết bị của mình.</li>
          </ul>

          <h3 className="text-sm font-bold text-foreground">3. Dữ liệu thu thập và lưu trữ (Data Safety)</h3>
          <ul className="list-disc pl-5 space-y-1 text-xs">
            <li><strong>Bộ nhớ cục bộ (IndexedDB / SQLite):</strong> Lưu bài viết đã tải về để đọc ngoại tuyến, danh sách đã lưu (Bookmarks) và cấu hình chủ đề bạn chọn. Dữ liệu này chỉ nằm trên máy của bạn và không bao giờ được tải lên bất kỳ máy chủ nào.</li>
            <li><strong>Quyền ứng dụng (Permissions):</strong> Ứng dụng chỉ sử dụng quyền <code>INTERNET</code> và <code>ACCESS_NETWORK_STATE</code> để cập nhật các nguồn RSS. Ứng dụng không yêu cầu quyền vị trí, danh bạ, máy ảnh hay micro.</li>
            <li><strong>Mã hóa đường truyền:</strong> Toàn bộ dữ liệu kết nối mạng đều được bảo vệ bằng giao thức mã hóa HTTPS an toàn (TLS 1.3).</li>
          </ul>

          <h3 className="text-sm font-bold text-foreground">4. Quảng cáo và Đối tác (Google AdMob)</h3>
          <p className="text-xs leading-relaxed">
            Ứng dụng có thể hiển thị banner quảng cáo thông qua nền tảng <strong>Google AdMob</strong> để duy trì vận hành ứng dụng miễn phí:
          </p>
          <ul className="list-disc pl-5 space-y-1 text-xs">
            <li>Quảng cáo luôn được gắn nhãn rõ ràng <em>"Tài trợ / Sponsor"</em> theo đúng quy chuẩn Google AdMob.</li>
            <li>Không hiển thị quảng cáo đột ngột che lấp nội dung hoặc làm phiền trải nghiệm đọc của người dùng.</li>
            <li>Người dùng có thể quản lý hoặc đặt lại mã nhận dạng quảng cáo (Advertising ID) trong mục Cài đặt của thiết bị Android bất kỳ lúc nào.</li>
          </ul>

          <h3 className="text-sm font-bold text-foreground">5. Thông tin đơn vị phát triển</h3>
          <div className="p-3 bg-muted/30 rounded-xl space-y-1 border border-border/40 text-xs">
            <p className="m-0"><strong>Tên ứng dụng:</strong> Newme - Personalized AI News & Digest</p>
            <p className="m-0"><strong>Nhà phát triển:</strong> Newme Developer Team</p>
            <p className="m-0"><strong>Email hỗ trợ & Bản quyền:</strong> contact@newme.app</p>
            <p className="m-0"><strong>Website:</strong> https://newme.app</p>
          </div>
        </div>
      ) : (
        <div className="article-prose max-w-none text-foreground/90 text-xs sm:text-sm mt-4 space-y-4">
          <div className="flex items-center gap-2 text-primary font-bold text-lg">
            <Shield className="w-6 h-6 text-emerald-500" />
            <span>Privacy Policy & Google News Standards</span>
          </div>

          <p className="text-muted-foreground">
            <em>Last updated: November 2026. Fully compliant with Google Play Data Safety, Google News Policy & GDPR.</em>
          </p>

          <section className="p-3.5 bg-emerald-500/10 border border-emerald-500/20 rounded-xl space-y-1.5">
            <h3 className="text-sm font-bold text-emerald-600 dark:text-emerald-400 m-0">Core Commitment: 100% Local-First & Zero Telemetry</h3>
            <p className="text-xs text-foreground/80 m-0 leading-relaxed">
              <strong>Newme</strong> requires no user registration, collects no personal identifiers, and <strong>stores zero reading history or behavioral profiles on external servers</strong>. All on-device AI personalization and clustering execute strictly on your device.
            </p>
          </section>

          <h3 className="text-sm font-bold text-foreground">1. Publisher Transparency & Attribution (Google Play News Policy)</h3>
          <p className="text-xs leading-relaxed">
            Newme is an independent news reader operating strictly with public syndication standards:
          </p>
          <ul className="list-disc pl-5 space-y-1 text-xs">
            <li><strong>Official Syndication:</strong> We ingest only publicly accessible RSS feeds published officially by verified media organizations (e.g. VnExpress, Tuoi Tre, BBC, CNBC, Le Monde, El País).</li>
            <li><strong>Clear Attribution:</strong> Each article explicitly features the original news publisher&apos;s name, publication timestamp, and a canonical link to the full original website article.</li>
            <li><strong>Executive Summary Mode:</strong> The client-side ~500-word summary is generated on-device to aid busy professionals in fast reading, always directing users to the publisher for the complete story.</li>
          </ul>

          <h3 className="text-sm font-bold text-foreground">2. Corrections & Takedown Policy</h3>
          <p className="text-xs leading-relaxed">
            In compliance with Google Play News Policy standards for journalistic transparency:
          </p>
          <ul className="list-disc pl-5 space-y-1 text-xs">
            <li>Users and copyright owners can flag inaccurate reporting or submit copyright inquiries directly via the <strong>Report Article (flag icon)</strong> located on every article reader screen.</li>
            <li>You can contact our editorial desk directly at: <code className="bg-muted px-1.5 py-0.5 rounded text-primary font-semibold">contact@newme.app</code>. We review and process requests within 24–48 hours.</li>
            <li>Users can instantly hide and remove any article from their device locally.</li>
          </ul>

          <h3 className="text-sm font-bold text-foreground">3. Data Safety & Storage</h3>
          <ul className="list-disc pl-5 space-y-1 text-xs">
            <li><strong>Local-First Storage (IndexedDB / SQLite):</strong> Articles, bookmarks, and custom topics are saved solely on your device and are never transmitted to external servers.</li>
            <li><strong>Permissions:</strong> The app only requests <code>INTERNET</code> and <code>ACCESS_NETWORK_STATE</code> to fetch RSS feeds. No access to location, contacts, or camera is required.</li>
            <li><strong>Encrypted Connections:</strong> All network traffic uses secure HTTPS (TLS 1.3) with cleartext blocked in production.</li>
          </ul>

          <h3 className="text-sm font-bold text-foreground">4. Advertising Standards (Google AdMob)</h3>
          <p className="text-xs leading-relaxed">
            To sustain free app operation, non-intrusive ads provided by <strong>Google AdMob</strong> may be displayed:
          </p>
          <ul className="list-disc pl-5 space-y-1 text-xs">
            <li>All advertisements are clearly labeled as <em>&quot;Sponsor / Tài trợ&quot;</em> in compliance with AdMob policies.</li>
            <li>No intrusive or disruptive interstitials are shown upon app launch or exit.</li>
          </ul>

          <h3 className="text-sm font-bold text-foreground">5. Developer Contact</h3>
          <div className="p-3 bg-muted/30 rounded-xl space-y-1 border border-border/40 text-xs">
            <p className="m-0"><strong>Application:</strong> Newme - Personalized AI News &amp; Digest</p>
            <p className="m-0"><strong>Developer:</strong> Newme Developer Team</p>
            <p className="m-0"><strong>Email:</strong> contact@newme.app</p>
            <p className="m-0"><strong>Website:</strong> https://newme.app</p>
          </div>
        </div>
      )}
    </div>
  );
}
