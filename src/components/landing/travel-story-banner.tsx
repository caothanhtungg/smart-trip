"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowRight, HeartHandshake } from "lucide-react";
import { scale, spring } from "@animate-ui/react/utils/motion";

export function TravelStoryBanner() {
  return (
    <section className="w-full py-12 lg:py-16 bg-transparent relative overflow-x-clip">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="relative rounded-[32px] overflow-hidden min-h-[420px] sm:min-h-[460px] flex items-center p-6 sm:p-12 lg:p-16 border border-white/25 dark:border-white/10 shadow-[0_24px_60px_rgba(24,78,119,0.16)] dark:shadow-[0_24px_60px_rgba(0,0,0,0.6)] group">
          {/* Background Cinematic Visual */}
          <Image
            src="/images/destinations/ba-vi/rung-thong-cot-400-cover.jpg"
            alt="Rừng thông và ánh hoàng hôn rực rỡ"
            fill
            sizes="(max-width: 1200px) 100vw, 1200px"
            className="object-cover object-center [@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-105 transition-transform duration-1000 ease-out"
          />

          {/* Deep Cinematic Overlay Scrim */}
          <div className="absolute inset-0 bg-gradient-to-r from-yale-blue/95 via-yale-blue/75 to-transparent dark:from-[#070C18]/95 dark:via-[#070C18]/80 dark:to-transparent" />

          {/* Atmospheric Glow */}
          <div className="absolute -top-24 -left-24 w-96 h-96 bg-lime-cream/20 rounded-full blur-3xl pointer-events-none" />

          {/* Banner Content (Editorial, concise) */}
          <div className="relative z-10 max-w-xl text-white">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-sky-300 mb-3">
              Chuyến đi không khoảng cách
            </p>

            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white tracking-tight leading-[1.18]">
              Chuyến đi tuyệt vời nhất là chuyến đi có nhau.
            </h2>

            <p className="mt-4 text-base sm:text-lg text-white/85 leading-relaxed font-normal">
              Đừng để chuyện tính toán tiền bạc làm vơi bớt niềm vui. Smart Trip tự động chốt sổ, đối soát công nợ và tạo mã VietQR Napas 24/7 để bạn toàn tâm tận hưởng từng khoảnh khắc.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <motion.div whileTap={{ scale: scale.press }} transition={spring.press}>
                <Link
                  href="/login"
                  className="h-12 px-6 rounded-full bg-white hover:bg-slate-100 text-slate-900 font-semibold text-sm flex items-center gap-2.5 shadow-lg transition-colors cursor-pointer group/btn focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <span>Bắt đầu chuyến đi ngay</span>
                  <ArrowRight className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform" aria-hidden="true" />
                </Link>
              </motion.div>

              <div className="flex items-center gap-2 text-xs text-white/80 font-medium">
                <HeartHandshake className="w-4 h-4 text-sky-300 shrink-0" aria-hidden="true" />
                <span>Miễn phí sử dụng • Không cần tải app</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

