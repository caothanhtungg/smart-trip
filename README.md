<div align="center">
  <a href="https://tungcloud.online" target="_blank">
    <img src="public/images/brand/smart-trip-app-icon.svg" alt="Smart Trip" width="64" height="64" />
  </a>

  <h1>Smart Trip</h1>

  <p>
    Nền tảng lập kế hoạch du lịch nhóm, tối ưu lộ trình di chuyển và chia sẻ chi phí minh bạch kèm thanh toán VietQR.
  </p>

  <p>
    <a href="https://tungcloud.online" target="_blank"><strong>Live Demo</strong></a>
    ·
    <a href="#tính-năng-chính">Tính năng</a>
    ·
    <a href="#công-nghệ-sử-dụng">Công nghệ</a>
    ·
    <a href="#cài-đặt-cục-bộ">Cài đặt</a>
    ·
    <a href="#kiểm-thử">Kiểm thử</a>
  </p>
</div>

---

## Tính năng chính

- **Lịch trình & Lộ trình hợp nhất:** Lập kế hoạch theo từng ngày trên bố cục hai cột cùng bản đồ Leaflet, định tuyến đường bộ thực tế qua OSRM (Lái xe, Xe đạp, Đi bộ kèm cơ chế fallback Haversine) và tối ưu thứ tự tham quan bằng thuật toán TSP 2-Opt.
- **Tổng quan chuyến đi theo ngày:** Tự động lọc chặng di chuyển chưa hoàn thành trong ngày hiện tại, hiển thị cự ly/ETA đường bộ, dự báo thời tiết Open-Meteo và các điểm dịch vụ lân cận (cây xăng, sửa xe, nhà nghỉ, quán ăn).
- **Cẩm nang 26 điểm đến Việt Nam:** Tra cứu gợi ý 3 miền kèm lịch trình mẫu 3N2Đ, dự toán chi phí và khởi tạo nhanh chuyến đi từ mẫu có sẵn.
- **Chi tiêu nhóm & Rút gọn công nợ:** Hỗ trợ chia đều, chia theo món, lưu trữ ảnh hóa đơn riêng tư qua Supabase Storage và rút gọn ma trận nợ để giảm tối đa số lần chuyển khoản.
- **Thanh toán VietQR Offline:** Sinh mã VietQR chuẩn EMVCo Napas 247 ngay trên ứng dụng và hỗ trợ đối soát trạng thái thanh toán giữa thành viên với trưởng nhóm.
- **Xác thực & Bảo mật:** Đăng nhập Google OAuth 2.0, Email/Mật khẩu kèm OTP qua Resend, liên kết mật khẩu dự phòng và mã hóa số tài khoản ngân hàng bằng AES-256-GCM.

---

## Công nghệ sử dụng

- **Framework:** Next.js 16 (App Router), React 19, TypeScript
- **Giao diện & Bản đồ:** Tailwind CSS v4, Motion, Lucide React, Leaflet & OpenStreetMap (Tiles + OSRM Routing)
- **Cơ sở dữ liệu & Lưu trữ:** PostgreSQL (Supabase), Prisma 7, Supabase Private Storage
- **Xác thực & Bảo mật:** Better Auth, Node.js Crypto (AES-256-GCM, `scrypt`), CSP & Rate Limiting
- **Tích hợp & Kiểm thử:** Resend REST API, Open-Meteo, OSRM (FOSSGIS), Gemini API (tùy chọn), Vitest, GitHub Actions

---

## Cài đặt cục bộ

Yêu cầu **Node.js >= 20** (khuyến nghị 22 LTS) và một project **Supabase PostgreSQL**.

1. **Clone mã nguồn và cài đặt dependencies:**

```bash
git clone https://github.com/caothanhtungg/smart-trip.git
cd smart-trip
npm install
```

2. **Cấu hình biến môi trường:**

```bash
cp .env.example .env.local
```

Điền đầy đủ các biến kết nối Database (`DATABASE_URL`, `DIRECT_URL`), xác thực (`BETTER_AUTH_SECRET`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`), khóa mã hóa (`BANK_ENCRYPTION_KEY`), lưu trữ (`NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`) và email OTP (`RESEND_API_KEY`) theo hướng dẫn trong [`.env.example`](.env.example).

3. **Khởi tạo Prisma Client và đồng bộ schema:**

```bash
npx prisma generate
npx prisma db push
```

4. **Khởi chạy môi trường phát triển:**

```bash
npm run dev
```

Truy cập `http://localhost:3000`.

---

## Kiểm thử

```bash
npx tsc --noEmit
npm run lint -- --max-warnings 0
npm test
npm run build
```

Tài liệu quy chuẩn kỹ thuật và số liệu xác minh được lưu tại [`docs/ENGINEERING_STANDARDS.md`](docs/ENGINEERING_STANDARDS.md) và [`docs/REPORT_FACTS.md`](docs/REPORT_FACTS.md).

---

## Giấy phép

Phân phối theo giấy phép **MIT License** phục vụ mục đích học tập và nghiên cứu.
