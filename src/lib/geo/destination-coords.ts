/**
 * Dịch vụ xác định tọa độ trung tâm điểm đến và tọa độ mặc định của các danh lam thắng cảnh.
 * Đảm bảo bản đồ luôn luôn hiển thị đúng khu vực địa lý ngay cả khi người dùng chưa bật GPS
 * hoặc điểm dừng chưa kịp lưu tọa độ qua Geocoder.
 */

import {
  matchDestinationKey,
  resolveStrictDestinationKey,
  getItinerarySpotsForDestination,
  getExpenseSpotsForDestination,
} from './destination-spots';
import { calculateHaversineDistance } from './distance';

// Tọa độ trung tâm các tỉnh/thành phố du lịch phổ biến tại Việt Nam
export const KNOWN_DESTINATIONS: Record<string, [number, number]> = {
  // Cao Bằng & Thác Bản Giốc
  'cao bằng': [22.8545, 106.7235],
  'cao bang': [22.8545, 106.7235],
  'thác bản giốc': [22.8545, 106.7235],
  'thac ban gioc': [22.8545, 106.7235],
  'bản giốc': [22.8545, 106.7235],
  'ban gioc': [22.8545, 106.7235],
  'trùng khánh': [22.8364, 106.5235],
  'trung khanh': [22.8364, 106.5235],
  'pác bó': [22.9815, 106.0125],
  'pac bo': [22.9815, 106.0125],
  'động ngườm ngao': [22.8415, 106.7115],
  'dong nguom ngao': [22.8415, 106.7115],

  // Cát Bà & Vịnh Lan Hạ
  'cát bà': [20.7385, 107.0545],
  'cat ba': [20.7385, 107.0545],
  'vịnh lan hạ': [20.7385, 107.0545],
  'vinh lan ha': [20.7385, 107.0545],
  'hải phòng': [20.8449, 106.6881],
  'hai phong': [20.8449, 106.6881],

  'đà lạt': [11.9404, 108.4583],
  'da lat': [11.9404, 108.4583],
  'lâm đồng': [11.9404, 108.4583],
  'vườn quốc gia ba vì': [21.0811, 105.3769],
  'vuon quoc gia ba vi': [21.0811, 105.3769],
  'ba vì': [21.0811, 105.3769],
  'ba vi': [21.0811, 105.3769],
  'núi hàm lợn': [21.2981, 105.7836],
  'nui ham lon': [21.2981, 105.7836],
  'hàm lợn': [21.2981, 105.7836],
  'ham lon': [21.2981, 105.7836],
  'sóc sơn': [21.2897, 105.8183],
  'soc son': [21.2897, 105.8183],
  'bát tràng': [20.9765, 105.9168],
  'bat trang': [20.9765, 105.9168],
  'làng gốm bát tràng': [20.9765, 105.9168],
  'lang gom bat trang': [20.9765, 105.9168],
  'gia lâm': [20.9765, 105.9168],
  'gia lam': [20.9765, 105.9168],
  'hà nội': [21.0285, 105.8542],
  'ha noi': [21.0285, 105.8542],
  'hồ chí minh': [10.8231, 106.6297],
  'ho chi minh': [10.8231, 106.6297],
  'sài gòn': [10.8231, 106.6297],
  'sai gon': [10.8231, 106.6297],
  'bà nà hills': [15.9951, 107.9961],
  'ba na hills': [15.9951, 107.9961],
  'bà nà': [15.9951, 107.9961],
  'ba na': [15.9951, 107.9961],
  'đà nẵng': [16.0544, 108.2022],
  'da nang': [16.0544, 108.2022],
  'hội an': [15.8801, 108.338],
  'hoi an': [15.8801, 108.338],
  'nha trang': [12.2388, 109.1967],
  'khánh hòa': [12.2388, 109.1967],
  'phú quốc': [10.2899, 103.984],
  'phu quoc': [10.2899, 103.984],
  'kiên giang': [10.2899, 103.984],
  'côn đảo': [8.6836, 106.6094],
  'con dao': [8.6836, 106.6094],
  'vũng tàu': [10.346, 107.0843],
  'vung tau': [10.346, 107.0843],
  'huế': [16.4637, 107.5909],
  'hue': [16.4637, 107.5909],
  'sa pa': [22.3364, 103.8438],
  'sapa': [22.3364, 103.8438],
  'lào cai': [22.3364, 103.8438],
  'hạ long': [20.9505, 107.0734],
  'ha long': [20.9505, 107.0734],
  'quảng ninh': [20.9505, 107.0734],
  'ninh bình': [20.2506, 105.9745],
  'ninh binh': [20.2506, 105.9745],
  'eo gió': [13.8861, 109.2931],
  'eo gio': [13.8861, 109.2931],
  'kỳ co': [13.8542, 109.3036],
  'ky co': [13.8542, 109.3036],
  'quy nhơn': [13.782, 109.2197],
  'quy nhon': [13.782, 109.2197],
  'mũi né': [10.9486, 108.2961],
  'mui ne': [10.9486, 108.2961],
  'phan thiết': [10.9258, 108.0989],
  'phan thiet': [10.9258, 108.0989],
  'cần thơ': [10.0452, 105.7469],
  'can tho': [10.0452, 105.7469],
  'hà giang': [22.8233, 104.9839],
  'ha giang': [22.8233, 104.9839],
  'mộc châu': [20.8441, 104.6469],
  'moc chau': [20.8441, 104.6469],
  'mai châu': [20.6582, 105.0833],
  'mai chau': [20.6582, 105.0833],
  'hòa bình': [20.8172, 105.3376],
  'hoa binh': [20.8172, 105.3376],
  'núi bà đen': [11.3739, 106.1742],
  'nui ba den': [11.3739, 106.1742],
  'tây ninh': [11.3103, 106.0983],
  'tay ninh': [11.3103, 106.0983],
  'tam đảo': [21.4563, 105.6438],
  'tam dao': [21.4563, 105.6438],
  'vĩnh phúc': [21.3609, 105.5478],
  'vinh phuc': [21.3609, 105.5478],
  'sầm sơn': [19.7408, 105.9056],
  'sam son': [19.7408, 105.9056],
  'thanh hóa': [19.8075, 105.7764],
  'thanh hoa': [19.8075, 105.7764],
  'chùa tam chúc': [20.5786, 105.8012],
  'tam chúc': [20.5786, 105.8012],
  'chua tam chuc': [20.5786, 105.8012],
  'tam chuc': [20.5786, 105.8012],
  'hà nam': [20.5451, 105.9122],
  'ha nam': [20.5451, 105.9122],
};

// Tọa độ các địa danh/thắng cảnh nổi tiếng hay gặp
export const KNOWN_LANDMARKS: Record<string, [number, number]> = {
  // Núi Bà Đen & Tây Ninh
  'núi bà đen': [11.3739, 106.1742],
  'nui ba den': [11.3739, 106.1742],
  'đỉnh núi bà đen': [11.3739, 106.1742],
  'tượng phật bà tây bổ đà sơn': [11.3739, 106.1742],
  'tây bổ đà sơn': [11.3739, 106.1742],
  'ga bà đen': [11.3621, 106.1912],
  'chùa bà đen': [11.3688, 106.1835],
  'linh sơn tiên thạch tự': [11.3688, 106.1835],
  'hồ dầu tiếng': [11.3850, 106.2550],
  'tòa thánh tây ninh': [11.2856, 106.1368],

  // Tam Đảo & Vĩnh Phúc
  'quảng trường tam đảo': [21.4563, 105.6438],
  'quang truong tam dao': [21.4563, 105.6438],
  'nhà thờ đá tam đảo': [21.4571, 105.6432],
  'nha tho da tam dao': [21.4571, 105.6432],
  'thác bạc tam đảo': [21.4542, 105.6441],
  'thac bac tam dao': [21.4542, 105.6441],
  'đền bà chúa thượng ngàn': [21.4593, 105.6435],
  'den ba chua thuong ngan': [21.4593, 105.6435],
  'cổng trời tam đảo': [21.4578, 105.6416],
  'cong troi tam dao': [21.4578, 105.6416],
  'quán gió tam đảo': [21.4578, 105.6416],
  'quan gio tam dao': [21.4578, 105.6416],
  'thiền viện trúc lâm tây thiên': [21.4675, 105.5881],
  'thien vien truc lam tay thien': [21.4675, 105.5881],
  'tây thiên': [21.4675, 105.5881],
  'tay thien': [21.4675, 105.5881],
  'hồ xạ hương': [21.4395, 105.6022],

  // Vườn Quốc gia Ba Vì & Hà Nội
  'vườn quốc gia ba vì': [21.0811, 105.3769],
  'vuon quoc gia ba vi': [21.0811, 105.3769],
  'nhà kính xương rồng': [21.0736, 105.3672],
  'nha kinh xuong rong': [21.0736, 105.3672],
  'đồi thông cốt 400': [21.0736, 105.3672],
  'doi thong cot 400': [21.0736, 105.3672],
  'nhà thờ cổ ba vì': [21.0645, 105.3621],
  'nha tho co ba vi': [21.0645, 105.3621],
  'cốt 1100': [21.0598, 105.3638],
  'cot 1100': [21.0598, 105.3638],
  'đền thượng ba vì': [21.0581, 105.3667],
  'den thuong ba vi': [21.0581, 105.3667],
  'đỉnh tản viên': [21.0581, 105.3667],
  'dinh tan vien': [21.0581, 105.3667],
  'đền thờ bác hồ ba vì': [21.0589, 105.3586],
  'den tho bac ho ba vi': [21.0589, 105.3586],
  'đỉnh vua': [21.0589, 105.3586],
  'dinh vua': [21.0589, 105.3586],

  // Núi Hàm Lợn & Sóc Sơn
  'núi hàm lợn': [21.2981, 105.7836],
  'nui ham lon': [21.2981, 105.7836],
  'đỉnh núi hàm lợn': [21.2981, 105.7836],
  'hồ núi bàu': [21.3108, 105.7925],
  'ho nui bau': [21.3108, 105.7925],
  'hồ hàm lợn': [21.3108, 105.7925],
  'ho ham lon': [21.3108, 105.7925],
  'hồ đồng đò': [21.3094, 105.7642],
  'ho dong do': [21.3094, 105.7642],
  'đập hồ đồng đò': [21.3094, 105.7642],
  'việt phủ thành chương': [21.2889, 105.7764],
  'viet phu thanh chuong': [21.2889, 105.7764],
  'đền gióng sóc sơn': [21.2897, 105.8183],
  'den giong soc son': [21.2897, 105.8183],
  'chùa non nước': [21.2897, 105.8183],
  'chua non nuoc': [21.2897, 105.8183],

  // Sầm Sơn & Thanh Hóa
  'bãi biển sầm sơn': [19.7408, 105.9056],
  'bai bien sam son': [19.7408, 105.9056],
  'quảng trường biển sầm sơn': [19.7469, 105.9083],
  'quang truong bien sam son': [19.7469, 105.9083],
  'đền độc cước': [19.7292, 105.9001],
  'den doc cuoc': [19.7292, 105.9001],
  'hòn trống mái sầm sơn': [19.7241, 105.8938],
  'hon trong mai sam son': [19.7241, 105.8938],
  'hòn trống mái': [19.7241, 105.8938],
  'hon trong mai': [19.7241, 105.8938],
  'đền cô tiên': [19.7247, 105.8864],
  'den co tien': [19.7247, 105.8864],
  'công viên sun world sầm sơn': [19.7547, 105.8931],
  'sun world sầm sơn': [19.7547, 105.8931],
  'flc sầm sơn': [19.7611, 105.9158],
  'flc sam son': [19.7611, 105.9158],
  'chợ cột đỏ': [19.7385, 105.9012],
  'cho cot do': [19.7385, 105.9012],

  // Chùa Tam Chúc & Hà Nam
  'chùa tam chúc': [20.5786, 105.8012],
  'nhà khách thủy đình': [20.5562, 105.8115],
  'cổng tam quan nội': [20.5731, 105.8038],
  'điện tam thế': [20.5786, 105.8012],
  'vườn cột kinh': [20.5786, 105.8012],
  'chùa ngọc tam chúc': [20.5815, 105.7997],
  'chùa ngọc': [20.5815, 105.7997],
  'chùa bà đanh': [20.5594, 105.8542],
  'chùa địa tạng phi lai': [20.4911, 105.9839],
  'địa tạng phi lai tự': [20.4911, 105.9839],
  'kẽm trống': [20.4503, 105.9083],
  'đền trần thương': [20.5833, 106.0667],
  'làng vũ đại': [20.5186, 106.0522],

  // Vịnh Nha Trang & Khánh Hòa
  'bãi biển nha trang': [12.2388, 109.1967],
  'bai bien nha trang': [12.2388, 109.1967],
  'tháp trầm hương': [12.2388, 109.1967],
  'thap tram huong': [12.2388, 109.1967],
  'quảng trường 2/4': [12.2388, 109.1967],
  'quang truong 2/4': [12.2388, 109.1967],
  'bến tàu du lịch nha trang': [12.2014, 109.2147],
  'ben tau du lich nha trang': [12.2014, 109.2147],
  'cảng vĩnh trường': [12.2014, 109.2147],
  'cang vinh truong': [12.2014, 109.2147],
  'vinwonders nha trang': [12.2167, 109.2417],
  'vinpearl nha trang': [12.2167, 109.2417],
  'vinpearl harbour': [12.2167, 109.2417],
  'đảo hòn tre': [12.2167, 109.2417],
  'dao hon tre': [12.2167, 109.2417],
  'hòn tre': [12.2167, 109.2417],
  'hon tre': [12.2167, 109.2417],
  'đảo hòn mun': [12.1681, 109.3019],
  'dao hon mun': [12.1681, 109.3019],
  'hòn mun': [12.1681, 109.3019],
  'hon mun': [12.1681, 109.3019],
  'đảo hòn tằm': [12.1764, 109.2422],
  'dao hon tam': [12.1764, 109.2422],
  'hòn tằm': [12.1764, 109.2422],
  'hon tam': [12.1764, 109.2422],
  'viện hải dương học nha trang': [12.2069, 109.2147],
  'viện hải dương học': [12.2069, 109.2147],
  'vien hai duong hoc': [12.2069, 109.2147],
  'tháp bà ponagar': [12.2654, 109.1956],
  'thap ba ponagar': [12.2654, 109.1956],
  'ponagar': [12.2654, 109.1956],
  'hòn chồng nha trang': [12.2719, 109.2057],
  'hòn chồng': [12.2719, 109.2057],
  'hon chong': [12.2719, 109.2057],
  'chùa long sơn': [12.2505, 109.1802],
  'chua long son': [12.2505, 109.1802],

  // Eo Gió & Quy Nhơn, Bình Định
  'con đường đi bộ ven biển eo gió': [13.8856, 109.2942],
  'con duong di bo ven bien eo gio': [13.8856, 109.2942],
  'con đường ven biển eo gió': [13.8856, 109.2942],
  'khu du lịch eo gió': [13.8861, 109.2931],
  'khu du lich eo gio': [13.8861, 109.2931],
  'eo gió': [13.8861, 109.2931],
  'eo gio': [13.8861, 109.2931],
  'tịnh xá ngọc hoà': [13.8858, 109.2913],
  'tinh xa ngoc hoa': [13.8858, 109.2913],
  'ky co beach': [13.8542, 109.3036],
  'bãi biển kỳ co': [13.8542, 109.3036],
  'bai bien ky co': [13.8542, 109.3036],
  'kỳ co': [13.8542, 109.3036],
  'ky co': [13.8542, 109.3036],
  'flc luxury resort quy nhon': [13.8967, 109.2869],
  'flc quy nhơn': [13.8967, 109.2869],
  'flc quy nhon': [13.8967, 109.2869],
  'đồi cát phương mai': [13.8478, 109.2675],
  'doi cat phuong mai': [13.8478, 109.2675],
  'tháp đôi': [13.7914, 109.2125],
  'thap doi': [13.7914, 109.2125],
  'bãi trứng - khu du lịch ghềnh ráng': [13.7486, 109.2319],
  'bãi trứng': [13.7486, 109.2319],
  'bai trung': [13.7486, 109.2319],
  'bãi hoàng hậu': [13.7486, 109.2319],
  'ghềnh ráng': [13.7486, 109.2319],
  'ghenh rang': [13.7486, 109.2319],

  // Làng gốm Bát Tràng & Gia Lâm
  'làng gốm bát tràng': [20.9765, 105.9168],
  'lang gom bat trang': [20.9765, 105.9168],
  'trung tâm tinh hoa làng nghề việt': [20.9721, 105.9154],
  'trung tam tinh hoa lang nghe viet': [20.9721, 105.9154],
  'bảo tàng gốm bát tràng': [20.9721, 105.9154],
  'bao tang gom bat trang': [20.9721, 105.9154],
  'chợ gốm bát tràng': [20.9759, 105.9125],
  'cho gom bat trang': [20.9759, 105.9125],
  'làng cổ bát tràng': [20.9762, 105.9108],
  'lang co bat trang': [20.9762, 105.9108],
  'nhà cổ vạn vân': [20.9762, 105.9108],
  'nha co van van': [20.9762, 105.9108],
  'đình bát tràng': [20.9766, 105.9097],
  'dinh bat trang': [20.9766, 105.9097],
  'lò bầu cổ': [20.9748, 105.9136],
  'lo bau co': [20.9748, 105.9136],
  'ecopark': [20.9602, 105.9328],
  'vinhomes ocean park': [20.9935, 105.9461],

  // Mai Châu & Hòa Bình
  'bản lác': [20.6517, 105.0754],
  'ban lac': [20.6517, 105.0754],
  'bản pom coọng': [20.6545, 105.0759],
  'pom coong': [20.6545, 105.0759],
  'đèo thung khe': [20.6619, 105.1436],
  'thung khe': [20.6619, 105.1436],
  'đèo đá trắng': [20.6619, 105.1436],
  'đá trắng': [20.6619, 105.1436],
  'hang chiều': [20.6534, 105.0845],
  'hang chieu': [20.6534, 105.0845],
  'ba khan': [20.7326, 105.1118],

  // Mũi Né & Phan Thiết
  'bàu trắng': [11.0667, 108.4264],
  'bau trang': [11.0667, 108.4264],
  'đồi cát bay': [10.9486, 108.2961],
  'đồi cát đỏ': [10.9486, 108.2961],
  'suối tiên': [10.9519, 108.2575],
  'suoi tien': [10.9519, 108.2575],
  'làng chài mũi né': [10.9353, 108.2856],
  'lang chai mui ne': [10.9353, 108.2856],
  'hải đăng kê gà': [10.6975, 107.9917],
  'hai dang ke ga': [10.6975, 107.9917],
  'tháp po sah inư': [10.9358, 108.1656],
  'po sah inu': [10.9358, 108.1656],

  // Côn Đảo
  'cầu tàu 914': [8.6836, 106.6094],
  'cau tau 914': [8.6836, 106.6094],
  'nghĩa trang hàng dương': [8.6917, 106.6150],
  'hang duong': [8.6917, 106.6150],
  'mộ cô sáu': [8.6917, 106.6150],
  'bãi đầm trầu': [8.7381, 106.6214],
  'dam trau': [8.7381, 106.6214],
  'hòn bảy cạnh': [8.6681, 106.6875],
  'hon bay canh': [8.6681, 106.6875],
  'bãi nhát': [8.6453, 106.5786],
  'bai nhat': [8.6453, 106.5786],
  'chùa núi một': [8.6719, 106.5975],
  'chua nui mot': [8.6719, 106.5975],
  'nhà tù côn đảo': [8.6839, 106.6067],
  'nha tu con dao': [8.6839, 106.6067],

  // Đà Lạt
  'hồ xuân hương': [11.9366, 108.4452],
  'ho xuan huong': [11.9366, 108.4452],
  'thung lũng tình yêu': [11.9806, 108.4503],
  'thung lung tinh yeu': [11.9806, 108.4503],
  'quảng trường lâm viên': [11.9364, 108.4451],
  'quang truong lam vien': [11.9364, 108.4451],
  'chợ đà lạt': [11.9427, 108.4373],
  'cho da lat': [11.9427, 108.4373],
  'đỉnh langbiang': [12.0447, 108.4372],
  'langbiang': [12.0447, 108.4372],
  'dinh bảo đại': [11.9298, 108.4299],
  'dinh bao dai': [11.9298, 108.4299],
  'vườn hoa đà lạt': [11.9507, 108.4516],
  'vuon hoa da lat': [11.9507, 108.4516],
  'ga đà lạt': [11.9416, 108.4552],
  'ga da lat': [11.9416, 108.4552],
  'chùa linh phước': [11.9442, 108.4975],
  'chua linh phuoc': [11.9442, 108.4975],
  'thác datanla': [11.9029, 108.4485],
  'thac datanla': [11.9029, 108.4485],
  'thác prenn': [11.8767, 108.4447],
  'thac prenn': [11.8767, 108.4447],
  'hồ tuyền lâm': [11.895, 108.4344],
  'ho tuyen lam': [11.895, 108.4344],
  'đường hầm điêu khắc': [11.8844, 108.4144],
  'duong ham dieu khac': [11.8844, 108.4144],

  // Hà Nội
  'hồ gươm': [21.0287, 105.8523],
  'ho guom': [21.0287, 105.8523],
  'hồ hoàn kiếm': [21.0287, 105.8523],
  'ho hoan kiem': [21.0287, 105.8523],
  'lăng bác': [21.0369, 105.8347],
  'lang bac': [21.0369, 105.8347],
  'văn miếu': [21.0293, 105.836],
  'van mieu': [21.0293, 105.836],
  'phố cổ hà nội': [21.0345, 105.851],
  'pho co ha noi': [21.0345, 105.851],
  'hồ tây': [21.0558, 105.8202],
  'ho tay': [21.0558, 105.8202],

  // Huế & Chùa Thiên Mụ (Sông Hương)
  'bến thuyền tòa khâm': [16.4667, 107.5836],
  'ben thuyen toa kham': [16.4667, 107.5836],
  'bến tòa khâm': [16.4667, 107.5836],
  'ben toa kham': [16.4667, 107.5836],
  'tháp phước duyên': [16.4531, 107.5451],
  'thap phuoc duyen': [16.4531, 107.5451],
  'đồi hà khê': [16.4531, 107.5451],
  'doi ha khe': [16.4531, 107.5451],
  'điện đại hùng': [16.4538, 107.5446],
  'dien dai hung': [16.4538, 107.5446],
  'đậu hũ gừng': [16.4556, 107.5469],
  'bánh ướt thịt nướng kim long': [16.4569, 107.5548],
  'kim long': [16.4569, 107.5548],
  'nhà vườn an hiên': [16.4547, 107.5515],
  'nha vuon an hien': [16.4547, 107.5515],
  'văn thánh huế': [16.4519, 107.5378],
  'van thanh hue': [16.4519, 107.5378],
  'huyền không sơn thượng': [16.4549, 107.4981],
  'huyen khong son thuong': [16.4549, 107.4981],
  'điện hòn chén': [16.4162, 107.5484],
  'dien hon chen': [16.4162, 107.5484],
  'chùa từ hiếu': [16.4331, 107.5681],
  'chua tu hieu': [16.4331, 107.5681],
  'làng hương thủy xuân': [16.4342, 107.5535],
  'lang huong thuy xuan': [16.4342, 107.5535],
  'hổ quyền': [16.4479, 107.5451],
  'ho quyen': [16.4479, 107.5451],
  'làng cổ thủy biều': [16.4446, 107.5408],
  'thủy biều': [16.4446, 107.5408],
  'thuy bieu': [16.4446, 107.5408],
  'hoàng thành huế': [16.4698, 107.5784],
  'hoang thanh hue': [16.4698, 107.5784],
  'cửa ngọ môn': [16.4673, 107.5789],
  'cua ngo mon': [16.4673, 107.5789],
  'điện thái hòa': [16.4686, 107.5785],
  'thế tổ miếu': [16.4678, 107.5772],
  'cồn hến': [16.4735, 107.6032],
  'con hen': [16.4735, 107.6032],
  'cầu trường tiền': [16.4689, 107.5886],
  'cau truong tien': [16.4689, 107.5886],
  'lăng minh mạng': [16.3867, 107.5686],
  'lang minh mang': [16.3867, 107.5686],
  'lăng khải định': [16.3989, 107.5903],
  'lang khai dinh': [16.3989, 107.5903],
  'lăng tự đức': [16.4331, 107.5658],
  'lang tu duc': [16.4331, 107.5658],
  'đồi vọng cảnh': [16.4339, 107.5553],
  'doi vong canh': [16.4339, 107.5553],
  'rú chá': [16.5356, 107.6194],
  'phá tam giang': [16.5356, 107.6194],
  'cung an định': [16.4606, 107.5928],
  'quốc học huế': [16.4631, 107.5844],
  'chợ đông ba': [16.4706, 107.5906],
  'chùa thiên mụ': [16.4531, 107.5451],
  'chua thien mu': [16.4531, 107.5451],

  // Hội An & Mỹ Sơn (Quảng Nam)
  'phố cổ hội an': [15.8771, 108.3266],
  'pho co hoi an': [15.8771, 108.3266],
  'chùa cầu': [15.8771, 108.3261],
  'chua cau': [15.8771, 108.3261],
  'hội quán phúc kiến': [15.8776, 108.3292],
  'hội quán phước kiến': [15.8776, 108.3292],
  'chợ hội an': [15.8769, 108.3324],
  'cho hoi an': [15.8769, 108.3324],
  'sông hoài': [15.8762, 108.3274],
  'chợ đêm nguyễn hoàng': [15.8758, 108.3249],
  'làng gốm thanh hà': [15.8781, 108.3033],
  'thanh hà': [15.8781, 108.3033],
  'rừng dừa bảy mẫu': [15.8628, 108.3683],
  'rừng dừa cẩm thanh': [15.8628, 108.3683],
  'đảo ký ức hội an': [15.8742, 108.3358],
  'làng rau trà quế': [15.9022, 108.3422],
  'trà quế': [15.9022, 108.3422],
  'bãi biển an bàng': [15.9138, 108.3397],
  'an bàng': [15.9138, 108.3397],
  'thánh địa mỹ sơn': [15.7642, 108.1245],
  'mỹ sơn': [15.7642, 108.1245],
  'trà kiệu': [15.8142, 108.2292],
  'mã châu': [15.8394, 108.2597],
  'lò gạch cũ duy vinh': [15.8475, 108.3064],
  'bảo tàng điêu khắc chăm': [16.0606, 108.2236],

  // Tràng An – Tam Cốc (Ninh Bình)
  'cố đô hoa lư': [20.2835, 105.9085],
  'co do hoa lu': [20.2835, 105.9085],
  'phố cổ hoa lư': [20.2554, 105.9742],
  'pho co hoa lu': [20.2554, 105.9742],
  'tràng an': [20.2506, 105.9389],
  'trang an': [20.2506, 105.9389],
  'hành cung vũ lâm': [20.2372, 105.9255],
  'tam cốc': [20.2147, 105.9367],
  'tam coc': [20.2147, 105.9367],
  'đền thái vi': [20.2175, 105.9244],
  'chùa bích động': [20.2175, 105.9144],
  'hang múa': [20.2328, 105.9372],
  'hang mua': [20.2328, 105.9372],
  'chùa bái đính': [20.2725, 105.8644],
  'bai dinh': [20.2725, 105.8644],
  'thung nham': [20.2072, 105.8992],

  // Phong Nha – Kẻ Bàng (Quảng Bình)
  'động phong nha': [17.5798, 106.2831],
  'bến thuyền trung tâm': [17.5892, 106.2833],
  'sông chày': [17.5625, 106.2564],
  'hang tối': [17.5611, 106.2547],
  'hang én': [17.4417, 106.2994],
  'rào thương': [17.4581, 106.2952],
  'động thiên đường': [17.5197, 106.2244],
  'suối nước moọc': [17.5514, 106.2519],
  'chày lập': [17.5742, 106.2389],

  // Sa Pa – Lào Cai
  'sun plaza sa pa': [22.3358, 103.8419],
  'nhà thờ đá sa pa': [22.3353, 103.8422],
  'moana sapa': [22.3278, 103.8475],
  'bản cát cát': [22.3292, 103.8321],
  'thác tiên sa': [22.3264, 103.8311],
  'chợ đêm sa pa': [22.3372, 103.8442],
  'hồ mắt ngọc': [22.3372, 103.8442],
  'tàu hỏa mường hoa': [22.3348, 103.8415],
  'fansipan legend': [22.3258, 103.8161],
  'đỉnh fansipan': [22.3033, 103.775],
  'thác bạc': [22.3622, 103.7775],
  'đèo ô quy hồ': [22.3711, 103.7606],
  'thung lũng mường hoa': [22.3097, 103.8764],
  'bản lao chải': [22.3106, 103.8711],
  'bản tả van': [22.3008, 103.8906],
  'cầu mây sa pa': [22.2975, 103.8931],

  // Cát Bà & Vịnh Lan Hạ
  'bến phà cái viềng': [20.805, 106.956],
  'cáp treo phù long': [20.808, 106.952],
  'cát cò': [20.7208, 107.0544],
  'bến cái bèo': [20.7222, 107.0642],
  'làng chài cái bèo': [20.7222, 107.0642],
  'hang sáng - hang tối': [20.7931, 107.1275],
  'hang sáng – hang tối': [20.7931, 107.1275],
  'ba trái đào': [20.7519, 107.0994],
  'làng cổ việt hải': [20.7792, 107.0906],
  'vườn quốc gia cát bà': [20.7969, 106.9942],
  'đỉnh ngự lâm': [20.7985, 106.9961],
  'động trung trang': [20.7686, 107.0014],
  'hang quân y': [20.7611, 107.0114],

  // Sầm Sơn & Bờ biển Hồ Xuân Hương Sầm Sơn
  'đường ven biển hồ xuân hương': [19.7436, 105.9072],
  'duong ven bien ho xuan huong': [19.7436, 105.9072],

  // Eo Gió – Quy Nhơn bổ sung
  'cầu thị nại': [13.8092, 109.2578],
  'bến cano nhơn lý': [13.8797, 109.2908],
  'cầu gỗ hang yến': [13.8548, 109.3022],
  'rạn san hô bãi dứa': [13.8614, 109.3028],
  'đồi thi nhân': [13.7497, 109.2308],
  'chợ đầm quy nhơn': [13.7761, 109.2308],

  // Nha Trang bổ sung
  'bãi biển trần phú': [12.2388, 109.1967],
  'chợ đầm nha trang': [12.2564, 109.1919],

  // Cao Bằng bổ sung
  'làng rèn phúc sen': [22.7425, 106.4044],
  'khuổi ky': [22.8492, 106.7167],
  'ngọc côn': [22.905, 106.605],
  'phố đi bộ kim đồng': [22.6658, 106.2597],
  'chợ xanh': [22.6662, 106.2584],

  // Hạ Long bổ sung
  'trần quốc nghiễn': [20.9469, 107.0981],
  'cái dăm': [20.9589, 107.0186],
  'chợ đêm hạ long': [20.9598, 107.0242],
  'bãi cháy': [20.9542, 107.0425],
  'hòn gai': [20.9508, 107.0819],
  'chợ hạ long 1': [20.9519, 107.0789],
  'vườn nhật zen garden': [20.9619, 107.0431],

  // Phú Quốc bổ sung
  'dương đông': [10.2178, 103.9592],
  'chùa hộ quốc': [10.1292, 104.0419],
  'bãi sao': [10.0547, 104.0369],
  'dinh cậu': [10.2175, 103.9564],
  'chợ đêm phú quốc': [10.2156, 103.9586],
  'hòn móng tay': [9.9144, 104.0175],
  'hòn mây rút': [9.9089, 104.0197],
  'hòn gầm ghì': [9.9189, 104.0067],
  'hòn thơm': [9.9542, 104.0125],
  'thị trấn hoàng hôn': [10.0086, 104.0069],
  'cầu hôn': [10.0067, 104.0056],
  'kiss bridge': [10.0067, 104.0056],
  'vinpearl safari': [10.3358, 103.8906],
  'rạch vẹm': [10.3694, 103.9394],
  'grand world': [10.3264, 103.8608],

  // Côn Đảo, Mũi Né, Mai Châu, Ba Vì, Hàm Lợn, Hà Giang, Núi Bà Đen, Sầm Sơn, Bát Tràng bổ sung
  'bảo tàng côn đảo': [8.6858, 106.6083],
  'dinh chúa đảo': [8.6844, 106.6075],
  'trại phú hải': [8.6851, 106.6056],
  'miếu cậu': [8.7322, 106.6283],
  'sân bay cỏ ống': [8.7325, 106.6289],
  'chợ côn đảo': [8.6881, 106.6061],
  'trường dục thanh': [10.9231, 108.1003],
  'dinh vạn thủy tú': [10.9206, 108.1017],
  'bikini beach': [10.8475, 108.0592],
  'bãi đá ông địa': [10.9411, 108.2347],
  'cổng vqg ba vì': [21.0844, 105.3831],
  'nhà thờ cổ pháp': [21.0645, 105.3621],
  'ao vua': [21.0992, 105.3806],
  'làng văn hóa các dân tộc': [21.0414, 105.4517],
  'trang trại sữa ba vì': [21.0961, 105.4244],
  'cầu nhật tân': [21.0919, 105.8186],
  'rừng thông ven hồ': [21.3095, 105.7911],
  'bãi cắm trại dã ngoại': [21.3122, 105.7938],
  'chùa gò kén': [11.2775, 106.1222],
  'ma thiên lãnh': [11.3919, 106.1436],
  'cột mốc km 0': [22.8233, 104.9839],
  'quản bạ': [23.0631, 104.9781],
  'mèo vạc': [23.1642, 105.4094],
  'chợ phiên mai châu': [20.6601, 105.0839],
  'bãi đỗ xe bến thuyền': [20.6512, 105.0751],
  'cung đường đôi bầu trắng': [11.0592, 108.4201],
  'làng nem chua thanh hóa': [19.8055, 105.7782],
  'chợ sáng bát tràng': [20.9759, 105.9125],
  'vườn ổi găng đông dư': [20.9858, 105.9061],

  // Bà Nà Hills
  'cầu vàng': [15.9951, 107.9961],
  'cau vang': [15.9951, 107.9961],
  'golden bridge': [15.9951, 107.9961],
  'làng pháp': [15.9975, 107.9881],
  'lang phap': [15.9975, 107.9881],
  'lâu đài mặt trăng': [15.9962, 107.9855],
  'chùa linh ứng bà nà': [15.9942, 107.9936],

  // Đà Nẵng
  'cầu rồng': [16.0611, 108.2272],
  'cau rong': [16.0611, 108.2272],
  'bà nà hills': [15.9989, 107.9946],
  'ba na hills': [15.9989, 107.9946],
  'ngũ hành sơn': [16.0041, 108.2635],
  'ngu hanh son': [16.0041, 108.2635],
  'bán đảo sơn trà': [16.1158, 108.2718],
  'ban dao son tra': [16.1158, 108.2718],
  'bãi biển mỹ khê': [16.0613, 108.2464],
  'my khe': [16.0613, 108.2464],

  // Cao Bằng & Thác Bản Giốc
  'thác bản giốc': [22.8545, 106.7235],
  'thac ban gioc': [22.8545, 106.7235],
  'động ngườm ngao': [22.8415, 106.7115],
  'dong nguom ngao': [22.8415, 106.7115],
  'suối lê nin': [22.9815, 106.0125],
  'suoi le nin': [22.9815, 106.0125],
  'hang pác bó': [22.9815, 106.0125],
  'hang pac bo': [22.9815, 106.0125],
  'pác bó': [22.9815, 106.0125],
  'pac bo': [22.9815, 106.0125],
  'hồ thang hen': [22.7550, 106.3050],
  'ho thang hen': [22.7550, 106.3050],
  'núi mắt thần': [22.7660, 106.3120],
  'nui mat than': [22.7660, 106.3120],
  'núi thủng': [22.7660, 106.3120],
  'nui thung': [22.7660, 106.3120],
  'chùa phật tích trúc lâm bản giốc': [22.8580, 106.7210],
  'chua phat tich truc lam ban gioc': [22.8580, 106.7210],
  'đèo mã phục': [22.7310, 106.3520],
  'deo ma phuc': [22.7310, 106.3520],

  // Vịnh Hạ Long & Quảng Ninh
  'bảo tàng quảng ninh': [20.9505, 107.0945],
  'cung cá heo': [20.9482, 107.0988],
  'bãi biển bãi cháy': [20.9542, 107.0425],
  'cảng tàu khách quốc tế hạ long': [20.9572, 107.0515],
  'sun world hạ long': [20.9598, 107.0456],
  'đảo tuần châu': [20.9285, 106.9912],
  'cầu bãi cháy': [20.9575, 107.0735],
  'núi bài thơ': [20.9532, 107.0815],
  'đảo ti tốp': [20.8585, 107.0812],
  'hang sửng sốt': [20.8465, 107.0915],
};

export const PRIMARY_DESTINATION_COORDS: Record<string, [number, number]> = {
  'ha-long': [20.9505, 107.0734],
  'da-lat': [11.9404, 108.4583],
  'da-nang': [16.0544, 108.2022],
  'hoi-an': [15.8801, 108.338],
  'my-son': [15.7642, 108.1245],
  'ninh-binh': [20.2506, 105.9745],
  'ha-giang': [23.2351, 105.4192],
  'sa-pa': [22.3364, 103.8438],
  'phu-quoc': [10.2899, 103.984],
  'ha-noi': [21.0285, 105.8542],
  'ho-chi-minh': [10.8231, 106.6297],
  'nha-trang': [12.2388, 109.1967],
  'quy-nhon': [13.782, 109.2197],
  'hue': [16.4637, 107.5909],
  'vung-tau': [10.346, 107.0843],
  'phan-thiet': [10.9258, 108.0989],
  'cat-ba': [20.7385, 107.0545],
  'cao-bang': [22.8545, 106.7235],
  'phong-nha': [17.55, 106.28],
  'con-dao': [8.6836, 106.6094],
  'mai-chau': [20.66, 105.08],
  'nui-ba-den': [11.3739, 106.1742],
  'tam-dao': [21.4563, 105.6438],
  'ba-vi': [21.0736, 105.3672],
  'ham-lon': [21.2981, 105.7836],
  'sam-son': [19.7408, 105.9056],
  'tam-chuc': [20.5786, 105.8012],
  'bat-trang': [20.9765, 105.9168],
  'can-tho': [10.0452, 105.7469],
};

function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .trim();
}

const SORTED_KNOWN_LANDMARK_ENTRIES: ReadonlyArray<{
  rawKey: string;
  normKey: string;
  coords: [number, number];
}> = Object.entries(KNOWN_LANDMARKS)
  .map(([key, coords]) => ({
    rawKey: key.toLowerCase(),
    normKey: normalizeText(key),
    coords,
  }))
  .sort((a, b) => b.normKey.length - a.normKey.length);

const MAX_REGIONAL_LANDMARK_DISTANCE_METERS = 180_000;

function isWithinRegionOrNoRegion(
  coords: [number, number],
  regionCenter: [number, number] | null
): boolean {
  if (!regionCenter) return true;
  return (
    calculateHaversineDistance(
      coords[0],
      coords[1],
      regionCenter[0],
      regionCenter[1]
    ) <= MAX_REGIONAL_LANDMARK_DISTANCE_METERS
  );
}

function matchLandmarkFromText(
  text: string,
  destination: string | null | undefined,
  regionCenter: [number, number] | null,
  allowSpotSubstringFallback: boolean
): [number, number] | null {
  const trimmed = text.trim();
  if (!trimmed) return null;

  const lower = trimmed.toLowerCase();
  const norm = normalizeText(trimmed);

  // 1. Check longest / most specific landmark first (e.g. "phố cổ hội an" before shorter fragments)
  for (const entry of SORTED_KNOWN_LANDMARK_ENTRIES) {
    if (lower.includes(entry.rawKey) || norm.includes(entry.normKey)) {
      if (isWithinRegionOrNoRegion(entry.coords, regionCenter)) {
        return entry.coords;
      }
    }
  }

  // 2. Match curated destination spots from destination-spots.ts (longest spot name first)
  if (destination) {
    const spots = [
      ...getItinerarySpotsForDestination(destination),
      ...getExpenseSpotsForDestination(destination),
    ].sort((a, b) => b.name.length - a.name.length);

    for (const spot of spots) {
      if (spot.lat && spot.lng) {
        const sLower = spot.name.toLowerCase();
        const sNorm = normalizeText(spot.name);
        if (
          lower.includes(sLower) ||
          norm.includes(sNorm) ||
          (allowSpotSubstringFallback && norm.length >= 4 && sNorm.includes(norm))
        ) {
          return [spot.lat, spot.lng];
        }
      }
    }
  }

  return null;
}

/**
 * Lấy tọa độ trung tâm theo tên điểm đến của chuyến đi
 * Mặc định trả về Đà Lạt nếu không khớp điểm đến nào.
 */
export function getDestinationCoordinates(
  destinationName?: string | null,
  tripName?: string | null
): [number, number] {
  const combined = `${destinationName || ''} ${tripName || ''}`.trim();
  if (!combined) {
    return [11.9404, 108.4583]; // Mặc định Đà Lạt
  }

  const raw = combined.toLowerCase();
  const normalized = normalizeText(combined);

  for (const [key, coords] of Object.entries(KNOWN_DESTINATIONS)) {
    if (raw.includes(key) || normalized.includes(normalizeText(key))) {
      return coords;
    }
  }

  // Đối soát thông minh theo matchDestinationKey
  const key = matchDestinationKey(destinationName, tripName);
  if (PRIMARY_DESTINATION_COORDS[key]) {
    return PRIMARY_DESTINATION_COORDS[key];
  }

  // Tọa độ trung tâm mặc định (Đà Lạt)
  return [11.9404, 108.4583];
}

/**
 * Giải quyết tọa độ cho một điểm dừng:
 * 1. Nếu đã có sẵn latitude/longitude hoặc lat/lng thì dùng ngay.
 * 2. Đối soát strictly trên `placeName` trước (tránh `address` trùng tên khu vực gây gom sai về 1 điểm).
 * 3. Nếu `placeName` chưa khớp, kiểm tra thêm `address` khi `address` khác `destination`.
 * 4. Áp dụng kiểm tra khoảng cách vùng để tránh nhầm địa danh trùng tên khác tỉnh.
 */
export function resolveItemCoordinates(
  item: {
    latitude?: number | null;
    longitude?: number | null;
    lat?: number | null;
    lng?: number | null;
    placeName?: string;
    address?: string | null;
  },
  destination?: string | null
): [number, number] | null {
  if (item.latitude != null && item.longitude != null) {
    return [item.latitude, item.longitude];
  }
  if (item.lat != null && item.lng != null) {
    return [item.lat, item.lng];
  }

  const strictDestKey = destination ? resolveStrictDestinationKey(destination, null) : null;
  const regionCenter =
    strictDestKey && PRIMARY_DESTINATION_COORDS[strictDestKey]
      ? PRIMARY_DESTINATION_COORDS[strictDestKey]
      : null;

  const placeName = item.placeName || '';
  const nameMatch = matchLandmarkFromText(placeName, destination, regionCenter, true);
  if (nameMatch) {
    return nameMatch;
  }

  const address = (item.address || '').trim();
  if (
    address &&
    (!destination || normalizeText(address) !== normalizeText(destination))
  ) {
    return matchLandmarkFromText(address, destination, regionCenter, false);
  }

  return null;
}

/**
 * Counts rounded coordinates across a stop list so legacy template items sharing an identical
 * destination center can be re-resolved by individual landmark name.
 */
export function countSavedCoordinates<
  T extends { latitude?: number | null; longitude?: number | null },
>(items: readonly T[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const it of items) {
    if (
      typeof it.latitude === 'number' &&
      Number.isFinite(it.latitude) &&
      typeof it.longitude === 'number' &&
      Number.isFinite(it.longitude)
    ) {
      const key = `${it.latitude.toFixed(4)},${it.longitude.toFixed(4)}`;
      counts.set(key, (counts.get(key) || 0) + 1);
    }
  }
  return counts;
}

/**
 * Resolves coordinates for a single itinerary stop with self-healing when multiple stops share
 * a collapsed destination fallback coordinate.
 */
export function resolveDayStopCoordinates(
  item: {
    latitude?: number | null;
    longitude?: number | null;
    lat?: number | null;
    lng?: number | null;
    placeName?: string;
    address?: string | null;
  },
  savedCoordCounts: ReadonlyMap<string, number>,
  destinationHint?: string | null
): [number, number] | null {
  let coords = resolveItemCoordinates(item, destinationHint);
  if (
    typeof item.latitude === 'number' &&
    Number.isFinite(item.latitude) &&
    typeof item.longitude === 'number' &&
    Number.isFinite(item.longitude)
  ) {
    const key = `${item.latitude.toFixed(4)},${item.longitude.toFixed(4)}`;
    if ((savedCoordCounts.get(key) || 0) > 1) {
      const refined = resolveItemCoordinates(
        { placeName: item.placeName },
        destinationHint
      );
      if (refined) {
        coords = refined;
      }
    }
  }
  return coords;
}
