# Newme - Local-First Personalized News Aggregator

Ứng dụng tin tức cá nhân hóa chạy 100% Client-side trên trình duyệt hoặc thiết bị di động của người dùng (**Local-First / PWA Native-Ready**).

## ✨ Tính Năng Nổi Bật

* **100% Client-Side & Quyền Riêng Tư Tuyệt Đối**: Toàn bộ dữ liệu bài viết, nguồn báo, lịch sử đọc và vector sở thích người dùng được lưu trữ trong `IndexedDB` (via [Dexie.js](https://dexie.org/)). Không gửi dữ liệu về bất kỳ máy chủ bên thứ ba nào.
* **Mobile-First & PWA**: Thanh điều hướng đáy (Bottom Navigation), Dark/OLED mode, tối ưu cảm ứng và sẵn sàng cài đặt qua Add to Home Screen hoặc đóng gói Capacitor.
* **RSS Ingestion Pipeline**: Tự động parse RSS các nguồn tin tức hàng đầu Việt Nam (VnExpress, Tuổi Trẻ, VietNamNet, Dân Trí, Thanh Niên...) qua proxy CORS dự phòng.
* **Reader Mode Tối Giản**: Đọc nội dung bài viết sạch sẽ, tùy chỉnh cỡ chữ, không quảng cáo, không pop-up phiền toái.
* **AI Embeddings & Vector Search (Web Worker)**: Tích hợp sẵn kiến trúc Web Worker chạy mô hình `@xenova/transformers` (`all-MiniLM-L6-v2`) ngầm để xếp hạng bài viết theo điểm tương đồng ngữ nghĩa (`cosine similarity`) mà không giật lag giao diện.
* **Auto-Cleanup & Data Retention**: Tự động dọn dẹp các bài viết cũ hơn 14 ngày (giữ lại bài đã Bookmark) để đảm bảo không đầy bộ nhớ thiết bị.

---

## 🚀 Hướng Dẫn Chạy Dự Án

### 1. Khởi động môi trường phát triển (Dev)
```bash
npm run dev
```
Mở trình duyệt tại [http://localhost:3000](http://localhost:3000)

### 2. Xuất bản tĩnh (Static Export)
```bash
npm run build
```
Toàn bộ mã nguồn tĩnh sẽ được xuất ra thư mục `out/`, sẵn sàng triển khai lên Cloudflare Pages, Vercel hoặc đóng gói Native.

---

## 📱 Đóng Gói Ứng Dụng Native (Capacitor)

1. Cài đặt Capacitor:
```bash
npm install @capacitor/core @capacitor/cli
npx cap init "Newme" "com.newme.app" --web-dir "out"
```

2. Thêm nền tảng Android & iOS:
```bash
npm install @capacitor/android @capacitor/ios
npx cap add android
npx cap add ios
```

3. Đồng bộ code tĩnh và mở IDE Native để build APK / IPA:
```bash
npm run build
npx cap sync
npx cap open android
# hoặc npx cap open ios
```
