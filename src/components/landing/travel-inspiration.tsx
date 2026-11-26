"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import {
  spring,
  transition,
  ReducedMotionConfig,
  useShouldReduceMotion,
  useTempoTransition,
} from "@animate-ui/react/utils/motion";
import {
  MapPin,
  ArrowRight,
} from "lucide-react";
import { MobileCardRail } from "@/components/landing/mobile-card-rail";

type CategoryFilter = "all" | "mountain" | "beach" | "heritage";

interface InspirationDestination {
  id: string;
  name: string;
  province: string;
  category: "mountain" | "beach" | "heritage";
  imageUrl: string;
  tag: string;
  duration: string;
  budget: string;
  bestTime: string;
  description: string;
}

const DESTINATIONS: InspirationDestination[] = [
  {
    id: "da-lat",
    name: "Đà Lạt ngàn hoa",
    province: "Lâm Đồng",
    category: "mountain",
    imageUrl: "/images/destinations/da-lat/quang-truong-lam-vien-cover.jpg",
    tag: "Khí hậu se lạnh",
    duration: "3N2Đ",
    budget: "1.800.000₫ - 3.200.000₫",
    bestTime: "Tháng 10 - Tháng 4",
    description: "Đồi thông bạt ngàn, sương mờ buổi sớm và những quán cà phê săn mây chill hết nấc.",
  },
  {
    id: "sa-pa",
    name: "Sa Pa & Fansipan",
    province: "Lào Cai",
    category: "mountain",
    imageUrl: "/images/destinations/sa-pa/fansipan-cover.jpg",
    tag: "Nóc nhà Đông Dương",
    duration: "4N3Đ",
    budget: "2.500.000₫ - 4.200.000₫",
    bestTime: "Tháng 9 - Tháng 3",
    description: "Chinh phục đỉnh 3.143m ngắm trọn biển mây bồng bềnh và bản làng thơ mộng.",
  },
  {
    id: "ha-long",
    name: "Vịnh Hạ Long",
    province: "Quảng Ninh",
    category: "beach",
    imageUrl: "/images/destinations/ha-long/vinh-ha-long-cover.jpg",
    tag: "Kỳ quan thế giới",
    duration: "2N1Đ",
    budget: "2.000.000₫ - 4.500.000₫",
    bestTime: "Tháng 4 - Tháng 10",
    description: "Du thuyền giữa hàng nghìn đảo đá vôi kỳ vĩ và chèo kayak qua hang động ngọc bích.",
  },
  {
    id: "hoi-an",
    name: "Phố cổ Hội An",
    province: "Quảng Nam",
    category: "heritage",
    imageUrl: "/images/destinations/hoi-an/song-hoai-hoa-dang-cover.jpg",
    tag: "Di sản UNESCO",
    duration: "3N2Đ",
    budget: "1.500.000₫ - 3.000.000₫",
    bestTime: "Tháng 2 - Tháng 7",
    description: "Đô thị cổ rực rỡ sắc màu hoa đăng bên dòng sông Hoài thơ mộng và ẩm thực đậm đà.",
  },
  {
    id: "ha-giang",
    name: "Hà Giang hùng vĩ",
    province: "Hà Giang",
    category: "mountain",
    imageUrl: "/images/destinations/ha-giang/song-nho-que-tu-san.jpg",
    tag: "Cung đèo huyền thoại",
    duration: "3N2Đ",
    budget: "2.200.000₫ - 3.800.000₫",
    bestTime: "Tháng 9 - Tháng 12",
    description: "Chinh phục đèo Mã Pí Lèng hiểm trở, du ngoạn sông Nho Quế và mùa hoa tam giác mạch.",
  },
  {
    id: "phu-quoc",
    name: "Đảo ngọc Phú Quốc",
    province: "Kiên Giang",
    category: "beach",
    imageUrl: "/images/destinations/phu-quoc/sunset-town-cau-hon-cover.jpg",
    tag: "Thiên đường biển đảo",
    duration: "3N2Đ",
    budget: "3.500.000₫ - 6.000.000₫",
    bestTime: "Tháng 11 - Tháng 4",
    description: "Bãi cát trắng mịn Bãi Sao, lặn ngắm rạn san hô Nam Đảo và hoàng hôn Sunset Sanato.",
  },
  {
    id: "nha-trang",
    name: "Nha Trang biển ngọc",
    province: "Khánh Hòa",
    category: "beach",
    imageUrl: "/images/destinations/nha-trang/bai-bien-nha-trang-cover.jpg",
    tag: "Vịnh biển thiên đường",
    duration: "4N3Đ",
    budget: "2.800.000₫ - 5.500.000₫",
    bestTime: "Tháng 1 - Tháng 8",
    description: "Vịnh biển xanh cát trắng, lặn ngắm san hô Hòn Mun, cáp treo VinWonders vượt biển và tắm bùn khoáng thư giãn.",
  },
  {
    id: "sam-son",
    name: "Sầm Sơn biển xanh",
    province: "Thanh Hóa",
    category: "beach",
    imageUrl: "/images/destinations/sam-son/bai-bien-sam-son-cover.jpg",
    tag: "Sôi động hè về",
    duration: "2N1Đ",
    budget: "1.200.000₫ - 2.500.000₫",
    bestTime: "Tháng 4 - Tháng 9",
    description: "Bãi biển thoai thoải trải dài, đền Độc Cước linh thiêng, hòn Trống Mái huyền thoại và quảng trường biển sôi động.",
  },
  {
    id: "tam-chuc",
    name: "Quần thể Tam Chúc",
    province: "Hà Nam",
    category: "heritage",
    imageUrl: "/images/destinations/tam-chuc/chua-tam-chuc-cover.jpg",
    tag: "Chốn thiền thanh tịnh",
    duration: "1N - Trong ngày",
    budget: "600.000₫ - 1.200.000₫",
    bestTime: "Quanh năm • Đẹp nhất mùa thu",
    description: "Ngôi chùa tựa lưng vào núi Thất Tinh nhìn ra hồ Lục Nhạc, Vườn Cột Kinh trầm mặc và hoàng hôn thủy đình tuyệt mỹ.",
  },
];

const CATEGORIES: { id: CategoryFilter; label: string }[] = [
  { id: "all", label: "Tất cả điểm đến" },
  { id: "mountain", label: "Săn mây & Núi rừng" },
  { id: "beach", label: "Biển đảo ngọc" },
  { id: "heritage", label: "Di sản & Cổ kính" },
];

function TravelInspirationInner() {
  const [activeTab, setActiveTab] = React.useState<CategoryFilter>("all");
  const reduceMotion = useShouldReduceMotion();
  const selectionTransition = useTempoTransition(spring.selection);
  const fadeTransition = useTempoTransition(transition.fade);

  const filtered = React.useMemo(() => {
    if (activeTab === "all") return DESTINATIONS;
    return DESTINATIONS.filter((d) => d.category === activeTab);
  }, [activeTab]);

  return (
    <section className="w-full py-20 lg:py-28 bg-bg-canvas/55 dark:bg-[#0B1120]/55 relative overflow-x-clip">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        {/* Section Header (Editorial Style) */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
          <div className="max-w-xl lg:max-w-[440px] xl:max-w-[500px]">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-cerulean dark:text-sky-400 mb-3">
              Cảm hứng du lịch
            </p>
            <h2 className="text-3xl sm:text-4xl lg:text-[2.65rem] font-bold text-yale-blue dark:text-white tracking-tight leading-[1.15]">
              Những cung đường đáng đi nhất cùng bạn bè
            </h2>
            <p className="text-sm sm:text-base text-text-muted dark:text-slate-400 mt-3 leading-relaxed">
              Khám phá cảnh sắc Việt Nam. Chọn một điểm đến để lập lịch trình và chia tiền sòng phẳng ngay.
            </p>
          </div>

          {/* Gliding Filter Pills */}
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar max-w-full lg:shrink-0 bg-white dark:bg-[#141C2E] p-1 rounded-full border border-border-hairline dark:border-[#24314A] relative z-10">
            {CATEGORIES.map((cat) => {
              const isActive = cat.id === activeTab;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveTab(cat.id)}
                  aria-pressed={isActive}
                  className={`relative px-3 py-1.5 rounded-full text-xs sm:text-[13px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cerulean ${
                    isActive
                      ? "text-white"
                      : "text-text-muted dark:text-slate-400 hover:text-yale-blue dark:hover:text-white"
                  }`}
                >
                  {isActive && (
                    <motion.div
                      layoutId="inspiration-filter-pill"
                      className="absolute inset-0 bg-cerulean dark:bg-sky-600 rounded-full"
                      transition={selectionTransition}
                    />
                  )}
                  <span className="relative z-10">{cat.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Visual Travel Cards: Horizontal Rail on Mobile, Clean Grid on Desktop */}
        <MobileCardRail
          breakpoint="md"
          resetKey={activeTab}
          itemCount={filtered.length}
          gridClassName="md:grid md:grid-cols-2 lg:grid-cols-3 md:gap-7"
          ariaLabel="Điểm đến nổi bật"
        >
          <AnimatePresence mode="popLayout" initial={false}>
            {filtered.map((item) => (
              <motion.div
                key={item.id}
                layout={reduceMotion ? false : "position"}
                initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
                transition={fadeTransition}
                className="w-[84vw] max-w-[330px] shrink-0 snap-center md:w-auto md:max-w-none md:shrink group rounded-2xl overflow-hidden bg-white dark:bg-[#141C2E] border border-border-hairline dark:border-[#24314A] [@media(hover:hover)_and_(pointer:fine)]:hover:-translate-y-0.5 [@media(hover:hover)_and_(pointer:fine)]:hover:shadow-[0_18px_40px_rgba(24,78,119,0.1)] dark:[@media(hover:hover)_and_(pointer:fine)]:hover:border-sky-500/40 transition-[transform,box-shadow,border-color] duration-200 flex flex-col justify-between"
              >
                {/* Clean Photo Stage (single subtle metadata pill, unobstructed photography) */}
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-800">
                  <Image
                    src={item.imageUrl}
                    alt={item.name}
                    fill
                    sizes="(max-width: 768px) 84vw, (max-width: 1200px) 50vw, 33vw"
                    className="object-cover object-center [@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-105 transition-transform duration-700 ease-out"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />

                  <div className="absolute top-3 left-3 z-10 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/45 backdrop-blur-md text-white text-[11px] font-medium">
                    <MapPin className="w-3 h-3 text-sky-200 dark:text-sky-300 shrink-0" aria-hidden="true" />
                    <span>
                      {item.province} • {item.duration}
                    </span>
                  </div>
                </div>

                {/* Content Body */}
                <div className="p-5 sm:p-6 flex flex-col flex-1 justify-between">
                  <div>
                    <h3 className="text-lg sm:text-xl font-bold text-yale-blue dark:text-white group-hover:text-cerulean dark:group-hover:text-sky-400 transition-colors">
                      {item.name}
                    </h3>
                    <p className="text-xs sm:text-sm text-text-muted dark:text-slate-400 mt-1.5 line-clamp-2 leading-relaxed">
                      {item.description}
                    </p>
                  </div>

                  {/* Meta metrics & Quick Action */}
                  <div className="mt-5 pt-4 border-t border-border-hairline dark:border-[#24314A] flex items-center justify-between gap-2">
                    <div className="text-[11px] text-text-muted dark:text-slate-400">
                      <div className="font-semibold text-yale-blue dark:text-slate-200">
                        {item.budget}
                      </div>
                      <div>{item.bestTime}</div>
                    </div>

                    <Link
                      href={`/trips/new?destination=${encodeURIComponent(item.name)}`}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-full bg-cerulean/10 hover:bg-cerulean text-yale-blue hover:text-white dark:bg-sky-500/15 dark:hover:bg-sky-500 dark:text-sky-300 dark:hover:text-slate-950 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cerulean group/btn shrink-0"
                    >
                      <span>Lên lịch</span>
                      <ArrowRight className="w-3 h-3 group-hover/btn:translate-x-0.5 transition-transform" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </MobileCardRail>

        {/* View All Guides Link Bar */}
        <div className="mt-12 text-center">
          <Link
            href="/guides"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white dark:bg-[#141C2E] border border-border-hairline dark:border-[#24314A] text-sm font-semibold text-yale-blue dark:text-white hover:bg-hover-row dark:hover:bg-[#1E2A42] transition-[background-color,border-color] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cerulean group"
          >
            <span>Khám phá cẩm nang du lịch Việt Nam</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform text-cerulean dark:text-sky-400" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}

export function TravelInspiration() {
  return (
    <ReducedMotionConfig>
      <TravelInspirationInner />
    </ReducedMotionConfig>
  );
}
