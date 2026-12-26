# PROJECT_PROFILE — Newme

```yaml
PROJECT_NAME: "Newme - AI News & Digest"
APP_ID: "com.newme.newsapp"
PROJECT_TYPE: app
TARGET_MARKETS: [VN, US, GLOBAL]
AUDIENCE: general-13+ # Nhắm tới người dùng trưởng thành 25+ đọc báo, tài chính, công nghệ
MONETIZATION: ads # AdMob banner tuân thủ chính sách, không ép click
HAS_UGC: no # Người dùng chỉ đọc và tự tạo topic cục bộ (IndexedDB), không đăng bài công khai
HAS_MULTIPLAYER_OR_ONLINE_INTERACTION: no
VERTICAL: none # News Aggregator (Tổng hợp tin tức công khai qua RSS)
ARCHITECTURE: "Local-First / 100% Client-side (Dexie IndexedDB)"
```

## Phân bổ Module theo CCS Standard v5.1

| Module | Trạng thái | Ghi chú áp dụng |
|---|---|---|
| **CORE** | **BẮT BUỘC** | Áp dụng toàn bộ (Secrets, Security, OSS Licenses, Performance, UX tối thiểu) |
| **GLOBAL** | **ÁP DỤNG** | Chuẩn bị phát hành Google Play Store / App Store |
| **VN-GAME** | **KHÔNG ÁP DỤNG** | Dự án là News App, không phải game |
| **VN-VERTICAL** | **ÁP DỤNG MỤC 4.1 (Dữ liệu)** | Tuân thủ quyền riêng tư dữ liệu cá nhân tại VN (mặc định 100% lưu local thiết bị) |
