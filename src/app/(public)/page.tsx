"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { motion } from "motion/react";
import { spring, scale, ReducedMotionConfig } from "@animate-ui/react/utils/motion";
import { Magnetic } from "@animate-ui/react/primitives/effects/magnetic";
import { LandingHeader } from "@/components/landing/landing-header";
import { LandingFooter } from "@/components/landing/landing-footer";
import { LandingMarquee } from "@/components/landing/landing-marquee";
import { BentoFeatures } from "@/components/landing/bento-features";
import { TripScenarios } from "@/components/landing/trip-scenarios";
import { LandingFAQ } from "@/components/landing/landing-faq";
import { LandingCtaBanner } from "@/components/landing/landing-cta-banner";
import { TravelInspiration } from "@/components/landing/travel-inspiration";
import { TravelPrepStrip } from "@/components/landing/travel-prep-strip";
import { TravelStoryBanner } from "@/components/landing/travel-story-banner";
import { HowItWorksScrollytelling } from "@/components/landing/how-it-works-scrollytelling";
import { LandingRibbonBackdrop } from "@/components/landing/landing-ribbon-backdrop";

export default function LandingPage() {
  return (
    <ReducedMotionConfig>
      <div className="min-h-screen bg-bg-canvas flex flex-col font-sans antialiased text-text-body selection:bg-lime-cream selection:text-yale-blue overflow-x-clip w-full max-w-[100vw] relative">
        {/* Ambient WebGL Ribbon Glow backdrop across translucent sections */}
        <LandingRibbonBackdrop />

        {/* 1. TOP NAVIGATION BAR WITH GLOBAL SCROLL PROGRESS */}
        <LandingHeader />

        {/* 2. MAIN BODY */}
        <main className="relative z-10 w-full max-w-[100vw] flex-1 overflow-x-clip">
          {/* --- SECTION 1: HERO SECTION (FULL-BLEED EDITORIAL WIDESCREEN CANVAS) --- */}
          <section
            className="w-full max-w-[100vw] px-4 sm:px-6 pt-28 sm:pt-32 lg:pt-36 xl:pt-40 pb-14 sm:pb-20 lg:pb-24 overflow-hidden relative isolate bg-[#1C2430] dark:bg-[#060B18] min-h-[520px] sm:min-h-[600px] lg:min-h-[74vh] lg:max-h-[840px] flex items-start"
          >
            {/* Full-bleed Widescreen Panoramic Background Travel Video */}
            <div className="absolute inset-0 w-full h-full z-0 overflow-hidden bg-[#1C2430] dark:bg-[#060B18]">
              <video
                autoPlay
                loop
                muted
                playsInline
                preload="auto"
                className="w-full h-full object-cover object-[center_42%]"
              >
                <source src="/videos/hero-travel.mp4" type="video/mp4" />
              </video>
              {/* Soft directional scrim: protects header & upper-left typography while keeping right/sunset scenery bright */}
              <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black/15 dark:from-[#040814]/85 dark:via-[#081022]/45 dark:to-[#060B18]/75 transition-colors duration-300 pointer-events-none" />
              <div className="absolute inset-0 bg-gradient-to-r from-black/45 via-black/15 to-transparent dark:from-[#060B18]/75 dark:via-[#081022]/30 dark:to-transparent transition-colors duration-300 pointer-events-none" />
            </div>

            <div className="max-w-[1200px] mx-auto w-full min-w-0 relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Upper-Left Editorial Typography & CTAs — leaving center/right video open */}
              <div className="lg:col-span-7 flex flex-col items-start text-left w-full max-w-[650px] min-w-0">
                {/* Main Headline */}
                <h1 className="text-2xl sm:text-3xl lg:text-[2.2rem] xl:text-[2.45rem] font-extrabold text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.65)] tracking-tight leading-[1.2] break-words w-full">
                  Đi chung, chia gọn.
                  <span className="block text-lime-cream dark:text-sky-300 drop-shadow-[0_2px_10px_rgba(0,0,0,0.65)] mt-1">
                    Hết lo tính toán sau chuyến đi.
                  </span>
                </h1>

                <p className="mt-3.5 text-sm sm:text-[15px] text-white/90 dark:text-slate-200/90 leading-[1.6] font-normal max-w-[460px] drop-shadow-[0_1px_8px_rgba(0,0,0,0.65)]">
                  Lập lịch trình theo ngày, chia chi phí linh hoạt và tất toán công nợ nhóm qua mã VietQR.
                </p>

                {/* Action Buttons Row with Animate UI Magnetic Physics */}
                <div className="mt-5 sm:mt-6 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3 w-full sm:w-auto">
                  <Magnetic strength={0.25} range={70} disableOnTouch className="w-full sm:w-auto">
                    <motion.div
                      whileTap={{ scale: scale.press }}
                      transition={spring.press}
                      className="w-full sm:w-auto"
                    >
                      <Link
                        href="/login"
                        className="w-full sm:w-auto h-11 px-5 text-sm font-semibold shadow-[0_6px_20px_rgba(0,0,0,0.22)] flex items-center justify-center gap-2.5 cursor-pointer rounded-full bg-cerulean hover:bg-baltic-blue text-white dark:bg-sky-400 dark:hover:bg-sky-300 dark:text-slate-950 hover:shadow-[0_10px_24px_rgba(0,0,0,0.3)] transition-[background-color,box-shadow,color] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-yale-blue group"
                      >
                        {/* Google Icon SVG */}
                        <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                          <path
                            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                            fill="currentColor"
                          />
                          <path
                            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                            fill="currentColor"
                          />
                          <path
                            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                            fill="currentColor"
                          />
                          <path
                            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                            fill="currentColor"
                          />
                        </svg>
                        <span>Bắt đầu với Google</span>
                        <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" aria-hidden="true" />
                      </Link>
                    </motion.div>
                  </Magnetic>

                  <motion.div
                    whileTap={{ scale: scale.press }}
                    transition={spring.press}
                    className="w-full sm:w-auto"
                  >
                    <a
                      href="#cach-hoat-dong"
                      className="w-full sm:w-auto h-11 px-5 text-sm rounded-full bg-white/95 dark:bg-[#141C2E]/95 text-yale-blue dark:text-slate-100 hover:bg-white dark:hover:bg-[#1E2A42] border border-white/80 dark:border-[#24314A] transition-colors shadow-sm flex items-center justify-center cursor-pointer backdrop-blur-md font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-yale-blue"
                    >
                      Xem cách hoạt động
                    </a>
                  </motion.div>
                </div>
              </div>

              {/* Right Column: Wide open video framing */}
              <div className="hidden lg:block lg:col-span-5 pointer-events-none" />
            </div>
          </section>

          {/* --- SECTION 2: DẢI CHUYỂN ĐỘNG TICKER NGÂN HÀNG & ĐỊA DANH --- */}
          <LandingMarquee />

          {/* --- SECTION 3: CHUẨN BỊ CHO CHUYẾN ĐI (EDITORIAL MINIMALISM - ẢNH 2) --- */}
          <TravelPrepStrip />

          {/* --- SECTION 4: CẢM HỨNG DU LỊCH & ĐIỂM ĐẾN NỔI BẬT (LONELY PLANET STYLE - ẢNH 2) --- */}
          <TravelInspiration />

          {/* --- SECTION 5: BENTO GRID TÍNH NĂNG ĐỘT PHÁ --- */}
          <BentoFeatures />

          {/* --- SECTION 6: KHOẢNH KHẮC ĐỒNG HÀNH (CINEMATIC TRAVEL BANNER - ẢNH 2) --- */}
          <TravelStoryBanner />

          {/* --- SECTION 7: 4 BƯỚC CHO MỘT CHUYẾN ĐI THẢNH THƠI (STICKY SCROLLYTELLING) --- */}
          <HowItWorksScrollytelling />

          {/* --- SECTION 8: KỊCH BẢN CHUYẾN ĐI (CAROUSEL / TABS) --- */}
          <TripScenarios />

          {/* --- SECTION 9: CÂU HỎI THƯỜNG GẶP (FAQ ACCORDION) --- */}
          <LandingFAQ />

          {/* --- SECTION 10: CALL TO ACTION BANNER (BOTTOM) --- */}
          <LandingCtaBanner />
        </main>

        {/* 3. FOOTER */}
        <LandingFooter />
      </div>
    </ReducedMotionConfig>
  );
}
