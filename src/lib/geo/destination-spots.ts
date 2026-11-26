/**
 * destination-spots.ts
 * Cơ sở dữ liệu địa điểm gợi ý theo từng điểm đến chính tại Việt Nam:
 * - ItinerarySpot: Các danh lam, thắng cảnh, địa điểm tham quan du lịch chính (dùng cho Lịch trình)
 * - ExpenseSpot: Các địa điểm chi tiêu cụ thể (nhà hàng, quán ăn, quán cà phê, quầy vé, khách sạn, chợ...) (dùng cho Khoản chi)
 */

import { calculateHaversineDistance } from "./distance";

export interface ItinerarySpot {
  name: string;
  address: string;
  lat: number;
  lng: number;
  category?: string;
}

export interface ExpenseSpot {
  name: string;
  address: string;
  lat: number;
  lng: number;
  category: "FOOD" | "TRANSPORT" | "LODGING" | "TICKET" | "SHOPPING" | "OTHER";
}

export function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "d")
    .trim();
}

/**
 * Danh sách địa điểm tham quan du lịch (Itinerary spots) theo điểm đến
 */
const DESTINATION_ITINERARY_SPOTS: Record<string, ItinerarySpot[]> = {
  "ha-long": [
    { name: "Bảo tàng Quảng Ninh", address: "Trần Quốc Nghiễn, Phường Hồng Gai, Hạ Long", lat: 20.9505, lng: 107.0945, category: "Văn hóa" },
    { name: "Cung Quy hoạch, Hội chợ và Triển lãm (Cung Cá Heo)", address: "Trần Quốc Nghiễn, Hồng Hải, Hạ Long", lat: 20.9482, lng: 107.0988, category: "Check-in" },
    { name: "Bãi biển Bãi Cháy", address: "Đường Hạ Long, Bãi Cháy, Hạ Long", lat: 20.9542, lng: 107.0425, category: "Bãi biển" },
    { name: "Cảng tàu khách quốc tế Hạ Long", address: "Bãi Cháy, Hạ Long, Quảng Ninh", lat: 20.9572, lng: 107.0515, category: "Bến tàu" },
    { name: "Công viên Sun World Hạ Long", address: "Đường Hạ Long, Bãi Cháy, Hạ Long", lat: 20.9598, lng: 107.0456, category: "Giải trí" },
    { name: "Đảo Tuần Châu", address: "Tuần Châu, TP. Hạ Long, Quảng Ninh", lat: 20.9285, lng: 106.9912, category: "Tham quan" },
    { name: "Cầu Bãi Cháy", address: "Cầu Bãi Cháy, TP. Hạ Long", lat: 20.9575, lng: 107.0735, category: "Check-in" },
    { name: "Núi Bài Thơ", address: "Phường Bạch Đằng, TP. Hạ Long", lat: 20.9532, lng: 107.0815, category: "Ngắm cảnh" },
    { name: "Đảo Ti Tốp (Vịnh Hạ Long)", address: "Vịnh Hạ Long, Quảng Ninh", lat: 20.8585, lng: 107.0812, category: "Thắng cảnh" },
    { name: "Hang Sửng Sốt", address: "Đảo Bồ Hòn, Vịnh Hạ Long", lat: 20.8465, lng: 107.0915, category: "Hang động" },
    { name: "Chợ đêm Bãi Cháy", address: "Đại lộ Hạ Long Marine, Bãi Cháy", lat: 20.9585, lng: 107.0285, category: "Chợ đêm" },
  ],
  "da-lat": [
    { name: "Quảng trường Lâm Viên", address: "Trần Quốc Toản, Phường 10, Đà Lạt", lat: 11.9365, lng: 108.4452, category: "Check-in" },
    { name: "Hồ Xuân Hương", address: "Trung tâm TP. Đà Lạt, Lâm Đồng", lat: 11.9378, lng: 108.4447, category: "Ngắm cảnh" },
    { name: "Chợ Đêm Đà Lạt", address: "Nguyễn Thị Minh Khai, Phường 1, Đà Lạt", lat: 11.9421, lng: 108.4372, category: "Ẩm thực" },
    { name: "Thác Datanla", address: "Đèo Prenn, Phường 3, Đà Lạt", lat: 11.9015, lng: 108.4485, category: "Thác nước" },
    { name: "Đỉnh Langbiang", address: "Thị trấn Lạc Dương, Lạc Dương, Lâm Đồng", lat: 12.0463, lng: 108.4358, category: "Núi non" },
    { name: "Ga Đà Lạt", address: "01 Quang Trung, Phường 9, Đà Lạt", lat: 11.9418, lng: 108.4542, category: "Di tích" },
    { name: "Thung lũng Tình Yêu", address: "03-05-07 Mai Anh Đào, Phường 8, Đà Lạt", lat: 11.9792, lng: 108.4495, category: "Thắng cảnh" },
    { name: "Dinh III Bảo Đại", address: "01 Triệu Việt Vương, Phường 4, Đà Lạt", lat: 11.9302, lng: 108.4295, category: "Lịch sử" },
    { name: "Vườn hoa Thành phố Đà Lạt", address: "Trần Nhân Tông, Phường 8, Đà Lạt", lat: 11.9515, lng: 108.4512, category: "Vườn hoa" },
    { name: "Đồi chè Cầu Đất", address: "Thôn Cầu Đất, Xã Xuân Trường, Đà Lạt", lat: 11.8592, lng: 108.5615, category: "Săn mây" },
  ],
  "da-nang": [
    { name: "Cầu Rồng Đà Nẵng", address: "Nguyễn Văn Linh, Phước Ninh, Hải Châu, Đà Nẵng", lat: 16.0612, lng: 108.2272, category: "Check-in" },
    { name: "Bãi biển Mỹ Khê", address: "Võ Nguyên Giáp, Sơn Trà, Đà Nẵng", lat: 16.0592, lng: 108.2465, category: "Bãi biển" },
    { name: "Bán đảo Sơn Trà & Chùa Linh Ứng", address: "Bán đảo Sơn Trà, Thọ Quang, Sơn Trà", lat: 16.1012, lng: 108.2772, category: "Tâm linh" },
    { name: "Bà Nà Hills (Cầu Vàng)", address: "Hòa Ninh, Hòa Vang, Đà Nẵng", lat: 15.9985, lng: 107.9872, category: "Giải trí" },
    { name: "Ngũ Hành Sơn", address: "Hòa Hải, Ngũ Hành Sơn, Đà Nẵng", lat: 16.0042, lng: 108.2635, category: "Thắng cảnh" },
    { name: "Cầu Tình Yêu Đà Nẵng", address: "Trần Hưng Đạo, An Hải Tây, Sơn Trà", lat: 16.0625, lng: 108.2295, category: "Check-in" },
    { name: "Cầu Sông Hàn", address: "Lê Duẩn - Ngô Quyền, Đà Nẵng", lat: 16.0725, lng: 108.2265, category: "Ngắm cảnh" },
    { name: "Chợ Cồn", address: "290 Hùng Vương, Vĩnh Trung, Hải Châu", lat: 16.0685, lng: 108.2145, category: "Ẩm thực" },
  ],
  "hoi-an": [
    { name: "Phố cổ Hội An", address: "Minh An, Hội An, Quảng Nam", lat: 15.8801, lng: 108.338, category: "Di sản" },
    { name: "Chùa Cầu Hội An", address: "Nguyễn Thị Minh Khai, Minh An, Hội An", lat: 15.8772, lng: 108.3262, category: "Di tích" },
    { name: "Bãi biển An Bàng", address: "Cẩm An, Hội An, Quảng Nam", lat: 15.9125, lng: 108.3385, category: "Bãi biển" },
    { name: "Rừng dừa Bảy Mẫu", address: "Cẩm Thanh, Hội An, Quảng Nam", lat: 15.8715, lng: 108.3695, category: "Sinh thái" },
    { name: "Làng gốm Thanh Hà", address: "Phạm Phán, Thanh Hà, Hội An", lat: 15.8785, lng: 108.3035, category: "Làng nghề" },
    { name: "Chợ đêm Nguyễn Hoàng", address: "Nguyễn Hoàng, An Hội, Hội An", lat: 15.8755, lng: 108.3275, category: "Chợ đêm" },
  ],
  "ninh-binh": [
    { name: "Quần thể danh thắng Tràng An", address: "Tràng An, Hoa Lư, Ninh Bình", lat: 20.2542, lng: 105.9125, category: "Di sản" },
    { name: "Tam Cốc - Bích Động", address: "Ninh Hải, Hoa Lư, Ninh Bình", lat: 20.2185, lng: 105.9392, category: "Thắng cảnh" },
    { name: "Hang Múa (Đỉnh Ngọa Long)", address: "Ninh Xuân, Hoa Lư, Ninh Bình", lat: 20.2315, lng: 105.9365, category: "Check-in" },
    { name: "Chùa Bái Đính", address: "Gia Sinh, Gia Viễn, Ninh Bình", lat: 20.2715, lng: 105.8675, category: "Tâm linh" },
    { name: "Cố đô Hoa Lư", address: "Trường Yên, Hoa Lư, Ninh Bình", lat: 20.2835, lng: 105.9085, category: "Lịch sử" },
    { name: "Phố cổ Hoa Lư", address: "Kỳ Vĩ, Tân Thành, TP. Ninh Bình", lat: 20.2585, lng: 105.9752, category: "Văn hóa" },
  ],
  "ha-giang": [
    { name: "Đèo Mã Pí Lèng", address: "QL4C, Pải Lủng, Mèo Vạc, Hà Giang", lat: 23.2351, lng: 105.4192, category: "Đèo hiểm trở" },
    { name: "Sông Nho Quế & Hẻm Tu Sản", address: "Pải Lủng, Mèo Vạc, Hà Giang", lat: 23.2415, lng: 105.4285, category: "Thắng cảnh" },
    { name: "Cột cờ Lũng Cú", address: "Lũng Cú, Đồng Văn, Hà Giang", lat: 23.3612, lng: 105.3185, category: "Địa đầu" },
    { name: "Dốc Thẩm Mã", address: "QL4C, Phố Cáo, Đồng Văn", lat: 23.2015, lng: 105.2415, category: "Đèo dốc" },
    { name: "Phố cổ Đồng Văn", address: "Thị trấn Đồng Văn, Hà Giang", lat: 23.2778, lng: 105.3615, category: "Phố cổ" },
    { name: "Cổng trời Quản Bạ & Núi Đôi Cô Tiên", address: "Thị trấn Tam Sơn, Quản Bạ", lat: 23.0645, lng: 104.9925, category: "Ngắm cảnh" },
    { name: "Làng văn hóa Lũng Cẩm", address: "Xã Sủng Là, Đồng Văn, Hà Giang", lat: 23.2185, lng: 105.2815, category: "Bản làng" },
  ],
  "sa-pa": [
    { name: "Đỉnh Fansipan (Sun World Fansipan)", address: "Dãy Hoàng Liên Sơn, Sa Pa", lat: 22.3032, lng: 103.7752, category: "Đỉnh núi" },
    { name: "Bản Cát Cát", address: "Xã San Sả Hồ, Sa Pa, Lào Cai", lat: 22.3292, lng: 103.8321, category: "Bản làng" },
    { name: "Đèo Ô Quy Hồ & Cổng trời Sa Pa", address: "Quốc lộ 4D, Sa Pa, Lào Cai", lat: 22.3512, lng: 103.7845, category: "Săn mây" },
    { name: "Nhà thờ Đá Sa Pa", address: "Trung tâm thị xã Sa Pa, Lào Cai", lat: 22.3348, lng: 103.8415, category: "Di tích" },
    { name: "Thung lũng Mường Hoa", address: "Xã Hầu Thào, Sa Pa, Lào Cai", lat: 22.3125, lng: 103.8652, category: "Ruộng bậc thang" },
    { name: "Bản Tả Van", address: "Xã Tả Van, Sa Pa, Lào Cai", lat: 22.3015, lng: 103.8872, category: "Bản làng" },
  ],
  "phu-quoc": [
    { name: "Bãi Sao", address: "An Thới, Phú Quốc, Kiên Giang", lat: 10.0542, lng: 104.0321, category: "Bãi biển" },
    { name: "Thị trấn Hoàng Hôn (Sunset Town) & Cầu Hôn", address: "An Thới, Phú Quốc", lat: 10.0315, lng: 104.0152, category: "Check-in" },
    { name: "Chợ đêm Phú Quốc", address: "Bạch Đằng, Dương Đông, Phú Quốc", lat: 10.2178, lng: 103.9592, category: "Ẩm thực" },
    { name: "Cáp treo Hòn Thơm", address: "Quần đảo An Thới, Phú Quốc", lat: 9.9542, lng: 104.0125, category: "Cáp treo" },
    { name: "Dinh Cậu", address: "Khu 2, Dương Đông, Phú Quốc", lat: 10.2165, lng: 103.9554, category: "Tâm linh" },
    { name: "Grand World Phú Quốc", address: "Bãi Dài, Gành Dầu, Phú Quốc", lat: 10.3245, lng: 103.8625, category: "Giải trí" },
  ],
  "ha-noi": [
    { name: "Hồ Hoàn Kiếm & Đền Ngọc Sơn", address: "Hàng Trống, Hoàn Kiếm, Hà Nội", lat: 21.0285, lng: 105.8542, category: "Thắng cảnh" },
    { name: "Phố cổ Hà Nội (36 Phố Phường)", address: "Hàng Buồm, Hoàn Kiếm, Hà Nội", lat: 21.0352, lng: 105.8512, category: "Văn hóa" },
    { name: "Văn Miếu - Quốc Tử Giám", address: "58 Quốc Tử Giám, Đống Đa, Hà Nội", lat: 21.0285, lng: 105.8355, category: "Di tích" },
    { name: "Lăng Chủ tịch Hồ Chí Minh", address: "02 Hùng Vương, Điện Bàn, Ba Đình", lat: 21.0368, lng: 105.8345, category: "Lịch sử" },
    { name: "Hồ Tây & Chùa Trấn Quốc", address: "Đường Thanh Niên, Tây Hồ, Hà Nội", lat: 21.0485, lng: 105.8365, category: "Ngắm cảnh" },
    { name: "Hoàng thành Thăng Long", address: "19C Hoàng Diệu, Quán Thánh, Ba Đình", lat: 21.0345, lng: 105.8415, category: "Di sản" },
  ],
  "ho-chi-minh": [
    { name: "Nhà thờ Đức Bà & Bưu điện Sài Gòn", address: "01 Công xã Paris, Bến Nghé, Quận 1", lat: 10.7798, lng: 106.6992, category: "Kiến trúc" },
    { name: "Dinh Độc Lập", address: "135 Nam Kỳ Khởi Nghĩa, Bến Thành, Quận 1", lat: 10.7772, lng: 106.6955, category: "Lịch sử" },
    { name: "Chợ Bến Thành", address: "Lê Lợi, Bến Thành, Quận 1", lat: 10.7725, lng: 106.6982, category: "Chợ truyền thống" },
    { name: "Phố đi bộ Nguyễn Huệ & Bến Bạch Đằng", address: "Nguyễn Huệ, Bến Nghé, Quận 1", lat: 10.7735, lng: 106.7042, category: "Dạo mát" },
    { name: "Tòa nhà Landmark 81", address: "720A Điện Biên Phủ, Phường 22, Bình Thạnh", lat: 10.7952, lng: 106.7218, category: "Check-in" },
  ],
  "nha-trang": [
    { name: "Bãi biển Nha Trang & Đường Trần Phú", address: "Trần Phú, Lộc Thọ, Nha Trang", lat: 12.2385, lng: 109.1965, category: "Bãi biển" },
    { name: "VinWonders Nha Trang (Hòn Tre)", address: "Đảo Hòn Tre, Vĩnh Nguyên, Nha Trang", lat: 12.2185, lng: 109.2435, category: "Giải trí" },
    { name: "Tháp Bà Ponagar", address: "2 Tháng 4, Vĩnh Phước, Nha Trang", lat: 12.2655, lng: 109.1952, category: "Di tích" },
    { name: "Viện Hải dương học", address: "01 Cầu Đá, Vĩnh Nguyên, Nha Trang", lat: 12.2075, lng: 109.2155, category: "Khám phá" },
  ],
  "quy-nhon": [
    { name: "Kỳ Co & Eo Gió", address: "Nhơn Lý, Quy Nhơn, Bình Định", lat: 13.9215, lng: 109.2985, category: "Thắng cảnh" },
    { name: "Ghềnh Ráng Tiên Sa & Mộ Hàn Mặc Tử", address: "Ghềnh Ráng, Quy Nhơn, Bình Định", lat: 13.7385, lng: 109.2175, category: "Thơ ca" },
    { name: "Tháp Đôi Quy Nhơn", address: "Trần Hưng Đạo, Đống Đa, Quy Nhơn", lat: 13.7875, lng: 109.2085, category: "Di tích" },
  ],
  "hue": [
    { name: "Đại Nội Huế (Hoàng thành)", address: "Thuận Thành, TP. Huế, Thừa Thiên Huế", lat: 16.4695, lng: 107.5785, category: "Cố đô" },
    { name: "Chùa Thiên Mụ", address: "Kim Long, Hương Long, TP. Huế", lat: 16.4525, lng: 107.5455, category: "Tâm linh" },
    { name: "Lăng Khải Định", address: "Khải Định, Thủy Bằng, Hương Thủy", lat: 16.3985, lng: 107.5905, category: "Lăng tẩm" },
    { name: "Lăng Tự Đức", address: "Thủy Xuân, TP. Huế, Thừa Thiên Huế", lat: 16.4331, lng: 107.5653, category: "Lăng tẩm" },
    { name: "Cầu Trường Tiền & Sông Hương", address: "Trường Tiền, Phú Hòa, TP. Huế", lat: 16.4685, lng: 107.5915, category: "Biểu tượng" },
    { name: "Đồi Vọng Cảnh", address: "Huyền Trân Công Chúa, Thủy Biều, TP. Huế", lat: 16.4375, lng: 107.5542, category: "Ngắm cảnh" },
  ],
  "phong-nha": [
    { name: "Động Phong Nha", address: "Sơn Trạch, Bố Trạch, Quảng Bình", lat: 17.5908, lng: 106.2836, category: "Di sản UNESCO" },
    { name: "Động Thiên Đường", address: "KM 16 đường Hồ Chí Minh nhánh Tây, Bố Trạch", lat: 17.5194, lng: 106.2242, category: "Hang động" },
    { name: "Suối Nước Moọc", address: "Phúc Trạch, Bố Trạch, Quảng Bình", lat: 17.5652, lng: 106.2564, category: "Sinh thái" },
    { name: "Sông Chày – Hang Tối", address: "Sơn Trạch, Bố Trạch, Quảng Bình", lat: 17.5735, lng: 106.2612, category: "Trải nghiệm" },
    { name: "Hang Én & Bản Đoòng", address: "Vườn Quốc gia Phong Nha - Kẻ Bàng", lat: 17.4565, lng: 106.2982, category: "Thám hiểm" },
  ],
  "con-dao": [
    { name: "Bãi Đầm Trầu", address: "Cỏ Ống, Huyện Côn Đảo, Bà Rịa - Vũng Tàu", lat: 8.7325, lng: 106.6258, category: "Bãi biển" },
    { name: "Nghĩa trang Hàng Dương", address: "Khu dân cư số 4, Côn Đảo", lat: 8.6895, lng: 106.6122, category: "Tâm linh" },
    { name: "Hệ thống Nhà tù Côn Đảo", address: "Đường Nguyễn Chí Thanh, Côn Đảo", lat: 8.6865, lng: 106.6095, category: "Lịch sử" },
    { name: "Miếu Bà Phi Yến (An Sơn Miếu)", address: "Hoàng Phi Yến, Khu 3, Côn Đảo", lat: 8.6805, lng: 106.6032, category: "Văn hóa" },
    { name: "Bãi Nhát & Đỉnh Tình Yêu", address: "Đường Bến Đầm, Côn Đảo", lat: 8.6535, lng: 106.5885, category: "Ngắm cảnh" },
  ],
  "my-son": [
    { name: "Thánh địa Mỹ Sơn", address: "Xã Duy Phú, Huyện Duy Xuyên, Quảng Nam", lat: 15.7642, lng: 108.1245, category: "Di sản UNESCO" },
    { name: "Bảo tàng Mỹ Sơn & Nhà trưng bày Chăm Pa", address: "Khu di tích Mỹ Sơn, Duy Xuyên", lat: 15.7745, lng: 108.1112, category: "Bảo tàng" },
    { name: "Làng gốm Thanh Hà", address: "Phạm Phán, Thanh Hà, Hội An", lat: 15.8785, lng: 108.3035, category: "Làng nghề" },
    { name: "Phố cổ Hội An", address: "Minh An, Hội An, Quảng Nam", lat: 15.8801, lng: 108.338, category: "Di sản" },
  ],
  "mai-chau": [
    { name: "Bản Lác & Thung lũng Mai Châu", address: "Xã Chiềng Châu, Mai Châu, Hòa Bình", lat: 20.6545, lng: 105.0715, category: "Bản làng" },
    { name: "Đèo Thung Khe (Đèo Đá Trắng)", address: "QL6, Phú Cường, Tân Lạc, Hòa Bình", lat: 20.6925, lng: 105.1845, category: "Đèo núi" },
    { name: "Hang Chiều Mai Châu", address: "Thị trấn Mai Châu, Hòa Bình", lat: 20.6592, lng: 105.0842, category: "Hang động" },
    { name: "Đồi chè Trái Tim Mộc Châu", address: "Thị trấn Nông trường Mộc Châu, Sơn La", lat: 20.8425, lng: 104.7035, category: "Thắng cảnh" },
  ],
  "nui-ba-den": [
    { name: "Đỉnh Núi Bà Đen & Tượng Phật Bà Tây Bổ Đà Sơn", address: "Thạnh Tân, TP. Tây Ninh", lat: 11.3739, lng: 106.1742, category: "Thắng cảnh" },
    { name: "Chùa Bà Đen (Linh Sơn Tiên Thạch Tự)", address: "KDL Núi Bà Đen, Thạnh Tân, Tây Ninh", lat: 11.3688, lng: 106.1835, category: "Tâm linh" },
    { name: "Tòa Thánh Tây Ninh", address: "Phạm Hộ Pháp, Long Hoa, Hòa Thành, Tây Ninh", lat: 11.2856, lng: 106.1368, category: "Kiến trúc" },
    { name: "Hồ Dầu Tiếng", address: "Dương Minh Châu, Tây Ninh", lat: 11.385, lng: 106.255, category: "Check-in" },
  ],
  "tam-dao": [
    { name: "Quảng trường Tam Đảo", address: "Trung tâm Thị trấn Tam Đảo, Vĩnh Phúc", lat: 21.4563, lng: 105.6438, category: "Check-in" },
    { name: "Nhà thờ Đá Tam Đảo", address: "Thị trấn Tam Đảo, Vĩnh Phúc", lat: 21.4571, lng: 105.6432, category: "Kiến trúc" },
    { name: "Cổng trời & Quán Gió Tam Đảo", address: "Thị trấn Tam Đảo, Vĩnh Phúc", lat: 21.4578, lng: 105.6416, category: "Săn mây" },
    { name: "Thác Bạc Tam Đảo", address: "Thị trấn Tam Đảo, Vĩnh Phúc", lat: 21.4542, lng: 105.6441, category: "Thác nước" },
    { name: "Thiền viện Trúc Lâm Tây Thiên", address: "Đại Đình, Tam Đảo, Vĩnh Phúc", lat: 21.4675, lng: 105.5881, category: "Tâm linh" },
  ],
  "ba-vi": [
    { name: "Rừng thông Cốt 400 & Nhà kính Xương rồng", address: "Vườn Quốc gia Ba Vì, Hà Nội", lat: 21.0736, lng: 105.3672, category: "Sinh thái" },
    { name: "Nhà thờ cổ Ba Vì", address: "Độ cao 800m, Vườn Quốc gia Ba Vì", lat: 21.0645, lng: 105.3621, category: "Check-in" },
    { name: "Đền Thượng & Đỉnh Tản Viên", address: "Cốt 1100, Vườn Quốc gia Ba Vì", lat: 21.0581, lng: 105.3667, category: "Tâm linh" },
    { name: "Đền thờ Bác Hồ (Đỉnh Vua)", address: "Đỉnh Vua 1.296m, VQG Ba Vì", lat: 21.0589, lng: 105.3586, category: "Lịch sử" },
  ],
  "ham-lon": [
    { name: "Hồ Núi Bàu & Bãi cắm trại Hàm Lợn", address: "Nam Sơn, Sóc Sơn, Hà Nội", lat: 21.2965, lng: 105.7865, category: "Cắm trại" },
    { name: "Đỉnh Núi Hàm Lợn (462m)", address: "Dãy Độc Tôn, Sóc Sơn, Hà Nội", lat: 21.2981, lng: 105.7836, category: "Trekking" },
    { name: "Khu di tích Đền Sóc Phù Đổng", address: "Phù Linh, Sóc Sơn, Hà Nội", lat: 21.2812, lng: 105.8155, category: "Tâm linh" },
  ],
  "sam-son": [
    { name: "Bãi biển Sầm Sơn", address: "Đường Hồ Xuân Hương, TP. Sầm Sơn, Thanh Hóa", lat: 19.7408, lng: 105.9056, category: "Bãi biển" },
    { name: "Hòn Trống Mái & Núi Trường Lệ", address: "Trường Sơn, TP. Sầm Sơn", lat: 19.7325, lng: 105.9005, category: "Thắng cảnh" },
    { name: "Đền Độc Cước", address: "Đỉnh Cổ Giải, Trường Sơn, Sầm Sơn", lat: 19.7345, lng: 105.9045, category: "Tâm linh" },
    { name: "Quảng trường biển & Công viên Sun World", address: "Trung Sơn, TP. Sầm Sơn, Thanh Hóa", lat: 19.7485, lng: 105.9085, category: "Giải trí" },
  ],
  "tam-chuc": [
    { name: "Điện Tam Thế & Quần thể Chùa Tam Chúc", address: "Ba Sao, Kim Bảng, Hà Nam", lat: 20.5786, lng: 105.8012, category: "Tâm linh" },
    { name: "Chùa Ngọc trên đỉnh Thất Tinh", address: "KDL Tam Chúc, Ba Sao, Hà Nam", lat: 20.5835, lng: 105.7965, category: "Ngắm cảnh" },
    { name: "Thủy Đình Hồ Lục Nhạc", address: "KDL Tam Chúc, Kim Bảng, Hà Nam", lat: 20.5735, lng: 105.8045, category: "Check-in" },
    { name: "Chùa Địa Tạng Phi Lai Tự", address: "Liêm Sơn, Thanh Liêm, Hà Nam", lat: 20.4715, lng: 105.9255, category: "Tâm linh" },
  ],
  "bat-trang": [
    { name: "Bảo tàng Gốm Bát Tràng", address: "Thôn 5, Xã Bát Tràng, Gia Lâm, Hà Nội", lat: 20.9765, lng: 105.9168, category: "Kiến trúc" },
    { name: "Chợ Gốm & Xưởng vuốt gốm Bát Tràng", address: "Bát Tràng, Gia Lâm, Hà Nội", lat: 20.9752, lng: 105.9152, category: "Làng nghề" },
    { name: "Làng cổ Bát Tràng & Đình Làng", address: "Làng cổ Bát Tràng, Gia Lâm, Hà Nội", lat: 20.9775, lng: 105.9135, category: "Văn hóa" },
  ],
  "can-tho": [
    { name: "Chợ nổi Cái Răng", address: "Sông Cần Thơ, Quận Cái Răng, Cần Thơ", lat: 10.0025, lng: 105.7445, category: "Văn hóa" },
    { name: "Bến Ninh Kiều & Cầu Đi Bộ", address: "Hai Bà Trưng, Tân An, Ninh Kiều, Cần Thơ", lat: 10.0325, lng: 105.7885, category: "Dạo mát" },
    { name: "Nhà cổ Bình Thủy", address: "144 Bùi Hữu Nghĩa, Bình Thủy, Cần Thơ", lat: 10.0725, lng: 105.7385, category: "Di sản" },
    { name: "Thiền viện Trúc Lâm Phương Nam", address: "Mỹ Khánh, Phong Điền, Cần Thơ", lat: 9.9945, lng: 105.7125, category: "Tâm linh" },
  ],
  "vung-tau": [
    { name: "Tượng Chúa Kytô Vua", address: "02 Hạ Long, Phường 2, Vũng Tàu", lat: 10.3255, lng: 107.0845, category: "Biểu tượng" },
    { name: "Ngọn hải đăng Vũng Tàu", address: "Núi Nhỏ, Phường 2, Vũng Tàu", lat: 10.3345, lng: 107.0755, category: "Ngắm cảnh" },
    { name: "Mũi Nghinh Phong", address: "01 Hạ Long, Phường 2, Vũng Tàu", lat: 10.3205, lng: 107.0815, category: "Check-in" },
    { name: "Bãi Sau Vũng Tàu", address: "Thùy Vân, Thắng Tam, Vũng Tàu", lat: 10.3395, lng: 107.0915, category: "Bãi biển" },
  ],
  "phan-thiet": [
    { name: "Đồi cát Bay Mũi Né", address: "01 Hòn Rơm, Mũi Né, Phan Thiết", lat: 10.9545, lng: 108.2985, category: "Đồi cát" },
    { name: "Bàu Trắng (Đồi cát Trắng)", address: "Hòa Thắng, Bắc Bình, Bình Thuận", lat: 11.0645, lng: 108.4215, category: "Thắng cảnh" },
    { name: "Suối Tiên Mũi Né", address: "40 Huỳnh Thúc Kháng, Hàm Tiến, Phan Thiết", lat: 10.9515, lng: 108.2585, category: "Suối nguồn" },
    { name: "Làng chài Mũi Né", address: "321 Huỳnh Thúc Kháng, Mũi Né", lat: 10.9385, lng: 108.2815, category: "Văn hóa" },
  ],
  "cat-ba": [
    { name: "Vịnh Lan Hạ", address: "Cát Bà, Cát Hải, Hải Phòng", lat: 20.7385, lng: 107.0545, category: "Vịnh biển" },
    { name: "Vườn quốc gia Cát Bà", address: "Trân Châu, Cát Hải, Hải Phòng", lat: 20.7955, lng: 106.9985, category: "Thiên nhiên" },
    { name: "Bãi tắm Cát Cò 1, 2, 3", address: "Thị trấn Cát Bà, Hải Phòng", lat: 20.7185, lng: 107.0495, category: "Bãi tắm" },
  ],
  "cao-bang": [
    { name: "Thác Bản Giốc", address: "Đàm Thủy, Trùng Khánh, Cao Bằng", lat: 22.8545, lng: 106.7235, category: "Thác nước" },
    { name: "Động Ngườm Ngao", address: "Đàm Thủy, Trùng Khánh, Cao Bằng", lat: 22.8415, lng: 106.7115, category: "Hang động" },
    { name: "Suối Lê Nin & Hang Pác Bó", address: "Trường Hà, Hà Quảng, Cao Bằng", lat: 22.9815, lng: 106.0125, category: "Lịch sử" },
    { name: "Hồ Thang Hen", address: "Quốc Toản, Quảng Hòa, Cao Bằng", lat: 22.7550, lng: 106.3050, category: "Hồ sinh thái" },
    { name: "Núi Mắt Thần (Núi Thủng)", address: "Quốc Toản, Quảng Hòa, Cao Bằng", lat: 22.7660, lng: 106.3120, category: "Thắng cảnh" },
    { name: "Chùa Phật Tích Trúc Lâm Bản Giốc", address: "Đàm Thủy, Trùng Khánh, Cao Bằng", lat: 22.8580, lng: 106.7210, category: "Tâm linh" },
    { name: "Đèo Mã Phục", address: "Quốc lộ 3, Quảng Hòa, Cao Bằng", lat: 22.7310, lng: 106.3520, category: "Đèo núi" },
  ],
};

/**
 * Danh sách địa điểm chi tiêu cụ thể (Expense places: quán ăn, quầy vé, khách sạn, trạm xe...)
 */
const DESTINATION_EXPENSE_SPOTS: Record<string, ExpenseSpot[]> = {
  "ha-long": [
    { name: "Nhà hàng Cua Vàng Bãi Cháy", address: "32 Phan Chu Trinh, Bãi Cháy, Hạ Long", lat: 20.9575, lng: 107.0415, category: "FOOD" },
    { name: "Nhà hàng Hải sản Hồng Hạnh 3", address: "Đường bao biển Cột 8, Hạ Long", lat: 20.9425, lng: 107.1125, category: "FOOD" },
    { name: "Quán Sam Bà Tỵ", address: "Ngõ 6 Cao Thắng, Hạ Long", lat: 20.9582, lng: 107.0785, category: "FOOD" },
    { name: "Bánh cuốn chả mực Bà Ngân", address: "34 Đoàn Thị Điểm, Bạch Đằng, Hạ Long", lat: 20.9545, lng: 107.0792, category: "FOOD" },
    { name: "Cà phê Gió Biển", address: "Đường Trần Quốc Nghiễn, Hạ Long", lat: 20.9492, lng: 107.0965, category: "FOOD" },
    { name: "Quầy vé Cảng tàu quốc tế Hạ Long", address: "Cảng tàu Sun World, Bãi Cháy, Hạ Long", lat: 20.9572, lng: 107.0515, category: "TICKET" },
    { name: "Quầy vé Sun World Hạ Long Park", address: "Đường Hạ Long, Bãi Cháy, Hạ Long", lat: 20.9598, lng: 107.0456, category: "TICKET" },
    { name: "Khách sạn Mường Thanh Luxury Hạ Long", address: "Đường Hạ Long, Bãi Cháy, Hạ Long", lat: 20.9565, lng: 107.0482, category: "LODGING" },
    { name: "Chợ đêm Bãi Cháy - Khu ẩm thực", address: "Đại lộ Hạ Long Marine, Bãi Cháy", lat: 20.9585, lng: 107.0285, category: "SHOPPING" },
    { name: "Trạm xăng Petrolimex Số 1 Hạ Long", address: "Đường Lê Thánh Tông, Hạ Long", lat: 20.9552, lng: 107.0725, category: "TRANSPORT" },
  ],
  "da-lat": [
    { name: "Quán Lẩu bò Ba Toa Quán Gỗ", address: "1/29 Hoàng Diệu, Phường 5, Đà Lạt", lat: 11.9405, lng: 108.4315, category: "FOOD" },
    { name: "Quán Bánh ướt lòng gà Long", address: "Hẻm 202 Phan Đình Phùng, Phường 2, Đà Lạt", lat: 11.9452, lng: 108.4365, category: "FOOD" },
    { name: "Quán Lẩu gà lá é Tao Ngộ", address: "05 Đường 3/4, Phường 3, Đà Lạt", lat: 11.9312, lng: 108.4415, category: "FOOD" },
    { name: "Tiệm bánh Cối Xay Gió", address: "19 Tăng Bạt Hổ, Phường 1, Đà Lạt", lat: 11.9415, lng: 108.4382, category: "FOOD" },
    { name: "Tiệm cà phê Cheo Veooo", address: "116 Hùng Vương, Phường 11, Đà Lạt", lat: 11.9485, lng: 108.4725, category: "FOOD" },
    { name: "Quán Kem bơ Thanh Thảo", address: "76 Nguyễn Văn Trỗi, Phường 2, Đà Lạt", lat: 11.9465, lng: 108.4385, category: "FOOD" },
    { name: "Quầy vé Cáp treo Đồi Robin Đà Lạt", address: "Đồi Robin, Phường 3, Đà Lạt", lat: 11.9215, lng: 108.4425, category: "TICKET" },
    { name: "Khách sạn Colline Đà Lạt", address: "10 Phan Bội Châu, Phường 1, Đà Lạt", lat: 11.9435, lng: 108.4392, category: "LODGING" },
    { name: "Chợ đêm Đà Lạt - Gian đặc sản mứt", address: "Nguyễn Thị Minh Khai, Phường 1, Đà Lạt", lat: 11.9421, lng: 108.4372, category: "SHOPPING" },
    { name: "Trạm Xăng Dầu Petrolimex Số 01 Đà Lạt", address: "02 Trần Hưng Đạo, Phường 10, Đà Lạt", lat: 11.9365, lng: 108.4498, category: "TRANSPORT" },
  ],
  "da-nang": [
    { name: "Quán Mì Quảng Bà Mua", address: "19-21 Trần Bình Trọng, Hải Châu, Đà Nẵng", lat: 16.0645, lng: 108.2185, category: "FOOD" },
    { name: "Bánh tráng cuốn thịt heo Trần", address: "04 Lê Duẩn, Hải Châu, Đà Nẵng", lat: 16.0715, lng: 108.2215, category: "FOOD" },
    { name: "Hải sản Bé Mặn", address: "Lô 11 Võ Nguyên Giáp, Sơn Trà, Đà Nẵng", lat: 16.0735, lng: 108.2455, category: "FOOD" },
    { name: "Bánh xèo Tôm nhảy Năm Hiền", address: "46 Phan Thanh, Thanh Khê, Đà Nẵng", lat: 16.0628, lng: 108.2095, category: "FOOD" },
    { name: "Quầy vé Cáp treo Sun World Ba Na Hills", address: "Hòa Ninh, Hòa Vang, Đà Nẵng", lat: 15.9985, lng: 107.9872, category: "TICKET" },
    { name: "Khách sạn Mường Thanh Luxury Sông Hàn", address: "115 Nguyễn Văn Linh, Hải Châu", lat: 16.0615, lng: 108.2195, category: "LODGING" },
    { name: "Chợ Cồn - Khu ẩm thực", address: "290 Hùng Vương, Vĩnh Trung, Hải Châu", lat: 16.0685, lng: 108.2145, category: "SHOPPING" },
    { name: "Cà phê Út Tịch Đà Nẵng", address: "102 Bạch Đằng, Hải Châu, Đà Nẵng", lat: 16.0692, lng: 108.2245, category: "FOOD" },
  ],
  "hoi-an": [
    { name: "Bánh mì Phượng Hội An", address: "2B Phan Châu Trinh, Cẩm Châu, Hội An", lat: 15.8795, lng: 108.3325, category: "FOOD" },
    { name: "Cơm gà Bà Buội", address: "22 Phan Châu Trinh, Minh An, Hội An", lat: 15.8788, lng: 108.3312, category: "FOOD" },
    { name: "Nước thảo mộc Mót Hội An", address: "150 Trần Phú, Minh An, Hội An", lat: 15.8775, lng: 108.3295, category: "FOOD" },
    { name: "Quán Cao lầu Thanh", address: "26 Thái Phiên, Minh An, Hội An", lat: 15.8812, lng: 108.3315, category: "FOOD" },
    { name: "Quầy vé tham quan Phố cổ Hội An", address: "Nguyễn Thị Minh Khai, Hội An", lat: 15.8772, lng: 108.3268, category: "TICKET" },
    { name: "Điểm thuê thuyền thúng Rừng dừa Bảy Mẫu", address: "Thôn Vạn Lăng, Cẩm Thanh, Hội An", lat: 15.8715, lng: 108.3695, category: "TICKET" },
    { name: "Chợ đêm Nguyễn Hoàng", address: "Nguyễn Hoàng, An Hội, Minh An, Hội An", lat: 15.8755, lng: 108.3275, category: "SHOPPING" },
    { name: "Khách sạn Little Riverside Hội An", address: "09 Phan Bội Châu, Cẩm Châu, Hội An", lat: 15.8815, lng: 108.3375, category: "LODGING" },
  ],
  "ninh-binh": [
    { name: "Nhà hàng Dê núi Chính Thư Tràng An", address: "Ninh Xuân, Hoa Lư, Ninh Bình", lat: 20.2455, lng: 105.9225, category: "FOOD" },
    { name: "Quán Cơm cháy chà bông Hoa Lư", address: "Trường Yên, Hoa Lư, Ninh Bình", lat: 20.2815, lng: 105.9065, category: "FOOD" },
    { name: "Quầy vé Bến thuyền Tràng An", address: "KDL Tràng An, Ninh Xuân, Hoa Lư", lat: 20.2542, lng: 105.9125, category: "TICKET" },
    { name: "Quầy vé Đỉnh Hang Múa", address: "Thôn Khê Hạ, Ninh Xuân, Hoa Lư", lat: 20.2315, lng: 105.9365, category: "TICKET" },
    { name: "Khách sạn The Reed Ninh Bình", address: "Đinh Điền, Phường Đông Thành, TP. Ninh Bình", lat: 20.2515, lng: 105.9785, category: "LODGING" },
    { name: "Trạm Xăng Dầu Petrolimex Hoa Lư", address: "QL38B, Trường Yên, Hoa Lư", lat: 20.2795, lng: 105.9095, category: "TRANSPORT" },
  ],
  "ha-giang": [
    { name: "Quán Thắng dền & Bánh tam giác mạch Cô Cúc", address: "Chợ Đồng Văn, Thị trấn Đồng Văn", lat: 23.2778, lng: 105.3615, category: "FOOD" },
    { name: "Bến thuyền Sông Nho Quế (Quầy vé đò)", address: "Đoạn hẻm Tu Sản, Pải Lủng, Mèo Vạc", lat: 23.2415, lng: 105.4285, category: "TICKET" },
    { name: "Quán Phở Tráng Kìm", address: "Quyết Tiến, Quản Bạ, Hà Giang", lat: 23.0515, lng: 105.0125, category: "FOOD" },
    { name: "Nhà hàng Cơm lam Gà nướng Mã Pí Lèng", address: "Đỉnh đèo Mã Pí Lèng, Mèo Vạc", lat: 23.2351, lng: 105.4192, category: "FOOD" },
    { name: "Homestay Đồng Văn Cliff", address: "Thị trấn Đồng Văn, Hà Giang", lat: 23.2795, lng: 105.3635, category: "LODGING" },
    { name: "Trạm xăng Petrolimex Số 28 Đồng Văn", address: "Thị trấn Đồng Văn, Hà Giang", lat: 23.2765, lng: 105.3595, category: "TRANSPORT" },
  ],
  "sa-pa": [
    { name: "Nhà hàng Thắng cố A Quỳnh", address: "15 Thạch Sơn, Sa Pa, Lào Cai", lat: 22.3352, lng: 103.8425, category: "FOOD" },
    { name: "Quán Lẩu cá hồi cá tầm Xuân Viên", address: "08 Xuân Viên, Sa Pa, Lào Cai", lat: 22.3365, lng: 103.8435, category: "FOOD" },
    { name: "Quầy vé Cáp treo Sun World Fansipan", address: "Nguyễn Chí Thanh, Sa Pa", lat: 22.3315, lng: 103.8385, category: "TICKET" },
    { name: "Quán Cafe Fansipan Terrace", address: "Fansipan, Sa Pa, Lào Cai", lat: 22.3312, lng: 103.8395, category: "FOOD" },
    { name: "Khách sạn Pao's Sapa Leisure", address: "Mường Hoa, Sa Pa, Lào Cai", lat: 22.3245, lng: 103.8512, category: "LODGING" },
    { name: "Chợ đêm Sa Pa - Gian xiên nướng", address: "Lương Đình Của, Sa Pa", lat: 22.3385, lng: 103.8445, category: "SHOPPING" },
  ],
  "phu-quoc": [
    { name: "Quán Bún quậy Kiến Xây", address: "28 Bạch Đằng, Dương Đông, Phú Quốc", lat: 10.2185, lng: 103.9585, category: "FOOD" },
    { name: "Nhà hàng Hải sản Làng chài Hàm Ninh", address: "Rạch Hàm, Hàm Ninh, Phú Quốc", lat: 10.1785, lng: 104.0485, category: "FOOD" },
    { name: "Quầy vé Cáp treo Hòn Thơm Sun World", address: "Ga An Thới, Bãi Đất Đỏ, An Thới", lat: 10.0285, lng: 104.0115, category: "TICKET" },
    { name: "Quán Chuồn Chuồn Bistro & Sky Bar", address: "Đồi Sao Mai, Trần Hưng Đạo, Dương Đông", lat: 10.2095, lng: 103.9685, category: "FOOD" },
    { name: "Resort Novotel / Vinpearl Resort Phú Quốc", address: "Bãi Trường, Dương Tơ, Phú Quốc", lat: 10.1455, lng: 103.9785, category: "LODGING" },
    { name: "Chợ đêm Phú Quốc - Gian hải sản", address: "Bạch Đằng, Dương Đông, Phú Quốc", lat: 10.2178, lng: 103.9592, category: "SHOPPING" },
  ],
  "ha-noi": [
    { name: "Phở Thìn Lò Đúc", address: "13 Lò Đúc, Hai Bà Trưng, Hà Nội", lat: 21.0185, lng: 105.8565, category: "FOOD" },
    { name: "Bún chả Hương Liên (Obama)", address: "24 Lê Văn Hưu, Hai Bà Trưng, Hà Nội", lat: 21.0175, lng: 105.8535, category: "FOOD" },
    { name: "Cafe Giảng - Cà phê trứng", address: "39 Nguyễn Hữu Huân, Hoàn Kiếm, Hà Nội", lat: 21.0335, lng: 105.8532, category: "FOOD" },
    { name: "Bánh mì 25", address: "25 Hàng Cá, Hoàn Kiếm, Hà Nội", lat: 21.0362, lng: 105.8495, category: "FOOD" },
    { name: "Quầy vé Văn Miếu - Quốc Tử Giám", address: "58 Quốc Tử Giám, Đống Đa, Hà Nội", lat: 21.0285, lng: 105.8355, category: "TICKET" },
    { name: "Khách sạn Apricot Hà Nội", address: "136 Hàng Trống, Hoàn Kiếm, Hà Nội", lat: 21.0275, lng: 105.8525, category: "LODGING" },
  ],
  "ho-chi-minh": [
    { name: "Cơm tấm Ba Ghiền", address: "84 Đặng Văn Ngữ, Phường 10, Phú Nhuận", lat: 10.7925, lng: 106.6735, category: "FOOD" },
    { name: "Hủ tiếu Nam Vang Nhân Quán", address: "122 Nguyễn Trãi, Bến Thành, Quận 1", lat: 10.7685, lng: 106.6912, category: "FOOD" },
    { name: "Cà phê Bệt Nhà thờ Đức Bà", address: "Công viên 30/4, Quận 1, TP. HCM", lat: 10.7802, lng: 106.6985, category: "FOOD" },
    { name: "Quán Ốc Đào", address: "Hẻm 212B Nguyễn Trãi, Quận 1", lat: 10.7655, lng: 106.6895, category: "FOOD" },
    { name: "Quầy vé Đài quan sát SkyView Landmark 81", address: "Vinhomes Central Park, Bình Thạnh", lat: 10.7952, lng: 106.7218, category: "TICKET" },
    { name: "Khách sạn Caravelle Sài Gòn", address: "19-23 Công trường Lam Sơn, Quận 1", lat: 10.7765, lng: 106.7035, category: "LODGING" },
  ],
  "nha-trang": [
    { name: "Hải sản Thanh Sương", address: "21 Trần Phú, Vĩnh Nguyên, Nha Trang", lat: 12.2125, lng: 109.2085, category: "FOOD" },
    { name: "Bún cá sứa Năm Beo", address: "B2 Chợ Đầm, Phan Bội Châu, Nha Trang", lat: 12.2545, lng: 109.1915, category: "FOOD" },
    { name: "Quầy vé Cáp treo VinWonders Nha Trang", address: "Cảng Cầu Đá, Vĩnh Nguyên, Nha Trang", lat: 12.2095, lng: 109.2145, category: "TICKET" },
    { name: "Tiệm Cà phê Bốn Mùa", address: "Bờ biển Trần Phú, Nha Trang", lat: 12.2415, lng: 109.1965, category: "FOOD" },
    { name: "Khách sạn Sheraton Nha Trang", address: "26-28 Trần Phú, Lộc Thọ, Nha Trang", lat: 12.2455, lng: 109.1955, category: "LODGING" },
  ],
  "quy-nhon": [
    { name: "Bánh xèo tôm nhảy Gia Vỹ", address: "14 Diên Hồng, Quy Nhơn", lat: 13.7745, lng: 109.2215, category: "FOOD" },
    { name: "Hải sản Hoa Hoa", address: "03-08 Nguyễn Dữ, Quy Nhơn", lat: 13.7685, lng: 109.2415, category: "FOOD" },
    { name: "Quầy vé Cano Kỳ Co", address: "Bến cano Nhơn Lý, Quy Nhơn", lat: 13.9185, lng: 109.2945, category: "TICKET" },
    { name: "Surf Bar Quy Nhơn", address: "Bờ biển Xuân Diệu, Quy Nhơn", lat: 13.7655, lng: 109.2315, category: "FOOD" },
  ],
  "hue": [
    { name: "Bún bò Huế Mụ Rơi", address: "40 Nguyễn Du, Phú Cát, TP. Huế", lat: 16.4715, lng: 107.5895, category: "FOOD" },
    { name: "Bánh bèo nậm lọc Bà Đỏ", address: "08 Nguyễn Bỉnh Khiêm, TP. Huế", lat: 16.4735, lng: 107.5912, category: "FOOD" },
    { name: "Quầy vé tham quan Đại Nội Huế", address: "Cửa Ngọ Môn, Đại Nội, TP. Huế", lat: 16.4695, lng: 107.5785, category: "TICKET" },
    { name: "Quán Cà phê Muối", address: "10 Nguyễn Huệ, Vĩnh Ninh, TP. Huế", lat: 16.4615, lng: 107.5875, category: "FOOD" },
    { name: "Khách sạn Indochine Palace Huế", address: "105 Hùng Vương, Phú Nhuận, TP. Huế", lat: 16.4635, lng: 107.5955, category: "LODGING" },
  ],
  "vung-tau": [
    { name: "Bánh khọt Gốc Vú Sữa", address: "14 Nguyễn Trường Tộ, Phường 2, Vũng Tàu", lat: 10.3385, lng: 107.0785, category: "FOOD" },
    { name: "Quán Hải sản Gành Hào", address: "03 Trần Phú, Phường 5, Vũng Tàu", lat: 10.3545, lng: 107.0615, category: "FOOD" },
    { name: "Lẩu cá đuối Út Mười", address: "16A Trương Công Định, Phường 1, Vũng Tàu", lat: 10.3425, lng: 107.0765, category: "FOOD" },
    { name: "Khách sạn The Imperial Hotel Vũng Tàu", address: "159 Thùy Vân, Thắng Tam, Vũng Tàu", lat: 10.3385, lng: 107.0885, category: "LODGING" },
  ],
  "phan-thiet": [
    { name: "Nhà hàng Hải sản Cây Bàng", address: "02-04 Nguyễn Đình Chiểu, Hàm Tiến, Phan Thiết", lat: 10.9315, lng: 108.1885, category: "FOOD" },
    { name: "Bánh tráng nướng mắm ruốc Cô Chín", address: "Nguyễn Tri Phương, Phan Thiết", lat: 10.9285, lng: 108.1015, category: "FOOD" },
    { name: "Quầy vé xe Jeep Bàu Trắng", address: "KDL Bàu Trắng, Hòa Thắng, Bình Thuận", lat: 11.0645, lng: 108.4215, category: "TICKET" },
    { name: "Resort Victoria Phan Thiết Beach", address: "KM 9, Phú Hài, Phan Thiết", lat: 10.9285, lng: 108.1685, category: "LODGING" },
  ],
  "cat-ba": [
    { name: "Nhà hàng Nổi Vịnh Lan Hạ", address: "Bến Bèo, Cát Bà, Hải Phòng", lat: 20.7255, lng: 107.0585, category: "FOOD" },
    { name: "Quầy vé Bến Bèo & Thuyền Vịnh Lan Hạ", address: "Bến Bèo, Thị trấn Cát Bà", lat: 20.7255, lng: 107.0585, category: "TICKET" },
    { name: "Flamingo Cát Bà Beach Resort", address: "Bãi tắm Cát Cò 1 & 2, Cát Bà", lat: 20.7185, lng: 107.0495, category: "LODGING" },
  ],
  "cao-bang": [
    { name: "Quán Bánh cuốn canh Cao Bằng", address: "Phố Cũ, Hợp Giang, TP. Cao Bằng", lat: 22.6685, lng: 106.2585, category: "FOOD" },
    { name: "Nhà hàng Vịt quay 7 vị Cao Bằng", address: "Kim Đồng, Hợp Giang, TP. Cao Bằng", lat: 22.6655, lng: 106.2595, category: "FOOD" },
    { name: "Quầy vé KDL Thác Bản Giốc", address: "Xã Đàm Thủy, Trùng Khánh, Cao Bằng", lat: 22.8545, lng: 106.7235, category: "TICKET" },
    { name: "Quầy vé Động Ngườm Ngao", address: "Xã Đàm Thủy, Trùng Khánh, Cao Bằng", lat: 22.8415, lng: 106.7115, category: "TICKET" },
    { name: "Vé tham quan Khu di tích Pác Bó", address: "Trường Hà, Hà Quảng, Cao Bằng", lat: 22.9815, lng: 106.0125, category: "TICKET" },
    { name: "Sài Gòn - Bản Giốc Resort", address: "Xóm Bản Giốc, Đàm Thủy, Trùng Khánh", lat: 22.8520, lng: 106.7210, category: "LODGING" },
    { name: "Bản Giốc Homestay & Eco Lodge", address: "Xã Đàm Thủy, Trùng Khánh, Cao Bằng", lat: 22.8470, lng: 106.7120, category: "LODGING" },
    { name: "Nhà hàng Dân tộc Bản Giốc", address: "Xã Đàm Thủy, Trùng Khánh, Cao Bằng", lat: 22.8510, lng: 106.7200, category: "FOOD" },
    { name: "Cây xăng Petrolimex 30 Trùng Khánh", address: "QL4A, Thị trấn Trùng Khánh, Cao Bằng", lat: 22.8350, lng: 106.5250, category: "TRANSPORT" },
    { name: "Trạm xăng PVOIL Đàm Thủy - Bản Giốc", address: "Tỉnh lộ 206, Xã Đàm Thủy, Trùng Khánh", lat: 22.8480, lng: 106.7150, category: "TRANSPORT" },
  ],
};

const DESTINATION_CENTROIDS: ReadonlyArray<{ key: string; lat: number; lng: number }> = [
  { key: "ha-long", lat: 20.9505, lng: 107.0734 },
  { key: "cat-ba", lat: 20.7385, lng: 107.0545 },
  { key: "cao-bang", lat: 22.8545, lng: 106.7235 },
  { key: "ha-giang", lat: 23.17, lng: 105.25 },
  { key: "sa-pa", lat: 22.3364, lng: 103.8438 },
  { key: "mai-chau", lat: 20.66, lng: 105.08 },
  { key: "ninh-binh", lat: 20.2506, lng: 105.9745 },
  { key: "tam-chuc", lat: 20.5786, lng: 105.8012 },
  { key: "sam-son", lat: 19.7408, lng: 105.9056 },
  { key: "tam-dao", lat: 21.4563, lng: 105.6438 },
  { key: "ba-vi", lat: 21.0736, lng: 105.3672 },
  { key: "ham-lon", lat: 21.2981, lng: 105.7836 },
  { key: "bat-trang", lat: 20.9765, lng: 105.9168 },
  { key: "ha-noi", lat: 21.0285, lng: 105.8542 },
  { key: "phong-nha", lat: 17.55, lng: 106.28 },
  { key: "hue", lat: 16.4637, lng: 107.5909 },
  { key: "da-nang", lat: 16.0544, lng: 108.2022 },
  { key: "my-son", lat: 15.7642, lng: 108.1245 },
  { key: "hoi-an", lat: 15.8801, lng: 108.338 },
  { key: "quy-nhon", lat: 13.782, lng: 109.2197 },
  { key: "nha-trang", lat: 12.2388, lng: 109.1967 },
  { key: "da-lat", lat: 11.9404, lng: 108.4583 },
  { key: "phan-thiet", lat: 10.9486, lng: 108.2961 },
  { key: "nui-ba-den", lat: 11.3739, lng: 106.1742 },
  { key: "ho-chi-minh", lat: 10.8231, lng: 106.6297 },
  { key: "vung-tau", lat: 10.346, lng: 107.0843 },
  { key: "con-dao", lat: 8.6836, lng: 106.6094 },
  { key: "phu-quoc", lat: 10.2899, lng: 103.984 },
  { key: "can-tho", lat: 10.0452, lng: 105.7469 },
];

const DESTINATION_DISPLAY_LABELS: Record<string, string> = {
  "ha-long": "Vịnh Hạ Long, Quảng Ninh",
  "cat-ba": "Cát Bà, Hải Phòng",
  "cao-bang": "Cao Bằng",
  "ha-giang": "Hà Giang",
  "sa-pa": "Sa Pa, Lào Cai",
  "mai-chau": "Mai Châu, Hòa Bình",
  "ninh-binh": "Ninh Bình",
  "tam-chuc": "Tam Chúc, Hà Nam",
  "sam-son": "Sầm Sơn, Thanh Hóa",
  "tam-dao": "Tam Đảo, Vĩnh Phúc",
  "ba-vi": "Ba Vì, Hà Nội",
  "ham-lon": "Núi Hàm Lợn, Sóc Sơn, Hà Nội",
  "bat-trang": "Bát Tràng, Hà Nội",
  "ha-noi": "Hà Nội",
  "phong-nha": "Phong Nha - Kẻ Bàng, Quảng Bình",
  "hue": "TP. Huế, Thừa Thiên Huế",
  "da-nang": "Đà Nẵng",
  "my-son": "Mỹ Sơn, Quảng Nam",
  "hoi-an": "Hội An, Quảng Nam",
  "quy-nhon": "Quy Nhơn, Bình Định",
  "nha-trang": "Nha Trang, Khánh Hòa",
  "da-lat": "Đà Lạt, Lâm Đồng",
  "phan-thiet": "Phan Thiết - Mũi Né, Bình Thuận",
  "nui-ba-den": "Núi Bà Đen, Tây Ninh",
  "ho-chi-minh": "TP. Hồ Chí Minh",
  "vung-tau": "Vũng Tàu",
  "con-dao": "Côn Đảo, Bà Rịa - Vũng Tàu",
  "phu-quoc": "Phú Quốc, Kiên Giang",
  "can-tho": "Cần Thơ",
};

const COORDINATE_MATCH_THRESHOLD_METERS = 85_000;

export function getDestinationLabelByKey(key?: string | null): string | null {
  if (!key) return null;
  return DESTINATION_DISPLAY_LABELS[key] || null;
}

export function resolveHumanReadableDestinationFromCoords(lat: number, lng: number): string | null {
  const strictKey = matchTextToDestinationKey(`${lat}, ${lng}`);
  return strictKey ? getDestinationLabelByKey(strictKey) : null;
}

function matchTextToDestinationKey(rawInput?: string | null): string | null {
  const trimmed = (rawInput || "").trim();
  if (!trimmed) return null;

  // Match custom map-picked coordinates ("lat, lng") to nearest region within 85km
  const coordMatch = trimmed.match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
  if (coordMatch) {
    const lat = Number(coordMatch[1]);
    const lng = Number(coordMatch[2]);
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      let bestKey: string | null = null;
      let bestDist = Infinity;
      for (const center of DESTINATION_CENTROIDS) {
        const dist = calculateHaversineDistance(lat, lng, center.lat, center.lng);
        if (dist <= COORDINATE_MATCH_THRESHOLD_METERS && dist < bestDist) {
          bestDist = dist;
          bestKey = center.key;
        }
      }
      if (bestKey) return bestKey;
    }
  }

  const norm = normalizeText(trimmed);
  if (!norm) return null;

  // Check specific attractions & islands BEFORE broad provinces/cities
  if (norm.includes("con dao")) {
    return "con-dao";
  }
  if (norm.includes("my son") || norm.includes("duy xuyen")) {
    return "my-son";
  }
  if (norm.includes("bat trang")) {
    return "bat-trang";
  }
  if (norm.includes("ba vi") || norm.includes("tan vien") || norm.includes("cot 400")) {
    return "ba-vi";
  }
  if (norm.includes("ham lon") || norm.includes("soc son")) {
    return "ham-lon";
  }
  if (
    norm.includes("hue") ||
    norm.includes("thua thien") ||
    norm.includes("song huong") ||
    norm.includes("thien mu") ||
    norm.includes("dai noi") ||
    norm.includes("khai dinh") ||
    norm.includes("tu duc") ||
    norm.includes("bach ma") ||
    norm.includes("lang co") ||
    norm.includes("huong thuy") ||
    norm.includes("huong tra") ||
    norm.includes("kim long") ||
    norm.includes("thuy xuan")
  ) {
    return "hue";
  }
  if (norm.includes("phong nha") || norm.includes("son doong") || norm.includes("quang binh") || norm.includes("dong hoi")) {
    return "phong-nha";
  }
  if (norm.includes("nui ba den") || norm.includes("tay ninh")) {
    return "nui-ba-den";
  }
  if (norm.includes("tam dao") || norm.includes("vinh phuc") || norm.includes("tay thien")) {
    return "tam-dao";
  }
  if (norm.includes("mai chau") || norm.includes("moc chau") || norm.includes("hoa binh") || norm.includes("ban lac")) {
    return "mai-chau";
  }
  if (norm.includes("sam son") || norm.includes("thanh hoa") || norm.includes("hon trong mai")) {
    return "sam-son";
  }
  if (norm.includes("tam chuc") || norm.includes("ha nam")) {
    return "tam-chuc";
  }
  if (norm.includes("can tho") || norm.includes("cai rang") || norm.includes("ninh kieu")) {
    return "can-tho";
  }
  if (norm.includes("cat ba") || norm.includes("hai phong") || norm.includes("lan ha")) {
    return "cat-ba";
  }
  if (
    norm.includes("cao bang") ||
    norm.includes("ban gioc") ||
    norm.includes("pac bo") ||
    norm.includes("trung khanh") ||
    norm.includes("nguom ngao") ||
    norm.includes("thang hen") ||
    norm.includes("khuoi ky") ||
    norm.includes("mat than nui")
  ) {
    return "cao-bang";
  }
  if (
    norm.includes("ha long") ||
    norm.includes("quang ninh") ||
    norm.includes("bai chay") ||
    norm.includes("tuan chau") ||
    norm.includes("cam pha")
  ) {
    return "ha-long";
  }
  if (norm.includes("da lat") || norm.includes("dalat") || norm.includes("lam dong") || norm.includes("lac duong")) {
    return "da-lat";
  }
  if (norm.includes("da nang") || norm.includes("danang") || norm.includes("ba na") || norm.includes("son tra") || norm.includes("my khe")) {
    return "da-nang";
  }
  if (norm.includes("hoi an") || norm.includes("hoian") || norm.includes("quang nam")) {
    return "hoi-an";
  }
  if (
    norm.includes("ninh binh") ||
    norm.includes("trang an") ||
    norm.includes("tam coc") ||
    norm.includes("bai dinh") ||
    norm.includes("hang mua") ||
    norm.includes("hoa lu")
  ) {
    return "ninh-binh";
  }
  if (norm.includes("sa pa") || norm.includes("sapa") || norm.includes("fansipan") || norm.includes("lao cai")) {
    return "sa-pa";
  }
  if (
    norm.includes("ha giang") ||
    norm.includes("dong van") ||
    norm.includes("meo vac") ||
    norm.includes("lung cu") ||
    norm.includes("ma pi leng")
  ) {
    return "ha-giang";
  }
  if (norm.includes("phu quoc") || norm.includes("kien giang") || norm.includes("an thoi") || norm.includes("duong dong")) {
    return "phu-quoc";
  }
  if (norm.includes("nha trang") || norm.includes("khanh hoa") || norm.includes("cam ranh")) {
    return "nha-trang";
  }
  if (norm.includes("quy nhon") || norm.includes("binh dinh") || norm.includes("ky co") || norm.includes("eo gio")) {
    return "quy-nhon";
  }
  if (norm.includes("ha noi") || norm.includes("hanoi") || norm.includes("ho guom") || norm.includes("ho tay")) {
    return "ha-noi";
  }
  if (norm.includes("ho chi minh") || norm.includes("sai gon") || norm.includes("tphcm") || norm.includes("hcm")) {
    return "ho-chi-minh";
  }
  if (norm.includes("vung tau") || norm.includes("ba ria")) {
    return "vung-tau";
  }
  if (norm.includes("phan thiet") || norm.includes("mui ne") || norm.includes("binh thuan")) {
    return "phan-thiet";
  }

  return null;
}

/**
 * Resolves a trip's destination strictly without falling back to an unrelated city.
 * Checks destinationName first (including "lat, lng" coordinates), then falls back to tripName.
 */
export function resolveStrictDestinationKey(
  destinationName?: string | null,
  tripName?: string | null
): string | null {
  return (
    matchTextToDestinationKey(destinationName) ??
    matchTextToDestinationKey(tripName)
  );
}

/**
 * Đối soát điểm đến theo tên điểm đến hoặc tên chuyến đi (giữ fallback "ha-long" cho bản đồ legacy)
 */
export function matchDestinationKey(
  destinationName?: string | null,
  tripName?: string | null
): string {
  return resolveStrictDestinationKey(destinationName, tripName) ?? "ha-long";
}

/**
 * Lấy danh sách địa điểm tham quan du lịch chuẩn theo điểm đến; trả về [] nếu không xác định được điểm đến
 * để tránh gợi ý sai tỉnh thành (ví dụ Thừa Thiên Huế hoặc địa danh chưa hỗ trợ gợi ý nhầm Quảng Ninh).
 */
export function findStrictItinerarySpotsForDestination(
  destinationName?: string | null,
  tripName?: string | null
): ItinerarySpot[] {
  const key = resolveStrictDestinationKey(destinationName, tripName);
  if (!key) return [];
  return DESTINATION_ITINERARY_SPOTS[key] || [];
}

/**
 * Lấy danh sách địa điểm tham quan du lịch cho Lịch trình
 */
export function getItinerarySpotsForDestination(
  destinationName?: string | null,
  tripName?: string | null
): ItinerarySpot[] {
  const key = matchDestinationKey(destinationName, tripName);
  return DESTINATION_ITINERARY_SPOTS[key] || DESTINATION_ITINERARY_SPOTS["ha-long"];
}

/**
 * Lấy danh sách địa điểm chi tiêu cụ thể (quán ăn, quầy vé, khách sạn...) cho Khoản chi
 */
export function getExpenseSpotsForDestination(
  destinationName?: string | null,
  tripName?: string | null
): ExpenseSpot[] {
  const key = matchDestinationKey(destinationName, tripName);
  return DESTINATION_EXPENSE_SPOTS[key] || DESTINATION_EXPENSE_SPOTS["ha-long"];
}
