# Sơ đồ Kiến trúc, Trạng thái & Hoạt động (Báo cáo hệ thống)

Tài liệu tổng hợp các sơ đồ bổ sung cho phần **Phân tích và Thiết kế hệ thống** trong báo cáo đồ án (vẽ trực tiếp bằng Mermaid tại https://mermaid.live hoặc xem trên GitHub).

---

## 1. Sơ đồ Kiến trúc hệ thống tổng thể (System Architecture)

```mermaid
flowchart TD
    Client["Trình duyệt / Mobile Web<br/>(Next.js App Router + React 19 + Leaflet Map)"]

    subgraph Edge["Tầng Biên & Bảo vệ (Edge & Proxy)"]
        CF["Cloudflare WAF<br/>Full Strict SSL · DDoS Guard · CF-Connecting-IP"]
        Proxy["Next.js 16 Security Proxy<br/>Auth Guard · CSP · Security Headers · Rate Limiter"]
    end

    subgraph Backend["Tầng Ứng dụng & Nghiệp vụ (Route Handlers)"]
        API["34 REST API Route Handlers<br/>Zod Validation · RBAC Membership Guards"]
        Auth["Better Auth<br/>Google OAuth 2.0 · Email/Password · OTP"]
        Crypto["Crypto & VietQR Engine<br/>AES-256-GCM · scrypt · EMVCo Napas 247"]
        Algorithms["Thuật toán & Định tuyến lõi<br/>Equal/Itemized Split · Debt Simplify · OSRM + TSP 2-Opt"]
    end

    subgraph Data["Tầng Dữ liệu & Dịch vụ bên ngoài"]
        PG[("Supabase PostgreSQL<br/>Prisma 7 + PgBouncer (:6543)")]
        Bucket[("Supabase Private Storage<br/>Bucket: trip-receipts (Magic Bytes)")]
        Resend["Resend REST API<br/>Gửi Email OTP 6 chữ số"]
        GeoAI["Open-Meteo · OSRM FOSSGIS · Gemini 2.5 Flash<br/>Thời tiết · Định tuyến 3 chế độ · Trợ lý AI (có Fallback)"]
    end

    Client -->|HTTPS| CF
    CF --> Proxy
    Proxy --> API
    API --> Auth
    API --> Crypto
    API --> Algorithms
    Auth --> PG
    Crypto --> PG
    API --> PG
    API -->|Server Proxy Stream| Bucket
    Auth --> Resend
    API --> GeoAI
```

---

## 2. Sơ đồ Trạng thái vòng đời nghiệp vụ (State Machine Diagrams)

### 2.1. Trạng thái chuyến đi (`TripStatus`)

```mermaid
stateDiagram-v2
    [*] --> ACTIVE : Host tạo chuyến đi (POST /api/trips)
    ACTIVE --> SETTLING : Host chốt sổ và có giao dịch nợ
    ACTIVE --> COMPLETED : Host chốt sổ và không ai nợ ai (net = 0)
    SETTLING --> COMPLETED : Mọi transfer đều đã COMPLETED
    SETTLING --> ACTIVE : Host mở lại sổ (khi mọi transfer đều UNPAID)
    COMPLETED --> ACTIVE : Host mở lại sổ (khi mọi transfer đều UNPAID)
    ACTIVE --> ARCHIVED : Host lưu trữ chuyến đi
    COMPLETED --> ARCHIVED : Host lưu trữ chuyến đi
```

### 2.2. Trạng thái khoản chuyển tiền đối soát (`TransferStatus`)

```mermaid
stateDiagram-v2
    [*] --> UNPAID : Sinh tự động khi chốt sổ (simplify)
    UNPAID --> PAID : Người nợ hoặc Host đánh dấu đã trả
    PAID --> COMPLETED : Chủ nợ hoặc Host xác nhận đã nhận tiền
    COMPLETED --> [*]
```

### 2.3. Trạng thái yêu cầu nhận diện thành viên ảo (`ClaimStatus`)

```mermaid
stateDiagram-v2
    [*] --> PENDING : Người mới gửi yêu cầu nhận diện
    PENDING --> APPROVED : Host duyệt -> gán user_id và xóa bank_* placeholder
    PENDING --> REJECTED : Host từ chối hoặc claim khác cùng placeholder được duyệt
```

---

## 3. Sơ đồ Hoạt động các thuật toán cốt lõi (Activity Diagrams)

### 3.1. Thuật toán Chia tiền (`Equal / Itemized Split`) và Rút gọn công nợ (`Debt Simplification`)

```mermaid
flowchart TD
    Start([Bắt đầu chốt sổ / tính tiền]) --> SplitType{Phương thức chia khoản chi}
    SplitType -->|EQUAL| EqBase["base = floor(amount / n)<br/>remainder = amount - base * n"]
    EqBase --> EqDist["Cộng thêm 1đ cho remainder thành viên đầu<br/>theo thứ tự join_order"]
    EqDist --> InvCheck

    SplitType -->|ITEMIZED| ItemBase["Chia đều từng món cho nhóm người ăn món đó"]
    ItemBase --> Surcharge["Chia đều surcharge_amount (VAT/phí DV)<br/>cho các thành viên có ít nhất 1 món (kèm phần dư R4)"]
    Surcharge --> InvCheck

    InvCheck{"Kiểm tra bất biến<br/>SUM(shares) == amount?"}
    InvCheck -->|Sai lệch| Err([Từ chối & Rollback Transaction])
    InvCheck -->|Khớp 100%| NetCalc["Tính số dư ròng từng thành viên:<br/>net[i] = TotalPaid[i] - TotalOwed[i]"]

    NetCalc --> ZeroSum{"SUM(net) == 0?"}
    ZeroSum -->|Không| Err
    ZeroSum -->|Có| Partition["Tách Creditors (net > 0) và Debtors (net < 0)<br/>Sắp xếp giảm dần theo giá trị tuyệt đối"]
    Partition --> LoopCond{"Còn Debtor và<br/>Creditor khác 0?"}
    LoopCond -->|Không| Done([Lưu SettlementTransfers <= N - 1 giao dịch])
    LoopCond -->|Có| Match["pay = min(|Debtor_max|, Creditor_max)<br/>Tạo lệnh Debtor -> Creditor số tiền pay"]
    Match --> UpdateNet["Trừ pay khỏi Debtor_max & Creditor_max<br/>Tăng con trỏ khi phần dư về 0"]
    UpdateNet --> LoopCond
```

### 3.2. Thuật toán Tối ưu lộ trình đường bộ trong ngày (`OSRM + TSP Nearest Neighbor + 2-Opt`)

```mermaid
flowchart TD
    Start(["POST /api/trips/[id]/itinerary/optimize { dayDate, mode }"]) --> Guard["requireTripMembership & trip ACTIVE<br/>checkPostgresRateLimit (15 lượt/60s theo user)"]
    Guard --> Fetch["Lấy toàn bộ itinerary_items của ngày được chọn"]
    Fetch --> Coords["Bổ sung tọa độ còn thiếu & lọc tọa độ hữu hạn (isFinite)"]
    Coords --> MatrixCheck{"Số điểm có tọa độ hợp lệ?"}
    MatrixCheck -->|"< 2 điểm"| KeepOrder(["Giữ nguyên thứ tự hoặc đưa điểm khóa lên đầu"])
    MatrixCheck -->|"2 điểm"| KeepOrSwap["Xử lý is_locked & tính quãng đường bằng 1 lượt getRoadRoute"]
    MatrixCheck -->|"3..25 điểm"| Table["Gọi getRoadTable(coords, mode) OSRM /table (N điểm 1 lượt, đơn vị 1m)<br/>Fallback Haversine nếu lỗi/timeout 4.5s/toàn null"]
    Table --> NN["Khởi tạo lộ trình bằng Nearest Neighbor trên ma trận đường bộ<br/>Ghim điểm có is_locked = true đầu tiên làm điểm xuất phát (index 0)"]
    NN --> OptLoop["Vòng lặp tối ưu 2-Opt (tối đa 50 vòng, i >= 1):<br/>Đảo đoạn [i..k] giữ cố định điểm xuất phát"]
    OptLoop --> Shorter{"Tổng quãng đường giảm lớn hơn 0.001m?"}
    Shorter -->|Có| ApplySwap["Chấp nhận hoán đổi & tiếp tục tìm cải thiện"] --> OptLoop
    Shorter -->|Không| SaveDB["Lưu sort_order (1-based) trong DB Transaction<br/>Gắn headers X-Route-Source / Distance-Km / Duration-Minutes"]
    SaveDB --> End(["Trả về Item[] tối ưu & cập nhật toast + bản đồ Leaflet"])
```

### 3.3. Luồng Định tuyến bản đồ & Nạp cự ly POI (`/api/routing`)

```mermaid
flowchart TD
    Mode(["Người dùng chọn chế độ: Lái xe / Xe đạp / Đi bộ<br/>(useTravelMode - localStorage)"]) --> Dispatch["useRoadRoute hoặc hydratePoisWithRoadDistances<br/>gửi POST /api/routing kèm AbortController"]
    Dispatch --> AuthRL["requireAuth() & Dual Rate Limit PostgreSQL<br/>(30 lượt/60s theo User · 60 lượt/60s theo IP)"]
    AuthRL --> Validate{"Zod RoutingRequestSchema hợp lệ?"}
    Validate -->|401 / 429 / 400| ClientFB["Client tự degrade về Haversine Fallback"]
    Validate -->|Hợp lệ| CacheCheck{"Khớp Cache TTL 10p hoặc<br/>In-Flight Coalesce?"}
    CacheCheck -->|Cache Hit| ReturnOk["Trả về RoadRouteResult / RoadTableResult"]
    CacheCheck -->|Cache Miss| OsrmCall["Gọi FOSSGIS OSRM (routed-car / bike / foot)<br/>Timeout 4.5 giây · Đổi [lat,lng] ⇄ [lng,lat]"]
    OsrmCall --> OsrmOk{"OSRM HTTP 200 & code = Ok &<br/>có dữ liệu đo thật?"}
    OsrmOk -->|Có| WriteCache["Lưu Cache & trả về source = osrm"]
    OsrmOk -->|Lỗi / Timeout / Toàn null| ServerFB["buildHaversineFallback() · source = fallback<br/>(Không ghi đè cache)"]
    WriteCache --> Render["Vẽ polyline bám đường (viền trắng) hoặc nét đứt fallback<br/>Cập nhật HUD (tránh trùng Điểm 1) & ETA POI + Google Maps travelmode"]
    ServerFB --> Render
    ClientFB --> Render
```
