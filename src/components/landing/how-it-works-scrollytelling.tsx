"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  QrCode,
  Receipt,
  UserPlus,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import {
  blur,
  ReducedMotionConfig,
  spring,
  transition,
  useShouldReduceMotion,
  useTempoTransition,
} from "@animate-ui/react/utils/motion";
import { MobileCardRail } from "@/components/landing/mobile-card-rail";

interface WorkflowStep {
  num: string;
  title: string;
  desc: string;
  tag: string;
  icon: React.ElementType;
  imageUrl: string;
  imageAlt: string;
  locationLabel: string;
  mockupTitle: string;
  mockupBadge: string;
  mockupLines: { label: string; value: string; highlight?: boolean }[];
}

const WORKFLOW_STEPS: WorkflowStep[] = [
  {
    num: "01",
    title: "Lập nhóm & mời bạn",
    desc: "Tạo chuyến đi trong 30 giây, gửi link hoặc mã QR mời bạn bè. Thành viên chưa có tài khoản vẫn tham gia chia tiền bình thường.",
    tag: "Link & Mã mời tức thì",
    icon: UserPlus,
    imageUrl: "/images/destinations/da-lat/quang-truong-lam-vien-cover.jpg",
    imageAlt: "Nhóm bạn chuẩn bị chuyến đi Đà Lạt",
    locationLabel: "Đà Lạt • 4 thành viên",
    mockupTitle: "Danh sách thành viên",
    mockupBadge: "Mã mời ST-8421",
    mockupLines: [
      { label: "Cao Tùng (Trưởng nhóm)", value: "Đã tham gia", highlight: true },
      { label: "Phương Lan", value: "Đã tham gia", highlight: true },
      { label: "Minh Anh", value: "Chưa có tài khoản" },
    ],
  },
  {
    num: "02",
    title: "Lên lịch trình ngày",
    desc: "Sắp xếp thứ tự các điểm đến sáng, trưa, tối hợp lý kèm gợi ý thời tiết và tối ưu lộ trình di chuyển.",
    tag: "Lộ trình & Thời tiết",
    icon: Calendar,
    imageUrl: "/images/destinations/sa-pa/fansipan-cover.jpg",
    imageAlt: "Lịch trình khám phá Sa Pa theo khung giờ",
    locationLabel: "Sa Pa • Ngày 1 / 3",
    mockupTitle: "Lịch trình Ngày 1",
    mockupBadge: "Open-Meteo 19°C",
    mockupLines: [
      { label: "08:30 Đồi chè & Fansipan", value: "Đã chốt" },
      { label: "12:00 Lẩu cá hồi bản địa", value: "Đã chốt" },
      { label: "16:30 Cà phê ngắm mây", value: "Sắp tới", highlight: true },
    ],
  },
  {
    num: "03",
    title: "Ghi chi tiêu & hóa đơn",
    desc: "Đính kèm ảnh hóa đơn gốc, nhập khoản chi và linh hoạt chọn chia đều hoặc chia đích danh từng món ăn cho người tham gia.",
    tag: "Chia đều hoặc chia món",
    icon: Receipt,
    imageUrl: "/images/destinations/hoi-an/song-hoai-hoa-dang-cover.jpg",
    imageAlt: "Ghi nhận hóa đơn ăn uống tối tại Hội An",
    locationLabel: "Hội An • Khoản chi ăn uống",
    mockupTitle: "Hóa đơn Bữa tối sông Hoài",
    mockupBadge: "Chia theo món",
    mockupLines: [
      { label: "Cao lầu & Mì Quảng (4/4)", value: "480.000 ₫" },
      { label: "Đồ uống riêng (2/4)", value: "140.000 ₫" },
      { label: "Ảnh hóa đơn gốc JPEG", value: "Đã đính kèm", highlight: true },
    ],
  },
  {
    num: "04",
    title: "Chốt sổ & VietQR",
    desc: "Hệ thống rút gọn số giao dịch chéo, tạo mã VietQR Napas 24/7 khớp từng đồng để tất toán nhanh chóng ngay sau chuyến đi.",
    tag: "VietQR chuẩn EMVCo",
    icon: QrCode,
    imageUrl: "/images/destinations/phu-quoc/sunset-town-cau-hon-cover.jpg",
    imageAlt: "Hoàn tất chuyển khoản tất toán cuối chuyến đi Phú Quốc",
    locationLabel: "Phú Quốc • Đang thanh toán",
    mockupTitle: "Đề xuất tất toán tối ưu",
    mockupBadge: "VietQR Napas 24/7",
    mockupLines: [
      { label: "Tùng → Lan", value: "450.000 ₫", highlight: true },
      { label: "Minh → Lan", value: "350.000 ₫", highlight: true },
      { label: "Tổng ròng sau rút gọn", value: "Khớp từng đồng" },
    ],
  },
];

function StepMockupCard({ step }: { step: WorkflowStep }) {
  return (
    <div className="bg-white/95 dark:bg-[#141C2E]/95 backdrop-blur-md border border-white/80 dark:border-[#24314A] rounded-2xl p-4 sm:p-5 shadow-[0_16px_40px_rgba(15,23,42,0.18)] space-y-3">
      <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-border-hairline dark:border-[#24314A]">
        <span className="text-xs sm:text-sm font-bold text-yale-blue dark:text-white truncate">
          {step.mockupTitle}
        </span>
        <span className="px-2 py-0.5 rounded-full bg-cerulean/10 dark:bg-sky-500/20 text-cerulean dark:text-sky-300 text-[11px] font-semibold shrink-0">
          {step.mockupBadge}
        </span>
      </div>
      <div className="space-y-1.5">
        {step.mockupLines.map((row) => (
          <div
            key={row.label}
            className="flex items-center justify-between gap-3 text-xs"
          >
            <span className="text-text-muted dark:text-slate-300 truncate">{row.label}</span>
            <span
              className={`font-semibold tabular-nums shrink-0 ${
                row.highlight
                  ? "text-functional-positive dark:text-emerald-400"
                  : "text-yale-blue dark:text-slate-100"
              }`}
            >
              {row.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function HowItWorksScrollytellingInner() {
  const [activeStep, setActiveStep] = React.useState(0);
  const stageRefs = React.useRef<(HTMLDivElement | null)[]>([]);
  const reduceMotion = useShouldReduceMotion();
  const selectionTransition = useTempoTransition(spring.selection);
  const panelInTransition = useTempoTransition(transition.panelIn);

  React.useEffect(() => {
    if (typeof window === "undefined" || !("IntersectionObserver" in window)) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const idx = Number(entry.target.getAttribute("data-step-index"));
            if (!Number.isNaN(idx)) {
              setActiveStep(idx);
            }
          }
        }
      },
      {
        rootMargin: "-35% 0px -45% 0px",
        threshold: 0.1,
      }
    );

    stageRefs.current.forEach((el) => {
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  const handleSelectStep = (idx: number) => {
    setActiveStep(idx);
    const target = stageRefs.current[idx];
    if (target) {
      target.scrollIntoView({
        behavior: reduceMotion ? "auto" : "smooth",
        block: "center",
      });
    }
  };

  const current = WORKFLOW_STEPS[activeStep] ?? WORKFLOW_STEPS[0];
  const CurrentIcon = current.icon;

  return (
    <section
      id="cach-hoat-dong"
      className="w-full py-20 lg:py-28 bg-white/55 dark:bg-[#0A0F1D]/55 border-b border-border-hairline dark:border-[#1E2A42] scroll-mt-20 overflow-x-clip"
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        {/* Clean Editorial Section Header */}
        <motion.div
          initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={panelInTransition}
          className="text-center max-w-2xl mx-auto flex flex-col items-center mb-14 lg:mb-20"
        >
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-cerulean dark:text-sky-400">
            Quy trình tinh giản
          </p>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-yale-blue dark:text-white tracking-tight mt-3 leading-[1.18]">
            4 bước cho một chuyến đi thảnh thơi
          </h2>
          <p className="text-base sm:text-lg text-text-muted dark:text-slate-300 mt-3 leading-relaxed">
            Chỉ mất chưa đầy 2 phút để khởi tạo và đồng bộ chi tiêu cùng bạn bè.
          </p>
        </motion.div>

        {/* Desktop Layout: Left Sticky Narrative + Right Visual Stages */}
        <div className="hidden lg:grid lg:grid-cols-12 gap-12 items-start">
          {/* Left Sticky Narrative */}
          <div className="lg:col-span-5 lg:sticky lg:top-28 space-y-7 pt-2">
            {/* Interactive Step Index Bar */}
            <div
              className="inline-flex items-center gap-1.5 p-1 rounded-full bg-white dark:bg-[#141C2E] border border-border-hairline dark:border-[#24314A]"
              role="group"
              aria-label="Chọn bước trong quy trình"
            >
              {WORKFLOW_STEPS.map((step, idx) => {
                const isActive = activeStep === idx;
                return (
                  <button
                    key={step.num}
                    type="button"
                    onClick={() => handleSelectStep(idx)}
                    aria-pressed={isActive}
                    className={`relative px-3.5 py-1.5 rounded-full text-xs font-bold tabular-nums cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cerulean ${
                      isActive
                        ? "text-white dark:text-slate-950"
                        : "text-text-muted dark:text-slate-400 hover:text-yale-blue dark:hover:text-white"
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="how-it-works-step-pill"
                        transition={selectionTransition}
                        className="absolute inset-0 rounded-full bg-cerulean dark:bg-sky-400"
                      />
                    )}
                    <span className="relative z-10">{step.num}</span>
                  </button>
                );
              })}
            </div>

            {/* Active Step Narrative Panel */}
            <div className="relative min-h-[260px]">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.div
                  key={current.num}
                  initial={
                    reduceMotion
                      ? { opacity: 0, filter: blur.panel }
                      : { opacity: 0, y: 10, filter: blur.panel }
                  }
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  exit={
                    reduceMotion
                      ? { opacity: 0, filter: blur.panel }
                      : { opacity: 0, y: -10, filter: blur.panel }
                  }
                  transition={panelInTransition}
                  className="space-y-4"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-bold uppercase tracking-[0.2em] text-cerulean dark:text-sky-400">
                      Bước {current.num} / 04
                    </span>
                    <span className="h-px flex-1 bg-border-hairline dark:bg-[#24314A]" />
                  </div>

                  <h3 className="text-3xl font-bold text-yale-blue dark:text-white tracking-tight leading-tight">
                    {current.title}
                  </h3>

                  <p className="text-base text-text-muted dark:text-slate-300 leading-relaxed">
                    {current.desc}
                  </p>

                  <div className="pt-2 flex items-center gap-2 text-xs font-semibold text-yale-blue dark:text-sky-300">
                    <CurrentIcon className="w-4 h-4 text-cerulean dark:text-sky-400" aria-hidden="true" />
                    <span>{current.tag}</span>
                  </div>

                  <div className="pt-3">
                    <Link
                      href="/login"
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-yale-blue hover:bg-baltic-blue dark:bg-sky-400 dark:hover:bg-sky-300 text-white dark:text-slate-950 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cerulean group"
                    >
                      <span>Bắt đầu ngay</span>
                      <ArrowRight
                        className="w-4 h-4 group-hover:translate-x-0.5 transition-transform"
                        aria-hidden="true"
                      />
                    </Link>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          {/* Right Scrolling Visual Stages */}
          <div className="lg:col-span-7 space-y-10">
            {WORKFLOW_STEPS.map((step, idx) => {
              const isSelected = activeStep === idx;
              return (
                <div
                  key={step.num}
                  ref={(el) => {
                    stageRefs.current[idx] = el;
                  }}
                  data-step-index={idx}
                  className={`relative rounded-[28px] overflow-hidden border transition-[border-color,box-shadow] duration-300 ${
                    isSelected
                      ? "border-cerulean/50 dark:border-sky-400/50 shadow-[0_20px_50px_rgba(24,78,119,0.12)] dark:shadow-none"
                      : "border-border-hairline dark:border-[#24314A]"
                  }`}
                >
                  <div className="relative aspect-[16/10] w-full bg-slate-900">
                    <Image
                      src={step.imageUrl}
                      alt={step.imageAlt}
                      fill
                      sizes="(max-width: 1200px) 60vw, 680px"
                      className="object-cover object-center"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-black/10" />

                    {/* Minimal Step Overlay Pill */}
                    <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
                      <span className="px-3 py-1 rounded-full bg-black/50 backdrop-blur-md text-white text-xs font-semibold">
                        Bước {step.num} • {step.locationLabel}
                      </span>
                      <CheckCircle2
                        className={`w-5 h-5 transition-opacity ${
                          isSelected ? "text-lime-cream dark:text-sky-300 opacity-100" : "text-white/50 opacity-70"
                        }`}
                        aria-hidden="true"
                      />
                    </div>

                    {/* Layered Smart Trip UI Mockup */}
                    <div className="absolute bottom-4 left-4 right-4 sm:left-auto sm:right-5 sm:bottom-5 sm:w-[330px]">
                      <StepMockupCard step={step} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Mobile & Tablet (< lg): Compact Horizontal Card Rail */}
        <div className="lg:hidden">
          <MobileCardRail
            breakpoint="lg"
            gridClassName="lg:grid lg:grid-cols-4 lg:gap-6"
            ariaLabel="Quy trình 4 bước Smart Trip"
          >
            {WORKFLOW_STEPS.map((step) => {
              const StepIcon = step.icon;
              return (
                <article
                  key={step.num}
                  className="w-[85vw] max-w-[340px] shrink-0 snap-center rounded-[24px] bg-white dark:bg-[#141C2E] border border-border-hairline dark:border-[#24314A] overflow-hidden flex flex-col justify-between"
                >
                  <div className="relative aspect-[16/10] w-full bg-slate-900">
                    <Image
                      src={step.imageUrl}
                      alt={step.imageAlt}
                      fill
                      sizes="340px"
                      className="object-cover object-center"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent" />
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-black/50 backdrop-blur-md text-white text-[11px] font-semibold">
                      Bước {step.num} • {step.locationLabel}
                    </span>
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div>
                      <h3 className="text-lg font-bold text-yale-blue dark:text-white tracking-tight">
                        {step.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-text-muted dark:text-slate-300 mt-1.5 leading-relaxed">
                        {step.desc}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-border-hairline dark:border-[#24314A] flex items-center gap-2 text-xs font-semibold text-cerulean dark:text-sky-400">
                      <StepIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{step.tag}</span>
                    </div>
                  </div>
                </article>
              );
            })}
          </MobileCardRail>
        </div>
      </div>
    </section>
  );
}

export function HowItWorksScrollytelling() {
  return (
    <ReducedMotionConfig>
      <HowItWorksScrollytellingInner />
    </ReducedMotionConfig>
  );
}
