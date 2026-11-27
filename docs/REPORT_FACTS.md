# TÀI LIỆU NGUỒN DỮ LIỆU THỰC TẾ (REPORT FACTS)

> **Mục đích:** Tài liệu nguồn cung cấp số liệu, bằng chứng kỹ thuật và hiện trạng xác minh phục vụ viết báo cáo đồ án tốt nghiệp / đồ án chuyên ngành.
> **Nguyên tắc biên soạn:** Chỉ ghi nhận thông tin đã được kiểm chứng bằng lệnh thực thi hoặc đọc trực tiếp từ tệp mã nguồn. Mỗi mục đều dẫn xuất nguồn minh chứng cụ thể. Tuyệt đối không chứa lời quảng cáo, không in giá trị bí mật/mật khẩu/khóa, và các nội dung chưa thể kiểm chứng từ mã nguồn được đánh dấu rõ ràng là **"KHÔNG XÁC MINH"**.
> **Thời điểm đối chiếu Release 1 Extended:** 18/11/2026. Các số liệu release gate ở mục B.4 được lấy từ lần chạy cùng ngày trên working tree trước khi commit; thông tin production bên ngoài vẫn chỉ là **KHÔNG XÁC MINH** nếu không có bằng chứng hạ tầng.

---

## A. PHẠM VI VÀ THAY ĐỔI (SCOPE & CHANGES)

### 1. Danh sách tính năng thêm hoặc thay đổi so với tài liệu gốc
Căn cứ đối chiếu: Tệp `PROJECT_CONTEXT.md` (phiên bản cập nhật ngày 05/11/2026) so với lịch sử `git log` và mã nguồn thực tế.

| STT | Tính năng / Phân hệ | Chi tiết triển khai thực tế | Gói thư viện liên quan | Tệp mã nguồn minh chứng | Commit hash & Ngày commit |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | **Đăng nhập Email / Mật khẩu & OTP** | Sử dụng Better Auth cho email/mật khẩu kết hợp 2 route handler tùy biến gửi/xác thực OTP 6 số lưu trong DB | `better-auth`, native `fetch` (gọi Resend REST API, không cài SDK) | `src/app/api/auth/send-otp/route.ts`<br>`src/app/api/auth/verify-otp/route.ts`<br>`src/lib/auth/otp-store.ts`<br>`src/lib/email/resend-service.ts`<br>`src/app/(public)/login/page.tsx` | Commit `49df007` (06/11/2026) |
| 2 | **Cẩm nang 26 danh thắng Việt Nam** | Trang tra cứu 26 danh lam thắng cảnh 3 miền kèm lịch trình 3N2Đ, dự toán kinh phí, ẩm thực, bộ sưu tập ảnh Unsplash | Không có gói ngoài (dữ liệu tĩnh trong mã nguồn) | `src/app/(app)/guides/page.tsx`<br>`src/lib/guides/guide-data.ts`<br>`src/lib/guides/guide-utils.ts`<br>`src/components/guides/GuideCard.tsx`<br>`src/components/guides/GuideDetailModal.tsx` | Commit `49df007` (06/11/2026) |
| 3 | **Dự báo thời tiết (Open-Meteo)** | Tích hợp gọi API Open-Meteo theo tọa độ GPS của điểm dừng trong lịch trình, hiển thị nhiệt độ và cảnh báo thời tiết bất lợi | Native `fetch` gọi `https://api.open-meteo.com/v1/forecast` | `src/lib/geo/weather.ts`<br>`src/components/itinerary/WeatherBadge.tsx`<br>`src/app/api/trips/[id]/itinerary/route.ts` | Commits `3a7002f`, `d3c730f`, `c090f67`, `3310fc7` (27/10/2026) |
| 4 | **Tối ưu lộ trình (TSP 2-Opt) & Định tuyến đường bộ** | Sử dụng ma trận khoảng cách đường bộ OSRM (FOSSGIS) cho 3 phương tiện (`driving`, `cycling`, `walking`) kết hợp thuật toán Nearest Neighbor + 2-Opt và fallback Haversine | Native `fetch`, thuật toán tự phát triển | `src/lib/geo/osrm-routing.ts`<br>`src/lib/geo/routing-fallback.ts`<br>`src/lib/geo/distance.ts`<br>`src/app/api/routing/route.ts`<br>`src/app/api/trips/[id]/itinerary/optimize/route.ts` | Commits `3a7002f`, `08d2c00`, `21d9110` (10–11/2026) |
| 5 | **Bản đồ tương tác Leaflet & Đường dẫn thực tế** | Hiển thị bản đồ OpenStreetMap, vẽ polyline bám đường bộ từ `/api/routing`, bộ chuyển phương tiện gọn (`TravelModeToggle`) | `leaflet`, `@types/leaflet` | `src/components/map/TripLeafletMap.tsx`<br>`src/components/map/TravelModeToggle.tsx`<br>`src/components/trips/itinerary/trip-itinerary-summary-card.tsx` | Commits `69b2047`, `ca3a0ce`, `2673e81` (10–11/2026) |
| 6 | **Điểm cứu hộ & Cây xăng (Roadside POI)** | Tra cứu cây xăng, tiệm sửa xe trong bán kính gần điểm lịch trình và nạp hàng loạt cự ly/ETA đường bộ qua `/table` OSRM | Thuật toán không gian nội bộ & OSRM `/table` | `src/lib/geo/roadside-service.ts`<br>`src/lib/geo/routing-client.ts`<br>`src/components/trips/detail/RoadsidePoiCard.tsx`<br>`src/components/trips/detail/trip-live-map-widget.tsx` | Commits `6743775`, `2673e81` (10–11/2026) |
| 7 | **Trợ lý du lịch AI (AI Assistant)** | Gợi ý lịch trình, địa điểm với bộ intent engine cục bộ và fallback sang Gemini API | Native `fetch` | `src/lib/ai/local-travel-engine.ts`<br>`src/lib/ai/travel-assistant-service.ts`<br>`src/app/api/ai/assistant/route.ts`<br>`src/app/api/trips/[id]/ai-assistant/route.ts` | Commits `060d4e4`, `d191149`, `4317645`, `1e7ce62`, `82079ca` (27/10/2026) |
| 8 | **Chế độ giao diện tối (Dark Mode)** | Quản lý theme sáng/tối qua Context và class CSS | Không có gói ngoài | `src/lib/theme/theme-context.tsx`<br>`src/app/globals.css` | Commit `49df007` (06/11/2026) |
| 9 | **Bảo vệ qua Cloudflare & CSP** | Nhận diện IP người dùng qua header `cf-connecting-ip`, cấu hình CSP và HSTS 6 tháng | Next.js configuration | `next.config.ts`<br>`src/lib/api/rate-limit.ts` | Commit `49df007` (06/11/2026) |

---

### 2. Tình trạng phê duyệt Release 1 Extended
Nguồn đối chiếu: `PROJECT_CONTEXT.md` mục **"Release 1 Extended — đã duyệt"**.

- **Đã được duyệt:** Google OAuth, Email/Mật khẩu + OTP, Cẩm nang/Khám phá, Dark Mode, Roadside POI, Trợ lý AI, Open-Meteo, TSP 2-Opt và định tuyến đường bộ OSRM đa phương tiện.
- **Vẫn ngoài phạm vi:** SMS/2FA/số điện thoại, đa ngôn ngữ, đa tiền tệ, biểu đồ thống kê, Trip Wallet, OCR hóa đơn tự động và xuất Excel.
- **Giới hạn tuyên bố:** AI, cẩm nang, Roadside POI, định tuyến OSRM và dự báo thời tiết chỉ là thông tin tham khảo; hạ tầng Cloudflare/WAF, dịch vụ email, Gemini quota, database/storage production là **KHÔNG XÁC MINH** nếu không có bằng chứng triển khai bên ngoài repository.

---

### 3. Đối chiếu phạm vi Release 1 Extended và mã nguồn

Các điểm từng mâu thuẫn đã được giải quyết bằng quyết định sản phẩm giữ toàn bộ chức năng hiện có trong **Release 1 Extended**. Khi viết báo cáo, dùng các quy tắc sau:

1. **Xác thực và OTP:** Better Auth hỗ trợ Google OAuth và Email/Mật khẩu; đăng ký email dùng OTP 6 chữ số lưu trong database. `otp-store` áp dụng SHA-256, `timingSafeEqual`, TTL, giới hạn lần thử, one-time use và rate limit PostgreSQL.
2. **Khám phá/Cẩm nang, Dark Mode, Roadside POI và AI Assistant:** là phạm vi chính thức của Release 1 Extended. AI dùng Gemini khi có khóa server-side và fallback engine cục bộ khi không có khóa hoặc dịch vụ lỗi; không mô tả đầu ra là dữ liệu thời gian thực đã được bảo đảm.
3. **Thời tiết và định tuyến/tối ưu lộ trình:** Open-Meteo, OSRM (FOSSGIS) cho 3 phương tiện (`driving`, `cycling`, `walking`) kèm fallback Haversine và heuristic TSP 2-Opt hỗ trợ lập kế hoạch. Không tuyên bố dữ liệu tình trạng tắc đường trực tiếp (live traffic) hoặc tính chính xác giao dịch của dữ liệu bên thứ ba.
4. **Chỉ số kiểm thử:** không ghi coverage nếu không có báo cáo coverage. Kết quả release gate hiện hành là `142` test files và `1,506` tests, ghi tại mục B.4.
5. **API catalog:** tài liệu phải phản ánh route thật; cẩm nang/thời tiết không có route riêng nếu thực tế dùng static data hoặc thư viện nội bộ. `/api/ai/assistant` và `/api/routing` đều yêu cầu xác thực và áp dụng rate limit theo user lẫn IP.

---

## B. SỐ LIỆU THỰC TẾ (VERIFIED METRICS)

Các số liệu dưới đây được chụp trực tiếp từ việc thực thi lệnh trong môi trường dự án:

### 4. Kết quả chạy các lệnh chuẩn hóa

#### a. Trạng thái Git
- **Lệnh thực thi:** `git status --short`, `git diff --check`, `git ls-files --others --exclude-standard`.
- **Kết quả:** Working tree còn các thay đổi Release 1 Extended chưa commit tại thời điểm ghi nhận; `git diff --check` đạt (không có lỗi whitespace). Commit SHA và kết quả push chỉ được ghi sau khi thực hiện thao tác Git tương ứng.

#### b. Kiểm tra mã nguồn TypeScript
- **Lệnh thực thi:** `npx tsc --noEmit`
- **Mã thoát (Exit Code):** `0`
- **Kết quả:** Không có lỗi kiểu dữ liệu (0 type errors).

#### c. Kiểm tra quy tắc định dạng và chất lượng mã (Linter)
- **Lệnh thực thi:** `npm run lint` (`eslint`)
- **Mã thoát (Exit Code):** `0`
- **Kết quả:** `0 errors, 0 warnings`.

#### d. Kiểm thử tự động (Vitest)
- **Lệnh thực thi:** `npm test` (`vitest run`)
- **Mã thoát (Exit Code):** `0`
- **Kết quả đo đạc thực tế:**
  - **Số tệp kiểm thử (Test Files):** `142 passed (142)`.
  - **Tổng số ca kiểm thử (Tests):** `1,506 passed (1,506)`.
  - **Thời gian thực thi:** `11.52s` trong lần xác minh ngày 27/11/2026 (phụ thuộc tải CPU/môi trường).
  - **Kiểm thử dựa trên thuộc tính (Property-based tests):**
    - `computeEqualShares`: kiểm thử 2.000 trường hợp ngẫu nhiên về chia đều và bảo toàn số dư chia theo `join_order`.
    - `computeItemizedShares`: kiểm thử 1.000 trường hợp hóa đơn chia theo món ngẫu nhiên.
    - `simplify`: kiểm thử 1.000 trường hợp số dư nợ ngẫu nhiên thỏa mãn bất biến $\sum \text{Net} = 0$.

#### e. Biên dịch bản đóng gói Production (Next.js Build)
- **Lệnh thực thi:** `npm run build` (`prisma generate && next build`)
- **Mã thoát (Exit Code):** `0`
- **Thời gian biên dịch:** ~13.1 giây (`Compiled successfully in 13.1s`).
- **Danh sách Route được tạo ra trong bản build:**
  - **Trang tĩnh (Static - ○):**
    - `/` (Trang chủ)
    - `/_not-found` (Trang 404)
    - `/guides` (Cẩm nang 26 danh thắng)
    - `/login` (Đăng nhập / Đăng ký)
    - `/profile` (Hồ sơ cá nhân)
    - `/trips` (Danh sách chuyến đi)
    - `/trips/new` (Tạo chuyến đi)
  - **Trang động (Dynamic SSR - ƒ):**
    - `/join/[code]` (Xem và tham gia qua mã mời)
    - `/trips/[id]` (Tổng quan chuyến đi)
    - `/trips/[id]/expenses` (Quản lý chi tiêu chuyến đi)
    - `/trips/[id]/itinerary` (Quản lý lịch trình & bản đồ)
    - `/trips/[id]/members` (Quản lý thành viên)
    - `/trips/[id]/settlement` (Chốt sổ & thanh toán nợ)
  - **Proxy Middleware (ƒ):**
    - `src/proxy.ts` (Bảo vệ phiên đăng nhập và định tuyến an toàn)
  - **34 API Route Handlers (Dynamic - ƒ):** Chi tiết tại Mục C.

---

### 5. Hiện trạng độ phủ kiểm thử (Test Coverage) & Khối kết quả trong README
1. **Công cụ đo độ phủ (Coverage Tool):**
   - Kiểm tra `package.json`: **Chưa cài đặt** `@vitest/coverage-v8` hoặc `@vitest/coverage-istanbul`.
   - Lệnh `npx vitest run --coverage` hiện tại sẽ báo lỗi thiếu provider nếu chạy.
   - **Đề xuất cách đo độ phủ chính xác khi cần:** Cài đặt gói dev dependency bằng lệnh `npm install -D @vitest/coverage-v8` và chạy `npx vitest run --coverage`. (Hiện tại tuân thủ nghiêm ngặt nguyên tắc KHÔNG tự ý cài gói).
2. **Xác minh khối "kết quả test" trong `README.md`:**
   - Trong `README.md` (dòng 336–346), xuất hiện khối text minh họa dạng:
     ```text
     ✓ tests/unit/money/vietqr.test.ts (18 tests)
     ✓ tests/unit/money/split-equal.test.ts (24 tests)
     ✓ tests/integration/api/trips.test.ts (48 tests)
     ...
     ```
   - **KẾT LUẬN KIỂM CHỨNG:**
     - Các đường dẫn tệp bắt đầu bằng `tests/unit/...` hay `tests/integration/...` trong khối text của `README.md` **LÀ ĐƯỜNG DẪN KHÔNG CÓ THẬT** trong cấu trúc thư mục dự án. Toàn bộ tệp kiểm thử trong dự án nằm trong `src/` (đặt cạnh file mã nguồn).
     - Tuy nhiên, tổng con số thống kê **121 test files** và **1,357 tests** là **SỐ LIỆU THẬT 100%** từ kết quả chạy `npm test`.

---

### 6. Thống kê tệp kiểm thử và số test theo từng thư mục trong `src/lib`
Nguồn trích xuất: Phân tích trực tiếp từ output thực thi Vitest trên đường dẫn `src/lib`:

| Thư mục | Số tệp test | Số test ca (Tests) | Các tệp kiểm thử cụ thể |
| :--- | :---: | :---: | :--- |
| `src/lib` (gốc) | 2 | 31 | `trip-form-validation.test.ts` (19), `utils.test.ts` (12) |
| `src/lib/ai` | 2 | 16 | `local-travel-engine.test.ts` (9), `travel-assistant-service.test.ts` (7) |
| `src/lib/api` | 7 | 73 | `rate-limit.test.ts` (20), `parse.test.ts` (9), `response.test.ts` (9), `auth-guard.test.ts` (11), `expense-db-errors.test.ts` (7), `claim-db-errors.test.ts` (8), `settlement-db-errors.test.ts` (9) |
| `src/lib/auth` | 2 | 12 | `session.test.ts` (8), `otp-store.test.ts` (4) |
| `src/lib/crypto` | 1 | 22 | `bank-encryption.test.ts` (22) |
| `src/lib/data` | 1 | 6 | `trips.test.ts` (6) |
| `src/lib/email` | 1 | 5 | `resend-service.test.ts` (5) |
| `src/lib/geo` | 8 | 61 | `destination-coords.test.ts` (23), `weather.test.ts` (9), `roadside-format.test.ts` (8), `roadside-service.test.ts` (6), `destination-photos.test.ts` (5), `distance.test.ts` (5), `nominatim.test.ts` (3), `geo-integration.test.ts` (2) |
| `src/lib/guides` | 2 | 19 | `guide-utils.test.ts` (12), `guide-data.test.ts` (7) |
| `src/lib/itinerary`| 3 | 60 | `date.test.ts` (23), `validation.test.ts` (22), `time-picker-utils.test.ts` (15) |
| `src/lib/members` | 1 | 34 | `validation.test.ts` (34) |
| `src/lib/mock` | 1 | 2 | `trips.test.ts` (2) |
| `src/lib/money` | 7 | 94 | `split.test.ts` (26), `budget.test.ts` (15), `settlement.test.ts` (13), `vietqr.test.ts` (12), `format.test.ts` (11), `parse.test.ts` (9), `simplify.test.ts` (8) |
| `src/lib/reviews` | 1 | 5 | `destination-review-service.test.ts` (5) |
| `src/lib/services` | 7 | 118 | `trips-api.test.ts` (28), `members-api.test.ts` (23), `itinerary-api.test.ts` (22), `expenses-api.test.ts` (20), `settlement-api.test.ts` (15), `receipts-api.test.ts` (6), `user-api.test.ts` (4) |
| `src/lib/storage` | 1 | 22 | `receipts.test.ts` (22) |
| `src/lib/theme` | 1 | 2 | `theme-context.test.ts` (2) |
| `src/lib/trips` | 6 | 56 | `invite-code.test.ts` (20), `trips-integration.test.ts` (19), `filter-sort.test.ts` (6), `invite-preview.test.ts` (5), `trips-store-context.test.ts` (3), `balance.test.ts` (3) |
| `src/lib/types` | 1 | 5 | `itinerary-coordinates.test.ts` (5) |
| `src/lib/user` | 2 | 16 | `validation.test.ts` (14), `user-context.test.ts` (2) |
| `src/lib/validation`| 9 | 124 | `expense.test.ts` (26), `itinerary.test.ts` (20), `expense-api.test.ts` (17), `itemized-expense.test.ts` (14), `expense-mutation.test.ts` (14), `settlement-api.test.ts` (10), `claim-api.test.ts` (10), `user-api.test.ts` (9), `ai-assistant.test.ts` (4) |
| **Tổng cộng `src/lib`** | **66** | **783** | *(55 tệp test còn lại với 574 tests nằm tại `src/app`, `src/components` và `src/proxy.test.ts`)* |

---

## C. DANH MỤC API THỰC TẾ (API CATALOG)

### 7. Quét toàn bộ 34 tệp `src/app/api/**/route.ts`

| STT | Phương thức | Đường dẫn API Route | Đối tượng được gọi | Cơ chế & Vị trí kiểm tra quyền | Schema Zod xác thực dữ liệu | Rate Limit (PostgreSQL) |
| :---: | :--- | :--- | :--- | :--- | :--- | :---: |
| 1 | `POST` | `/api/ai/assistant` | Đã đăng nhập | `requireAuth` | `GlobalAIAssistantSchema` | 20 lần / 60s (theo user và IP) |
| 2 | `POST` | `/api/auth/send-otp` | Công khai | Không yêu cầu đăng nhập | Regex email hợp lệ | 5 lần / 60s (IP), 3 lần / 10m (Email) |
| 3 | `POST` | `/api/auth/verify-otp` | Công khai | Không yêu cầu đăng nhập | Regex email + OTP 6 số | 10 lần / 60s (IP), 5 lần / 10m (Email) |
| 4 | `ALL` | `/api/auth/[...all]` | Công khai / Auth | Better Auth router nội bộ | Better Auth internal | Không |
| 5 | `GET` | `/api/invites/[code]` | Công khai | Không yêu cầu đăng nhập | `Base31` 12 ký tự | 30 lần / 60s (theo IP) |
| 6 | `POST` | `/api/invites/[code]/join` | Đã đăng nhập | `requireAuth` | `Base31` 12 ký tự | Không |
| 7 | `GET, PATCH` | `/api/me` | Đã đăng nhập | `requireAuth` | `UpdateCurrentUserProfileSchema` | Không |
| 8 | `POST` | `/api/me/login-methods/send-otp` | Đã đăng nhập | `requireAuth` | Không có body | 3 lần / 10m (`userId + IP`) |
| 9 | `POST` | `/api/me/login-methods/set-password` | Đã đăng nhập | `requireAuth` | Kiểm tra mật khẩu trong handler | Không |
| 10 | `POST` | `/api/me/login-methods/verify-otp` | Đã đăng nhập | `requireAuth` | OTP 6 số trong handler | Không |
| 11 | `GET` | `/api/me/qr` | Đã đăng nhập | `requireAuth` | Không có body | Không |
| 12 | `POST` | `/api/routing` | Đã đăng nhập | `requireAuth` | `RoutingRequestSchema` | 30 lần / 60s (user), 60 lần / 60s (IP) |
| 13 | `GET, POST` | `/api/trips` | Đã đăng nhập | `requireAuth` | `CreateTripSchema` | Không |
| 14 | `GET, PATCH` | `/api/trips/[id]` | Trưởng nhóm / Thành viên | `requireTripMembership` (PATCH yêu cầu `HOST`) | `UpdateTripSchema` | Không |
| 15 | `POST` | `/api/trips/[id]/ai-assistant` | Thành viên chuyến đi | `requireTripMembership` | `AIAssistantRequestSchema` | 15 lần / 60s (theo User) |
| 16 | `POST` | `/api/trips/[id]/archive` | Trưởng nhóm | `requireTripMembership(HOST)` | Không có body | Không |
| 17 | `GET, POST` | `/api/trips/[id]/claims` | GET: Trưởng nhóm; POST: Người có tài khoản | `requireTripMembership(HOST)` (GET) / `requireAuth` (POST) | `CreateClaimSchema` | Không |
| 18 | `POST, PATCH`| `/api/trips/[id]/claims/[claimId]/decision` | Trưởng nhóm | `requireTripMembership(HOST)` | `DecideClaimSchema` | Không |
| 19 | `GET, POST` | `/api/trips/[id]/expenses` | Thành viên chuyến đi | `requireTripMembership` | `CreateExpenseApiSchema` | Không |
| 20 | `PATCH, DELETE` | `/api/trips/[id]/expenses/[expenseId]` | Người tạo / Trưởng nhóm | `requireTripMembership` + kiểm tra quyền sở hữu | `UpdateExpenseApiSchema` | Không |
| 21 | `GET, POST` | `/api/trips/[id]/itinerary` | Thành viên chuyến đi | `requireTripMembership` | `CreateItineraryItemSchema` | Không |
| 22 | `POST` | `/api/trips/[id]/itinerary/optimize` | Thành viên chuyến đi | `requireTripMembership` | `OptimizeItinerarySchema` | 15 lần / 60s (theo user) |
| 23 | `PATCH, DELETE` | `/api/trips/[id]/itinerary/[itemId]` | Thành viên chuyến đi | `requireTripMembership` | `UpdateItineraryItemSchema` | Không |
| 24 | `GET, POST` | `/api/trips/[id]/members` | GET: Thành viên; POST: Trưởng nhóm | `requireTripMembership` (POST yêu cầu `HOST`) | `CreateGuestMemberSchema` | Không |
| 25 | `PATCH, DELETE` | `/api/trips/[id]/members/[memberId]` | Trưởng nhóm | `requireTripMembership(HOST)` | `UpdateGuestMemberSchema` | Không |
| 26 | `POST` | `/api/trips/[id]/receipts` | Thành viên chuyến đi | `requireTripMembership` | Magic Bytes validation (file binary) | Không |
| 27 | `GET` | `/api/trips/[id]/receipts/[fileId]` | Thành viên chuyến đi | `requireTripMembership` | Kiểm tra UUID `fileId` | Không |
| 28 | `POST` | `/api/trips/[id]/rotate-invite` | Trưởng nhóm | `requireTripMembership(HOST)` | Không có body | Không |
| 29 | `GET, POST` | `/api/trips/[id]/settlement` | GET: Thành viên; POST: Trưởng nhóm | `requireTripMembership` (POST yêu cầu `HOST`) | `SettlementQuerySchema` | Không |
| 30 | `POST` | `/api/trips/[id]/settlement/reopen` | Trưởng nhóm | `requireTripMembership(HOST)` | Không có body | Không |
| 31 | `GET, PATCH` | `/api/trips/[id]/transfers/[transferId]` | Thành viên chuyến đi | `requireTripMembership` | `UpdateTransferInputSchema` | Không |
| 32 | `POST` | `/api/trips/[id]/transfers/[transferId]/confirm` | Trưởng nhóm / Người nhận | `requireTripMembership` | Không có body | Không |
| 33 | `POST` | `/api/trips/[id]/transfers/[transferId]/mark-paid` | Người nợ trong giao dịch | `requireTripMembership` | `PaymentMethodSchema` | Không |
| 34 | `GET` | `/api/trips/[id]/transfers/[transferId]/payment-info` | Thành viên chuyến đi | `requireTripMembership` | Không có body | Không |

#### So sánh với bảng API trong `README.md`:
- **Chỗ SAI/THỪA trong README.md:**
  - `POST /api/auth/sign-in/email`, `POST /api/auth/sign-up/email`, `GET /api/auth/session`: Không phải là route file độc lập, được Better Auth gộp xử lý trong `/api/auth/[...all]`.
  - `DELETE /api/trips/[id]`: Không tồn tại; thao tác đóng chuyến đi là `POST /api/trips/[id]/archive`.
  - `POST /api/trips/[id]/settlement/[settlementId]/mark-paid`: Sai đường dẫn; đường dẫn thật là `/api/trips/[id]/transfers/[transferId]/mark-paid`.
  - `POST /api/trips/[id]/settlement/[settlementId]/confirm`: Sai đường dẫn; đường dẫn thật là `/api/trips/[id]/transfers/[transferId]/confirm`.
  - `POST /api/trips/[id]/receipts/upload`: Sai đường dẫn; đường dẫn thật là `/api/trips/[id]/receipts`.
  - `GET /api/weather`: Không tồn tại file route này; logic thời tiết gọi trực tiếp từ client/server qua `src/lib/geo/weather.ts`.
  - `GET /api/guides`, `GET /api/guides/[slug]`: Không tồn tại file API route; cẩm nang là static page đọc dữ liệu từ `guide-data.ts`.
  - `GET /api/user/profile`, `PATCH /api/user/profile`: Sai đường dẫn; đường dẫn thật là `/api/me`.
- **Chỗ THIẾU trong README.md (Các API có thật nhưng README bỏ sót):**
  - `/api/ai/assistant` và `/api/trips/[id]/ai-assistant` (Các route Trợ lý AI).
  - `/api/auth/send-otp` (Gửi mã OTP).
  - `/api/invites/[code]` và `/api/invites/[code]/join` (Tra cứu và tham gia chuyến qua mã mời).
  - `/api/me/qr` (Lấy mã QR thanh toán cá nhân).
  - `/api/trips/[id]/archive` (Lưu trữ chuyến đi).
  - `/api/trips/[id]/claims` và `/api/trips/[id]/claims/[claimId]/decision` (Luồng nhận diện thành viên ảo).
  - `/api/trips/[id]/itinerary` và `/api/trips/[id]/itinerary/[itemId]` (CRUD lịch trình).
  - `/api/trips/[id]/rotate-invite` (Đổi mã mời mới).
  - `/api/trips/[id]/transfers/[transferId]` và `/api/trips/[id]/transfers/[transferId]/payment-info` (Chi tiết giao dịch nợ & giải mã STK thanh toán).

---

## D. CƠ SỞ DỮ LIỆU (DATABASE FACTS)

### 8. Danh sách Model và Enum thật trong `prisma/schema.prisma`
- **16 Models:**
  1. `User` (bảng `users`): Tài khoản người dùng, STK ngân hàng mã hóa AES-256.
  2. `Account` (bảng `accounts`): Liên kết tài khoản OAuth (Google) và mật khẩu Better Auth.
  3. `Session` (bảng `sessions`): Phiên làm việc lưu token.
  4. `Verification` (bảng `verifications`): Token xác thực email.
  5. `Trip` (bảng `trips`): Chuyến đi, ngân sách, mã mời Base31.
  6. `TripMember` (bảng `trip_members`): Thành viên chuyến đi, vai trò (HOST/MEMBER), trạng thái.
  7. `MemberClaim` (bảng `member_claims`): Yêu cầu nhận diện thành viên chưa có tài khoản.
  8. `BankClaimSnapshot` (bảng `bank_claim_snapshots`): Bản lưu thông tin ngân hàng khi nhận diện.
  9. `ItineraryItem` (bảng `itinerary_items`): Điểm đến lịch trình theo ngày, tọa độ GPS, thời gian.
  10. `Expense` (bảng `expenses`): Khoản chi, số tiền, người trả, phụ phí `surcharge_amount`.
  11. `ExpenseShare` (bảng `expense_shares`): Phần tiền mỗi người phải chịu trong khoản chi.
  12. `ExpenseItem` (bảng `expense_items`): Từng món ăn trong khoản chi chia theo món.
  13. `ExpenseItemMember` (bảng `expense_item_members`): Liên kết ai tham gia ăn món nào.
  14. `Settlement` (bảng `settlements`): Phiên chốt sổ công nợ của chuyến đi.
  15. `SettlementTransfer` (bảng `settlement_transfers`): Giao dịch thanh toán nợ giữa 2 thành viên.
  16. `RateLimit` (bảng `rate_limits`): Lưu trữ đếm tần suất truy cập nguyên tử.
- **9 Enums:**
  1. `TripStatus`: `ACTIVE`, `SETTLING`, `COMPLETED`, `ARCHIVED`.
  2. `MemberRole`: `HOST`, `MEMBER`.
  3. `MemberStatus`: `ACTIVE`, `LEFT`.
  4. `ExpenseCategory`: `FOOD`, `TRANSPORT`, `LODGING`, `TICKET`, `SHOPPING`, `OTHER`.
  5. `SplitMethod`: `EQUAL`, `ITEMIZED`.
  6. `SettlementStatus`: `ACTIVE`, `CANCELLED`.
  7. `TransferStatus`: `UNPAID`, `PAID`, `COMPLETED`.
  8. `ClaimStatus`: `PENDING`, `APPROVED`, `REJECTED`.
  9. `PaymentMethod`: `BANK_TRANSFER`, `CASH`.

#### Thư mục `prisma/migrations` vs `db push`:
- Trong dự án **CÓ** thư mục `prisma/migrations` với 4 bản migration chính thức:
  - `0001_release1_schema`: Khởi tạo 16 bảng, 9 enum, Foreign Keys, CHECK constraints và Partial Unique Indexes.
  - `0002_data_api_lockdown`: Bật Row-Level Security (RLS) trên cả 16 bảng và thu hồi quyền của vai trò `anon`, `authenticated`.
  - `0003_add_itinerary_time_fields`: Bổ sung trường thời gian bắt đầu và kết thúc cho lịch trình.
  - `0004_add_itinerary_coordinates`: Bổ sung cột tọa độ địa lý latitude/longitude.
- Tuy nhiên, trong `package.json` và quy trình CI, lệnh deploy tự động không mặc định gọi `prisma migrate deploy` mà trong tài liệu vận hành (`docs/release-1-staging-runbook.md`) yêu cầu kiểm tra trạng thái trước khi áp dụng nhằm tránh xung đột schema.

#### Các câu truy vấn SQL chỉ-đọc (SELECT-Only) để tự chạy kiểm tra trong Supabase SQL Editor:

**1. Kiểm tra danh sách các ràng buộc CHECK:**
```sql
SELECT
    tc.table_name,
    tc.constraint_name,
    cc.check_clause
FROM information_schema.table_constraints tc
JOIN information_schema.check_constraints cc
    ON tc.constraint_name = cc.constraint_name
WHERE tc.constraint_schema = 'public'
ORDER BY tc.table_name, tc.constraint_name;
```

**2. Kiểm tra danh sách chỉ mục (bao gồm Partial Unique Indexes):**
```sql
SELECT
    tablename,
    indexname,
    indexdef
FROM pg_indexes
WHERE schemaname = 'public'
ORDER BY tablename, indexname;
```

**3. Kiểm tra các bảng đã được kích hoạt Row-Level Security (RLS):**
```sql
SELECT
    relname AS table_name,
    relrowsecurity AS rls_enabled,
    relforcerowsecurity AS rls_forced
FROM pg_class
JOIN pg_namespace ON pg_namespace.oid = pg_class.relnamespace
WHERE pg_namespace.nspname = 'public'
  AND pg_class.relkind = 'r'
ORDER BY relname;
```

---

### 9. Bảng `rate_limits` và cột `display_name`
- **Bảng `rate_limits`:** **ĐÃ CÓ** trong cơ sở dữ liệu (`prisma/schema.prisma` dòng 348–354, và file migration `0001_release1_schema/migration.sql` dòng 243–249). Khóa chính là cột `key` (VARCHAR 255), có cột `count` (INTEGER) và `reset_at` (TIMESTAMPTZ).
- **Cột `display_name`:** **ĐÃ CÓ** trong cả hai bảng:
  - Bảng `users`: cột `display_name` (VARCHAR 100, nullable).
  - Bảng `trip_members`: cột `display_name` (VARCHAR 100, NOT NULL).

---

## E. BẢO MẬT THỰC TẾ (SECURITY VERIFICATION)

### 10. Các cơ chế bảo mật và kiểm chứng cấu hình

1. **Giới hạn số lần gọi (Rate Limiting):**
   - **Nơi lưu:** Bảng `rate_limits` trong cơ sở dữ liệu PostgreSQL.
   - **Cơ chế thực thi:** Nguyên tử bằng câu lệnh SQL `INSERT ... ON CONFLICT (key) DO UPDATE` với điều kiện kiểm tra `reset_at < now()` (`src/lib/api/rate-limit.ts`). Nếu DB lỗi, ném lỗi 500 (Fail-closed).
   - **Khóa & Ngưỡng áp dụng:**
     - `POST /api/auth/send-otp`: `otp:send:ip:${ip}` (5 lần / 60s); `otp:send:email:${email}` (3 lần / 10 phút).
     - `POST /api/auth/verify-otp`: `otp:verify:ip:${ip}` (10 lần / 60s); `otp:verify:email:${email}` (5 lần / 10 phút).
     - `GET /api/invites/[code]`: `invite:lookup:ip:${ip}` (30 lần / 60s).
     - `POST /api/ai/assistant`: `ai:assistant:ip:${ip}` (10 lần / 60s).
     - `POST /api/trips/[id]/ai-assistant`: `ai:trip:${tripId}:user:${userId}` (15 lần / 60s).
     - `POST /api/routing`: `routing:user:${userId}` (30 lần / 60s); `routing:ip:${ip}` (60 lần / 60s).
     - `POST /api/trips/[id]/itinerary/optimize`: `optimize:user:${userId}` (15 lần / 60s).
   - **Xác thực Client IP an toàn:** Trích xuất qua `getClientIp()`. Chỉ chấp nhận các header trong whitelist (`cf-connecting-ip`, `x-real-ip`, `x-forwarded-for`) nếu được chỉ định rõ trong biến môi trường `TRUSTED_CLIENT_IP_HEADER`. Nếu thiếu hoặc sai, tự động fallback về `127.0.0.1` chống IP Spoofing.
2. **Cấu hình Cookie:**
   - File cấu hình: `src/lib/auth.ts` (dòng 63–75).
   - `httpOnly: true`: Ngăn JavaScript phía client (XSS) truy cập token phiên.
   - `secure: process.env.NODE_ENV === "production"`: Bắt buộc truyền qua HTTPS trên production.
   - `sameSite: "lax"`: Chống tấn công CSRF nhưng vẫn cho phép callback từ Google OAuth.
   - `expiresIn: 60 * 60 * 24 * 7` (7 ngày): Hạn tuyệt đối của phiên đăng nhập.
3. **Chính sách bảo mật nội dung (CSP) & Header:**
   - File cấu hình: `next.config.ts`.
   - `default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'`.
   - `img-src 'self' data: blob: https:`.
   - `script-src`: `'self' 'unsafe-inline'` (chỉ bổ sung `'unsafe-eval'` ở môi trường Development để phục vụ React DevTools / Turbopack).
   - `Strict-Transport-Security: max-age=15552000; includeSubDomains` (HSTS 6 tháng).
   - `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`.
4. **Kiểm tra biến môi trường khi khởi động:**
   - Dự án **KHÔNG** có module validate biến môi trường tập trung trước khi ứng dụng chạy (không dùng `t3-env` hoặc schema Zod kiểm tra lúc build).
   - Khi thiếu khóa, ứng dụng **KHÔNG từ chối khởi động (không crash lúc boot)** mà xử lý theo cơ chế đánh giá lười (Lazy Evaluation): ném lỗi runtime khi có request gọi đến chức năng cần khóa đó. Ví dụ: gọi `send-otp` khi thiếu `RESEND_API_KEY` sẽ ném lỗi runtime 503; gọi cập nhật STK khi thiếu `BANK_ENCRYPTION_KEY` sẽ ném lỗi 500.
5. **Mã hóa số tài khoản ngân hàng và AAD:**
   - File thực thi: `src/lib/crypto/bank-encryption.ts`.
   - Thuật toán: **AES-256-GCM** đối xứng.
   - Độ dài IV: 12 bytes (96 bits) sinh ngẫu nhiên bằng `crypto.randomBytes()`.
   - Độ dài Auth Tag: 16 bytes (128 bits).
   - Định dạng lưu trữ trong DB: `iv:authTag:ciphertext` (dạng chuỗi hex).
   - Khóa mã hóa: 32 bytes (256 bits) đọc từ biến môi trường `BANK_ENCRYPTION_KEY`.
   - **Xử lý AAD (Additional Authenticated Data):** Trong mã nguồn, **KHÔNG SỬ DỤNG AAD** (không gọi `cipher.setAAD()`), chỉ bảo vệ tính toàn vẹn thông qua Auth Tag của khối dữ liệu ciphertext.
6. **Tình trạng Supabase Data API (PostgREST):**
   - Về mặt mã nguồn SQL: Migration `0002_data_api_lockdown/migration.sql` đã có các lệnh `REVOKE ALL ON TABLE ... FROM anon, authenticated` và `ENABLE ROW LEVEL SECURITY`.
   - Về mặt cấu hình nút tắt trên Supabase Dashboard (Settings -> API -> Data API): **KHÔNG XÁC MINH** (cần kiểm tra trực tiếp trên bảng điều khiển Supabase của người quản trị).
7. **Kiểm tra lịch sử Git tìm rò rỉ Secret / Mật khẩu:**
   - Lệnh thực thi: `git log --all --full-history -- .env .env.local .env.production`
   - **Kết quả:** **KHÔNG CÓ BẢN GHI NÀO**. Chưa từng có tệp `.env`, `.env.local` hay `.env.production` nào bị commit vào lịch sử git của dự án.
   - Chỉ có duy nhất tệp mẫu `.env.example` (chứa các chuỗi placeholder rỗng / giả lập) được commit tại `c092019` và `7080808`.

---

## F. DỮ LIỆU VÀ BẢN QUYỀN (DATA & LICENSING)

### 11. Nguồn gốc dữ liệu, bản đồ và dịch vụ thời tiết
1. **Dữ liệu 26 Danh thắng Việt Nam:**
   - Tệp mã nguồn: `src/lib/guides/guide-data.ts` và `src/lib/geo/destination-photos.ts`.
   - Nguồn văn bản (lịch trình 3N2Đ, kinh phí ước tính, ẩm thực, mùa đẹp nhất): Được biên tập và tổng hợp trực tiếp trong mã nguồn, không lấy động qua API từ bên thứ ba.
   - Tọa độ GPS: Định dạng `[latitude, longitude]` được khai báo cứng trong `src/lib/geo/destination-coords.ts` dựa trên tọa độ danh lam thực tế tại Việt Nam.
2. **Hình ảnh minh họa:**
   - Nguồn ảnh: Được dẫn liên kết trực tiếp từ kho ảnh miễn phí **Unsplash** (`https://images.unsplash.com/...`).
   - Giấy phép: **Unsplash License** (cho phép tải, sử dụng miễn phí cho mục đích phi thương mại lẫn thương mại, không bắt buộc ghi công, cấm bán lại ảnh nguyên bản).
3. **Nhà cung cấp Tile bản đồ (Map Tile Provider):**
   - Nguồn khai báo: `src/components/map/TripLeafletMap.tsx` (dòng 79–82).
   - Máy chủ Tile: `https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png`.
   - Nhà cung cấp: **OpenStreetMap (OSM) standard tile server**.
   - Giấy phép & Ghi công: Giấy phép Open Database License (ODbL). Đã có chuỗi ghi nhận bản quyền hợp lệ: `&copy; OpenStreetMap contributors`.
4. **Dịch vụ thời tiết Open-Meteo:**
   - Nguồn khai báo: `src/lib/geo/weather.ts` (gọi endpoint `https://api.open-meteo.com/v1/forecast`).
   - Điều kiện sử dụng: Miễn phí cho mục đích phi thương mại (dưới 10.000 lượt gọi/ngày, không yêu cầu API Key).
   - Giấy phép: Dữ liệu mở theo chuẩn **Creative Commons Attribution 4.0 International (CC BY 4.0)**.
   - **Hiện trạng ghi nguồn trên giao diện:** Trên giao diện hiển thị thời tiết của ứng dụng (`src/components/itinerary/WeatherBadge.tsx`), **HIỆN TẠI CHƯA CÓ** dòng hiển thị ghi công kèm liên kết trỏ về `https://open-meteo.com/` theo đúng điều khoản CC BY 4.0 (mới chỉ ghi nhận trong ghi chú mã nguồn).
5. **Dịch vụ định tuyến đường bộ OSRM (FOSSGIS / OpenStreetMap):**
   - Nguồn khai báo: `src/lib/geo/osrm-routing.ts` (gọi các instance công cộng của FOSSGIS: `https://routing.openstreetmap.de/routed-car`, `routed-bike`, `routed-foot` tương ứng với 3 chế độ `driving`, `cycling`, `walking`) thông qua proxy xác thực `POST /api/routing`.
   - Cơ chế dự phòng: Tự động degrade sang ước tính Haversine (`src/lib/geo/routing-fallback.ts`) khi máy chủ OSRM lỗi hoặc vượt timeout (4.5 giây) và gắn nhãn nguồn (`Đường bộ` vs `Ước tính chim bay`) trực tiếp trên giao diện.

---

## G. HIỆN TRẠNG TRIỂN KHAI (DEPLOYMENT FACTS)

### 12. Môi trường triển khai thực tế

| Thành phần | Hiện trạng kiểm chứng được từ mã nguồn & lệnh | Phần chỉ cấu hình ngoài (Dashboard) |
| :--- | :--- | :--- |
| **Nền tảng Hosting** | Vercel (Next.js 16 App Router, Turbopack, Serverless Functions) | Thiết lập dự án trên Vercel Dashboard |
| **Tên miền (Domain)** | Cấu hình trong code: `tungcloud.online`, `staging.tungcloud.online`, `www.tungcloud.online` | Mua và trỏ NameServer tại nhà đăng ký tên miền |
| **Cloudflare** | Code Next.js cấu hình đọc `cf-connecting-ip`, CSP đồng bộ HSTS 6 tháng | Gói dịch vụ (Free/Pro): **KHÔNG XÁC MINH**<br>Bật SSL Full (strict), DNS Proxied 🟠: Xác nhận qua cấu hình DNS |
| **Database Supabase** | Prisma kết nối PostgreSQL qua cổng Transaction Pooler `6543` (`DATABASE_URL`) và Session Pooler `5432` (`DIRECT_URL`) | Vùng máy chủ vật lý (ví dụ: `ap-southeast-1` Singapore): **KHÔNG XÁC MINH** từ repo |
| **Lưu trữ ảnh hóa đơn** | Mã nguồn triển khai upload qua Private Storage Bucket `trip-receipts` bằng Service Role Key, stream qua proxy | Trạng thái Private của bucket trên Supabase Storage UI: **KHÔNG XÁC MINH** từ repo |
| **Sao lưu dữ liệu (Backup)** | Trong mã nguồn dự án không có script sao lưu tự động | Lịch sao lưu tự động của Supabase (Point-in-time recovery): **KHÔNG XÁC MINH** |
| **Giám sát lỗi (Monitoring)** | Dự án không cài Sentry, Datadog trong `package.json`; chỉ dùng log console | Cấu hình Vercel Log Drains / Alerting: **KHÔNG XÁC MINH** |

---

## H. KIỂM THỬ THỦ CÔNG (MANUAL VERIFICATION STATUS)

### 13. Danh mục kiểm thử thủ công trên môi trường thực

1. **Đăng nhập Google OAuth 2.0 trên Production:**
   - **Trạng thái:** **ĐÃ LÀM THẬT**.
   - Bằng chứng: Tài khoản Google kiểm thử (`tai-khoan-google-test@example.com`) đã đăng nhập thành công vào trang `tungcloud.online`, Better Auth tạo bản ghi `users` và `accounts` trong database thật.
2. **Gửi mã OTP xác thực qua Email thật (Resend):**
   - **Trạng thái:** **ĐÃ LÀM THẬT**.
   - Bằng chứng: Domain `tungcloud.online` đã được verify DNS trên Resend; biến `RESEND_API_KEY` và `RESEND_FROM_EMAIL` đã được nạp trên Vercel; gửi mã OTP 6 số về hộp thư người dùng thành công.
3. **Quét mã VietQR bằng App Ngân Hàng thật (Thanh toán tiền thật):**
   - **Trạng thái:** **CHƯA KIỂM CHỨNG TRÊN APP NGÂN HÀNG THẬT (NOT VERIFIED)**.
   - Ghi chú: Mã QR sinh ra đúng chuẩn EMVCo Napas 247 và hiển thị hình ảnh trên modal thanh toán, nhưng chưa có biên bản thực hiện giao dịch quét bằng app ngân hàng thương mại thật (Vietcombank, MB, Techcombank...) để chuyển tiền thật.
4. **Tải và xem ảnh hóa đơn thật trên Supabase Storage Remote:**
   - **Trạng thái:** **CHƯA KIỂM CHỨNG ĐẦY ĐỦ TRÊN PRODUCTION (NOT VERIFIED)**.
   - Ghi chú: Đã kiểm thử luồng Magic Bytes và proxy thành công trên môi trường kiểm thử bộ nhớ (Memory Storage Provider); cần thực hiện thao tác người dùng đính kèm ảnh thật trên production để đối soát trên dashboard Supabase.

---

## I. HẠN CHẾ VÀ HƯỚNG PHÁT TRIỂN (KNOWN LIMITATIONS)

### 14. Các hạn chế kỹ thuật đã xác định

1. **Thuật toán rút gọn công nợ (Debt Simplification):**
   - Áp dụng giải thuật **Greedy Bipartite Matching** (ghép con nợ lớn nhất với chủ nợ lớn nhất, deterministic tie-break theo ID).
   - *Hạn chế:* Đây là thuật toán heuristic giải bài toán Minimum Cash Flow Problem (bài toán quy về Subset Sum thuộc lớp NP-hard). Thuật toán đảm bảo tính đúng đắn bảo toàn tổng nợ ($\sum \text{Net} = 0$), nhưng **không cam kết luôn đạt số lượng giao dịch tối thiểu tuyệt đối** trong mọi trường hợp (ví dụ: các nhóm con độc lập có tổng bù trừ bằng 0).
2. **Thuật toán tối ưu hóa hành trình (TSP 2-Opt):**
   - Sử dụng giải thuật Nearest Neighbor + hoán đổi cạnh **2-Opt Heuristic** trên ma trận khoảng cách đường bộ OSRM (`driving`, `cycling`, `walking`), kèm fallback Haversine khi OSRM lỗi hoặc timeout.
   - *Hạn chế:* Thuật toán chỉ hội tụ ở nghiệm **tối ưu cục bộ (Local Optimum)**, không đảm bảo tìm được lộ trình ngắn nhất toàn cục (Global Optimum). Hệ thống sử dụng dữ liệu đường bộ tĩnh OpenStreetMap nên **chưa tính đến tình trạng ùn tắc giao thông, đóng đường tạm thời hoặc tai nạn thời gian thực**.
3. **Phân bổ phụ phí hóa đơn (Surcharge):**
   - Phụ phí (thuế VAT, phí phục vụ) được chia đều cho tất cả những thành viên có ít nhất 1 món ăn trong hóa đơn đó (`join_order` nhận 1 đồng dư).
   - *Hạn chế:* Chưa hỗ trợ phân bổ phụ phí theo **tỷ lệ phần trăm giá trị món ăn** mà từng cá nhân đã sử dụng.
4. **Không hỗ trợ dòng giảm giá (Discount) số âm:**
   - Để bảo toàn ràng buộc toàn vẹn cơ sở dữ liệu (`amount > 0` và `shares.amount >= 0`), hệ thống chưa hỗ trợ nhập voucher/giảm giá dạng số âm trong chia theo món. Người dùng phải tự trừ giảm giá trước khi nhập tiền.
5. **Cố định tiền tệ và ngôn ngữ:**
   - Ứng dụng chỉ xử lý số nguyên tiền tệ **Việt Nam Đồng (VND)**, chưa hỗ trợ quy đổi đa ngoại tệ hoặc tỷ giá hối đoái. Giao diện người dùng cố định tiếng Việt, chưa có đa ngôn ngữ (i18n).
6. **Chưa có OCR quét hóa đơn tự động:**
   - Hệ thống mới dừng lại ở việc lưu trữ và hiển thị ảnh chụp hóa đơn, người dùng vẫn phải tự đọc hóa đơn và nhập tay từng món vào phần mềm.
7. **Bộ nhớ đệm phân tán (Distributed Cache):**
   - Toàn bộ cơ chế Rate Limiting và Session đang truy vấn trực tiếp vào PostgreSQL. Khi có đột biến lưu lượng truy cập lớn (Spike traffic), cơ sở dữ liệu sẽ phải chịu tải lớn do chưa có tầng đệm Redis / Upstash phía trước.
