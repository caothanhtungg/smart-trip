"use client";

import * as React from "react";
import { motion } from "motion/react";
import { ReducedMotionConfig, transition, useShouldReduceMotion, useTempoTransition } from "@animate-ui/react/utils/motion";
import {
  MapPin,
  Users,
  Receipt,
  QrCode,
} from "lucide-react";
import { MobileCardRail } from "@/components/landing/mobile-card-rail";

const PREP_ITEMS = [
  {
    icon: MapPin,
    title: "1. Lên lịch trình",
    desc: "Sắp xếp thứ tự các điểm check-in sáng, trưa, tối logic và mượt mà.",
    color: "text-cerulean dark:text-sky-400",
    bg: "bg-cerulean/10 dark:bg-sky-500/15",
  },
  {
    icon: Users,
    title: "2. Mời nhóm bạn",
    desc: "Tham gia tức thì qua link hoặc quét mã mời, không bắt buộc tải app.",
    color: "text-functional-positive dark:text-emerald-400",
    bg: "bg-emerald-500/10 dark:bg-emerald-950/40",
  },
  {
    icon: Receipt,
    title: "3. Ghi chi tiêu & hóa đơn",
    desc: "Lưu trữ ảnh hóa đơn gốc, linh hoạt chia đều hoặc chia theo từng món.",
    color: "text-yale-blue dark:text-teal-300",
    bg: "bg-lime-cream/60 dark:bg-teal-950/50",
  },
  {
    icon: QrCode,
    title: "4. Chốt sổ & VietQR",
    desc: "Tự động rút gọn nợ chéo, chuyển khoản tất toán tức thì bằng Napas 24/7.",
    color: "text-cerulean dark:text-sky-400",
    bg: "bg-cerulean/10 dark:bg-sky-500/15",
  },
];

function TravelPrepStripInner() {
  const reduceMotion = useShouldReduceMotion();
  const panelInTransition = useTempoTransition(transition.panelIn);

  return (
    <section className="w-full py-16 lg:py-20 bg-white/50 dark:bg-[#0A0F1D]/60 border-y border-border-hairline dark:border-[#1E2A42]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        {/* Clean Editorial Header */}
        <div className="text-center max-w-xl mx-auto mb-12">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-cerulean dark:text-sky-400 mb-3">
            Trải nghiệm du lịch tinh gọn
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold text-yale-blue dark:text-white tracking-tight">
            Chuẩn bị cho chuyến đi của bạn
          </h2>
          <p className="text-sm sm:text-base text-text-muted dark:text-slate-400 mt-2.5 leading-relaxed">
            Mọi công cụ cần thiết để tổ chức chuyến đi nhóm hoàn hảo, không còn lo nghĩ tính toán.
          </p>
        </div>

        {/* 4 Icon Pillars: Horizontal Scroll Rail on Mobile, Clean Grid on Desktop */}
        <MobileCardRail
          breakpoint="md"
          gridClassName="md:grid md:grid-cols-2 lg:grid-cols-4 md:gap-6"
          ariaLabel="Chuẩn bị cho chuyến đi"
        >
          {PREP_ITEMS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={idx}
                initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-30px" }}
                transition={{ ...panelInTransition, delay: reduceMotion ? 0 : idx * 0.06 }}
                className="w-[82vw] max-w-[310px] shrink-0 snap-center md:w-auto md:max-w-none md:shrink flex flex-col items-start p-6 rounded-2xl bg-white dark:bg-[#141C2E] border border-border-hairline dark:border-[#24314A] [@media(hover:hover)_and_(pointer:fine)]:hover:-translate-y-0.5 [@media(hover:hover)_and_(pointer:fine)]:hover:border-cerulean/40 [@media(hover:hover)_and_(pointer:fine)]:hover:shadow-[0_12px_30px_rgba(24,78,119,0.06)] dark:[@media(hover:hover)_and_(pointer:fine)]:hover:border-sky-500/40 transition-[transform,box-shadow,border-color] duration-200 group"
              >
                <div
                  className={`w-11 h-11 rounded-xl ${item.bg} ${item.color} flex items-center justify-center mb-4`}
                >
                  <Icon className="w-5 h-5 stroke-[2]" aria-hidden="true" />
                </div>

                <h3 className="text-base font-bold text-yale-blue dark:text-white tracking-tight mb-1.5">
                  {item.title}
                </h3>

                <p className="text-xs sm:text-sm text-text-muted dark:text-slate-400 leading-relaxed">
                  {item.desc}
                </p>
              </motion.div>
            );
          })}
        </MobileCardRail>
      </div>
    </section>
  );
}

export function TravelPrepStrip() {
  return (
    <ReducedMotionConfig>
      <TravelPrepStripInner />
    </ReducedMotionConfig>
  );
}
