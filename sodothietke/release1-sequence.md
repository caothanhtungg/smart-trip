# Release 1 Extended — Sơ đồ tuần tự (Sequence Diagrams)

Cách xem: dán từng khối `mermaid` vào https://mermaid.live (xem, sửa, xuất PNG/SVG cho báo cáo). GitHub cũng tự hiển thị các sơ đồ này khi mở file `.md`.

Quy ước: **UI** = Next.js App Router Client, **API** = Next.js Route Handlers (`/api/...`), **DB** = PostgreSQL (Supabase + Prisma 7). Toàn bộ route, trạng thái HTTP và quy tắc R1–R20 khớp với mã nguồn hiện hành.

---

## SD1. Thêm khoản chi và chia tiền (UC11, UC12, UC31)

```mermaid
sequenceDiagram
    autonumber
    actor U as Thành viên / Host
    participant UI as Giao diện
    participant API as POST /api/trips/[id]/expenses
    participant SP as SplitService
    participant DB as PostgreSQL

    U->>UI: Nhập tiêu đề, số tiền, danh mục, người trả, cách chia
    UI->>UI: Kiểm tra đầu vào (số tiền nguyên dương, có người chia)
    UI->>API: Gửi JSON khoản chi
    API->>API: Xác thực phiên đăng nhập (requireTripMembership)

    alt Chưa đăng nhập hoặc không hợp lệ
        API-->>UI: 401 / 403 / 404
    else Trip không ở trạng thái ACTIVE
        API-->>UI: 400 Chỉ thêm khoản chi khi đang lên kế hoạch
    else Vi phạm quy tắc R18 (Member chọn người khác làm người trả)
        Note over API: Member chỉ được chọn chính mình.<br/>Host được ghi hộ cho bất kỳ thành viên ACTIVE nào (R12).
        API-->>UI: 403 Forbidden
    else Hợp lệ
        API->>DB: BEGIN + SELECT trips WHERE id = ... FOR SHARE
        DB-->>API: status, danh sách thành viên ACTIVE (theo join_order)

        alt Dữ liệu người tham gia / người trả / địa điểm không thuộc chuyến
            API->>DB: ROLLBACK
            API-->>UI: 400 Bad Request
        else Hợp lệ
            API->>SP: computeEqualShares / computeItemizedShares
            Note over SP: EQUAL: chia đều, phần dư chia 1đ theo join_order (R4).<br/>ITEMIZED: chia từng món + phân bổ surcharge_amount.
            SP-->>API: computedShares[]
            API->>API: Kiểm chứng bất biến SUM(shares) = amount

            alt Tổng phần chia không khớp
                API->>DB: ROLLBACK
                API-->>UI: 400 Lỗi bất biến số học
            else Khớp chính xác
                API->>DB: INSERT expenses (created_by = callerMember.id)
                opt split_method = ITEMIZED
                    API->>DB: INSERT expense_items & expense_item_members
                end
                API->>DB: INSERT expense_shares
                API->>DB: COMMIT
                API-->>UI: 201 Khoản chi + chi tiết phần chia
                UI-->>U: Cập nhật danh sách chi tiêu & số dư tức thì
            end
        end
    end
```

---

## SD2. Chốt sổ công nợ và rút gọn nợ (UC15, UC16)

```mermaid
sequenceDiagram
    autonumber
    actor H as Trưởng nhóm (Host)
    participant UI as Giao diện
    participant API as POST /api/trips/[id]/settlement
    participant SS as Settlement & Simplify
    participant DB as PostgreSQL

    H->>UI: Bấm "Chốt sổ công nợ"
    UI-->>H: Hộp xác nhận khóa chỉnh sửa chi tiêu
    H->>UI: Xác nhận
    UI->>API: POST /api/trips/[id]/settlement
    API->>API: requireTripMembership(tripId, requiredRole = HOST)

    alt Không phải Host
        API-->>UI: 403 Forbidden
    else Là Host
        API->>DB: BEGIN + SELECT trips WHERE id = ... FOR UPDATE
        DB-->>API: trip.status

        alt trip.status <> ACTIVE hoặc đã có Settlement ACTIVE
            API->>DB: ROLLBACK
            API-->>UI: 409 Conflict
        else Hợp lệ (ACTIVE)
            API->>DB: Đọc toàn bộ trip_members (cả ACTIVE & LEFT) và expenses + shares
            DB-->>API: members[], expenses[]
            API->>SS: calculateMemberBalances() + kiểm tra safe integer
            API->>SS: simplify(netMap) [Bipartite Greedy Matching]
            Note over SS: net = paid - owed, bất biến SUM(net) = 0.<br/>Ghép con nợ lớn nhất với chủ nợ lớn nhất -> tối đa N - 1 giao dịch.
            SS-->>API: simplifiedTransfers[]
            API->>DB: INSERT settlements (status = ACTIVE)

            alt simplifiedTransfers rỗng (không ai nợ ai)
                API->>DB: UPDATE trips SET status = COMPLETED
            else Có khoản cần chuyển
                API->>DB: INSERT settlement_transfers (status = UNPAID)
                API->>DB: UPDATE trips SET status = SETTLING
            end

            API->>DB: COMMIT
            API-->>UI: 201 Bảng quyết toán & danh sách chuyển khoản
            UI-->>H: Hiển thị bảng công nợ tối giản
        end
    end
```

---

## SD3. Sinh mã VietQR Offline, thanh toán và xác nhận (UC18, UC19, UC20)

```mermaid
sequenceDiagram
    autonumber
    actor D as Người nợ / Host
    actor R as Người nhận / Host
    participant UI as Giao diện
    participant API as Transfer & VietQR API
    participant Crypto as AES-256-GCM + VietQR EMVCo
    participant DB as PostgreSQL

    D->>UI: Mở bảng công nợ, bấm "Thanh toán"
    UI->>API: GET /api/trips/[id]/transfers/[transferId]/payment-info
    API->>DB: Kiểm tra membership, đọc transfer + STK người nhận (users.bank_* hoặc trip_members.bank_*)

    alt Không phải người nợ hoặc Host (R9)
        API-->>UI: 403 Forbidden
    else Giao dịch không ở trạng thái UNPAID hoặc sổ không ACTIVE
        API-->>UI: 409 Conflict
    else Người nhận chưa có STK (R17)
        API-->>UI: 400 RECIPIENT_BANK_INFO_MISSING
        UI-->>D: Gợi ý thanh toán tiền mặt hoặc nhắc người nhận cập nhật STK
    else Có STK hợp lệ
        API->>Crypto: decryptBankAccount(ciphertext)
        API->>Crypto: buildVietQrPayload(Napas 247 + CRC-16) & generateQrDataUrl()
        Note over Crypto: Sinh QR hoàn toàn offline trên server.<br/>Chỉ trả bankAccountMasked (che số) + qrDataUrl, không trả plaintext STK.
        Crypto-->>API: SafeTransferPaymentInfoDto
        API-->>UI: 200 QR Data URL + số tiền + nội dung CK
        UI-->>D: Hiển thị mã VietQR quét trên app ngân hàng
    end

    D->>D: Chuyển khoản ngoài hệ thống hoặc trả tiền mặt
    D->>UI: Bấm "Tôi đã thanh toán" (chọn BANK_TRANSFER / CASH)
    UI->>API: POST /api/trips/[id]/transfers/[transferId]/mark-paid
    API->>DB: Chuyển status UNPAID -> PAID (hoặc 409 nếu đã đổi trạng thái)
    API-->>UI: 200 Đang chờ xác nhận

    R->>UI: Bấm "Xác nhận đã nhận"
    UI->>API: POST /api/trips/[id]/transfers/[transferId]/confirm
    API->>DB: Chuyển status PAID -> COMPLETED
    opt Tất cả transfer trong settlement đã COMPLETED
        API->>DB: UPDATE trips SET status = COMPLETED
    end
    API-->>UI: 200 Hoàn tất giao dịch
```

---

## SD4. Mở lại sổ công nợ (UC22)

```mermaid
sequenceDiagram
    autonumber
    actor H as Trưởng nhóm (Host)
    participant UI as Giao diện
    participant API as POST /api/trips/[id]/settlement/reopen
    participant DB as PostgreSQL

    H->>UI: Bấm "Mở lại sổ chi tiêu"
    UI->>API: POST /api/trips/[id]/settlement/reopen
    API->>API: requireTripMembership(tripId, requiredRole = HOST)

    alt Không phải Host
        API-->>UI: 403 Forbidden
    else Là Host
        API->>DB: BEGIN + SELECT trips WHERE id = ... FOR UPDATE
        API->>DB: Đọc activeSettlement + transfers

        alt Trip không ở SETTLING/COMPLETED hoặc đã có transfer PAID/COMPLETED (R7)
            API->>DB: ROLLBACK
            API-->>UI: 409 Conflict Không thể mở lại sổ
        else Toàn bộ transfer vẫn UNPAID
            API->>DB: UPDATE settlements SET status = CANCELLED, cancelled_at = now()
            API->>DB: UPDATE trips SET status = ACTIVE
            API->>DB: COMMIT
            API-->>UI: 200 Sổ đã mở lại, cho phép chỉnh sửa chi tiêu
        end
    end
```

---

## SD5. Tham gia qua link/QR và nhận diện thành viên ảo (UC04, UC05, UC30, UC33, UC34)

```mermaid
sequenceDiagram
    autonumber
    actor N as Người mới
    actor H as Host
    participant UI as Giao diện
    participant API as Invite & Claims API
    participant DB as PostgreSQL

    Note over UI: Host mở modal chia sẻ mã mời / mã QR sinh offline (UC34)
    N->>UI: Truy cập link /join/[code] hoặc nhập mã mời
    UI->>API: GET /api/invites/[code]
    API->>DB: Check PostgreSQL Rate Limit (10 req/phút/IP)

    alt Vượt giới hạn tần suất
        API-->>UI: 429 TOO_MANY_REQUESTS
    else Mã không tồn tại
        API-->>UI: 404 Not Found
    else Chuyến đã ARCHIVED (R15)
        API-->>UI: 410 Gone
    else Hợp lệ
        Note over API: Chỉ trả tên chuyến, điểm đến, thời gian, thành viên ACTIVE (R19).<br/>Không trả lịch trình, chi tiêu, ngân sách hay STK.
        API-->>UI: 200 Dữ liệu thẻ xem trước
        UI-->>N: Hiển thị thông tin chuyến đi & nút tham gia

        opt Chưa đăng nhập
            UI-->>N: Điều hướng /login (Google OAuth hoặc Email/Mật khẩu) rồi quay lại
        end

        alt Tham gia như thành viên mới (UC05)
            UI->>API: POST /api/invites/[code]/join
            API->>DB: BEGIN + FOR UPDATE trên trips
            Note over API,DB: Nếu từng rời nhóm (LEFT) -> kích hoạt lại.<br/>Ngược lại -> INSERT trip_members (join_order = max + 1).
            API-->>UI: 200 / 201 Vào trang chuyến đi
        else Nhận diện là thành viên ảo do Host thêm (UC33 -> UC30)
            UI->>API: POST /api/trips/[id]/claims (chọn placeholderMemberId)
            API->>DB: INSERT member_claims (status = PENDING) + bank_claim_snapshots
            API-->>UI: 201 Chờ Host duyệt (chưa xem được dữ liệu chuyến - R1)

            H->>UI: Xem yêu cầu liên kết & bấm Duyệt/Từ chối (UC30)
            UI->>API: PATCH/POST /api/trips/[id]/claims/[claimId]/decision
            API->>DB: BEGIN + FOR UPDATE trên claim & placeholder

            alt Host duyệt
                API->>DB: Gán trip_members.user_id, xóa bank_* placeholder, giữ nguyên join_order & lịch sử
                API->>DB: UPDATE claim = APPROVED; các claim PENDING khác cùng placeholder -> REJECTED
                API->>DB: COMMIT
                API-->>UI: 200 Liên kết thành công
            else Host từ chối
                API->>DB: UPDATE claim = REJECTED + COMMIT
                API-->>UI: 200 Đã từ chối
            end
        end
    end
```

---

## SD6. Đăng ký Email + OTP & Liên kết mật khẩu cho tài khoản Google (UC01, UC35)

```mermaid
sequenceDiagram
    autonumber
    actor U as Người dùng
    participant UI as Trang Login / Hồ sơ
    participant API as Auth & Login Methods API
    participant Email as Resend REST API
    participant DB as PostgreSQL (verifications / accounts)

    rect rgb(240, 248, 255)
        Note over U,DB: Luồng A: Đăng ký tài khoản Email/Mật khẩu kèm OTP 6 số
        U->>UI: Nhập email, tên và bấm "Gửi mã OTP"
        UI->>API: POST /api/auth/send-otp
        API->>DB: Check Rate Limit IP (5/phút) & Email (3/10 phút)
        API->>Email: Gửi HTML email chứa OTP 6 số ngẫu nhiên
        API->>DB: Lưu SHA-256(otp) vào verifications (TTL 5 phút)
        API-->>UI: 200 Đã gửi mã OTP

        U->>UI: Nhập mã OTP & bấm xác thực
        UI->>API: POST /api/auth/verify-otp
        API->>DB: Đối chiếu timingSafeEqual(hash), tối đa 5 lần sai -> cấp grant verified
        API-->>UI: 200 Xác thực thành công
        UI->>API: POST /api/auth/[...all] (/sign-up/email)
        API->>DB: consumeVerifiedEmail() -> Better Auth băm scrypt & tạo user + account
        API-->>UI: 200 Tạo tài khoản thành công
    end

    rect rgb(244, 252, 244)
        Note over U,DB: Luồng B: Tài khoản Google thiết lập mật khẩu dự phòng (UC35)
        U->>UI: Mở Hồ sơ -> Phương thức đăng nhập -> Bấm "Thiết lập mật khẩu"
        UI->>API: POST /api/me/login-methods/send-otp
        API->>Email: Gửi OTP tới email của user đang đăng nhập
        API->>DB: Lưu SHA-256(otp) vào verifications (set-password-otp:*)
        U->>UI: Xác thực OTP -> Nhập mật khẩu mới (8-128 ký tự)
        UI->>API: POST /api/me/login-methods/verify-otp -> POST /api/me/login-methods/set-password
        API->>DB: consumeSetPasswordGrant() -> hashPassword() -> upsert accounts (provider_id = credential)
        API-->>UI: 200 Đã liên kết mật khẩu thành công
    end
```

---

## SD7. Tối ưu lộ trình đường bộ trong ngày (OSRM + TSP 2-Opt) & Thời tiết (UC36, UC37)

```mermaid
sequenceDiagram
    autonumber
    actor U as Thành viên / Host
    participant UI as Workspace Lịch trình & Bản đồ
    participant API as POST /api/trips/[id]/itinerary/optimize
    participant OSRM as OSRM FOSSGIS (car/bike/foot)
    participant Geo as TSP 2-Opt & Coords
    participant Weather as Open-Meteo API
    participant DB as PostgreSQL

    U->>UI: Chọn phương tiện (Lái xe / Xe đạp / Đi bộ) & bấm "Tối ưu thứ tự"
    UI->>API: POST /api/trips/[id]/itinerary/optimize { dayDate, mode }
    API->>DB: Kiểm tra membership ACTIVE & trip.status === ACTIVE
    API->>DB: checkPostgresRateLimit (15 lượt/60s theo user)

    alt Vượt giới hạn tần suất
        API-->>UI: 429 TOO_MANY_REQUESTS
    else Hợp lệ
        API->>DB: Lấy danh sách itinerary_items của ngày được chọn

        loop Với từng điểm chưa có tọa độ hữu hạn
            API->>Geo: resolveItemCoordinates(item, trip.destination)
            opt Tìm thấy tọa độ địa danh
                API->>DB: Cập nhật latitude, longitude cho điểm dừng
            end
        end

        alt Có >= 3 điểm tọa độ hợp lệ (tối đa 25 điểm)
            API->>OSRM: /table/v1/{profile}/{coords} (gửi N điểm 1 lượt, đơn vị 1m)
            alt OSRM thành công & có ô đo thật
                OSRM-->>API: RoadTableResult (source = "osrm")
            else Timeout 4.5s / Lỗi / Toàn bộ null
                API->>Geo: buildHaversineTableFallback() (source = "fallback")
            end
        end

        API->>Geo: optimizeDayRoute(items, distanceLookup) [Nearest Neighbor + 2-Opt]
        Note over Geo: Ghim điểm is_locked = true đầu tiên làm gốc.<br/>Dùng ma trận đường bộ thực tế (hoặc Haversine fallback).
        Geo-->>API: danh sách thứ tự mới

        API->>DB: Transaction cập nhật sort_order (1-based)

        alt Chỉ có 2 điểm hợp lệ
            API->>OSRM: getRoadRoute(orderedCoords, mode) (1 lượt)
        else >= 3 điểm hợp lệ
            API->>Geo: Cộng trực tiếp quãng đường/thời gian từ ma trận /table (0 request thừa)
        end

        API-->>UI: 200 Item[] + Headers (X-Route-Source, X-Route-Distance-Km, X-Route-Duration-Minutes)
    end

    UI->>Weather: Truy vấn dự báo Open-Meteo theo tọa độ điểm dừng
    Weather-->>UI: Nhiệt độ, độ ẩm, xác suất mưa & cảnh báo thời tiết xấu
    UI-->>U: Cập nhật timeline, toast số km tối ưu & vẽ lại bản đồ Leaflet
```

---

## SD10. Định tuyến đường bộ đa phương tiện & Nạp cự ly Roadside POI (UC10, UC39)

```mermaid
sequenceDiagram
    autonumber
    actor U as Thành viên / Host
    participant UI as Tổng quan / Tóm tắt Lịch trình
    participant Proxy as POST /api/routing
    participant Cache as Cache TTL 10p & In-Flight Map
    participant OSRM as OSRM FOSSGIS (car/bike/foot)
    participant DB as PostgreSQL (rate_limits)

    U->>UI: Đổi phương tiện qua TravelModeToggle (lưu localStorage)
    UI->>Proxy: POST /api/routing { action: "route", mode, waypoints }
    Proxy->>Proxy: requireAuth()
    Proxy->>DB: checkPostgresRateLimit (30/60s theo user & 60/60s theo IP)

    alt Chưa đăng nhập hoặc vượt rate limit
        Proxy-->>UI: 401 Unauthorized / 429 Too Many Requests
    else Hợp lệ
        Proxy->>Cache: Kiểm tra routeCache / gộp request đồng thời (coalesce)
        alt Cache Miss
            Proxy->>OSRM: GET /route/v1/{profile}/{coords}?geometries=geojson&overview=full (timeout 4.5s)
            alt OSRM phản hồi hợp lệ
                OSRM-->>Proxy: GeoJSON polyline thực tế + legs (source = "osrm")
                Proxy->>Cache: Lưu kết quả (evict entry hết hạn trước FIFO)
            else Timeout / Lỗi HTTP / Không đủ điểm
                Proxy->>Proxy: buildHaversineRouteFallback() (source = "fallback")
            end
        end
        Proxy-->>UI: 200 RoadRouteResult
        UI-->>U: Vẽ đường bám mặt đường (liền nét viền trắng) hoặc nét đứt fallback & cập nhật HUD
    end

    Note over UI,OSRM: Nạp hàng loạt khoảng cách & ETA đường bộ cho Roadside POI (<= 25 điểm)
    UI->>Proxy: POST /api/routing { action: "table", mode, origins: [ref], destinations }
    Proxy->>OSRM: GET /table/v1/{profile} (fallback từng ô/ma trận Haversine nếu lỗi)
    OSRM-->>Proxy: RoadTableResult (distancesKm, durationsMinutes, source)
    Proxy-->>UI: 200 Danh sách POI sắp tăng dần theo đường bộ thực tế + link Google Maps travelmode
```

---

## SD8. Tải lên và xem ảnh hóa đơn riêng tư qua Server Proxy (UC32)

```mermaid
sequenceDiagram
    autonumber
    actor U as Thành viên / Host
    participant UI as Giao diện Chi tiêu
    participant API as Receipts API Proxy
    participant Guard as Magic Bytes Validator
    participant Storage as Supabase Private Bucket (trip-receipts)

    Note over U,Storage: 1. Tải ảnh hóa đơn lên Private Bucket
    U->>UI: Chọn ảnh hóa đơn (JPEG/PNG/WebP <= 5MB)
    UI->>API: POST /api/trips/[id]/receipts (multipart/form-data)
    API->>API: Kiểm tra thành viên ACTIVE & trip.status === ACTIVE
    API->>Guard: Kiểm tra kích thước thực tế & Magic Bytes nhị phân (không tin đuôi file)

    alt Sai định dạng hoặc quá dung lượng
        API-->>UI: 400 / 413 Payload Too Large
    else Hợp lệ
        API->>API: Sinh objectKey = receipts/{tripId}/{uuid}{ext}
        API->>Storage: Upload file bằng SUPABASE_SERVICE_ROLE_KEY
        Storage-->>API: Lưu thành công
        API-->>UI: 201 Trả về URL proxy /api/trips/[id]/receipts/[fileId]
    end

    Note over U,Storage: 2. Xem ảnh hóa đơn có phân quyền
    U->>UI: Mở chi tiết khoản chi chứa ảnh hóa đơn
    UI->>API: GET /api/trips/[id]/receipts/[fileId]
    API->>API: requireTripMembership(tripId, allowLeftMember = true)

    alt Không thuộc chuyến đi
        API-->>UI: 401 / 403
    else Là thành viên hợp lệ
        API->>Storage: Tải buffer ảnh từ Private Bucket
        Storage-->>API: Binary buffer + Content-Type
        API-->>UI: 200 Stream ảnh (Cache-Control: private, X-Content-Type-Options: nosniff)
    end
```

---

## SD9. Trợ lý du lịch AI (Gemini REST API + Local Fallback) (UC40)

```mermaid
sequenceDiagram
    autonumber
    actor U as Thành viên
    participant UI as TripAIAssistantDrawer
    participant API as POST /api/trips/[id]/ai-assistant
    participant DB as PostgreSQL (rate_limits)
    participant Gemini as Google Gemini 2.5 Flash API
    participant Local as Local Travel Intent Engine

    U->>UI: Nhập câu hỏi gợi ý điểm ăn uống / tham quan
    UI->>API: POST /api/trips/[id]/ai-assistant { message }
    API->>DB: Kiểm tra membership + checkPostgresRateLimit (30 req/phút)

    alt Vượt giới hạn tần suất
        API-->>UI: 429 TOO_MANY_REQUESTS
    else Hợp lệ
        API->>DB: Lấy ngữ cảnh chuyến đi (destination, dates, memberCount)
        alt Có cấu hình GEMINI_API_KEY
            API->>Gemini: Gửi prompt + tripContext (timeout 9 giây, JSON schema)
            alt Phản hồi JSON hợp lệ
                Gemini-->>API: answer + suggestions[]
            else Timeout / Lỗi API / Thiếu khóa
                API->>Local: queryLocalTravelEngine(query, tripContext)
                Local-->>API: Gợi ý cục bộ từ dữ liệu 26 danh thắng
            end
        else Không có GEMINI_API_KEY
            API->>Local: queryLocalTravelEngine(query, tripContext)
            Local-->>API: Gợi ý cục bộ ngay lập tức
        end
        API-->>UI: 200 Phản hồi + thẻ địa điểm thêm nhanh vào lịch trình
    end
```
