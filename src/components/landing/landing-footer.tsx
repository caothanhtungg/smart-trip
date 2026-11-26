"use client";

import * as React from "react";
import Link from "next/link";
import { SmartTripAnimatedLogo } from "@/components/brand/smart-trip-animated-logo";
import { LegalModal } from "@/components/layout/LegalModal";

export function LandingFooter() {
  const [legalModalType, setLegalModalType] = React.useState<"terms" | "privacy" | "contact" | null>(null);
  const closeLegalModal = React.useCallback(() => setLegalModalType(null), []);

  return (
    <footer className="relative z-10 w-full bg-slate-900 dark:bg-[#070C18] text-white">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-14 pb-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-white/10 dark:border-[#1E2A42]">
          {/* Brand Col */}
          <div className="md:col-span-5 space-y-3">
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 group rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
              aria-label="Smart Trip - Trang chủ"
            >
              <SmartTripAnimatedLogo
                variant="horizontal"
                theme="reversed"
                className="h-11 aspect-[360/96] max-w-[180px]"
              />
            </Link>
            <p className="text-sm text-white/75 dark:text-slate-300 max-w-sm leading-relaxed">
              Nền tảng lập kế hoạch du lịch nhóm, theo dõi chi tiêu và chốt sổ đối soát công nợ tự động bằng mã VietQR Napas 24/7.
            </p>
          </div>

          {/* Quick links */}
          <div className="md:col-span-3 space-y-3">
            <div className="text-xs font-bold uppercase tracking-wider text-sky-400">
              Khám phá
            </div>
            <ul className="space-y-2 text-sm text-white/80 dark:text-slate-300">
              <li>
                <a href="#tinh-nang" className="hover:text-white dark:hover:text-sky-300 transition-colors rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400">
                  Tính năng nổi bật
                </a>
              </li>
              <li>
                <a href="#kich-ban" className="hover:text-white dark:hover:text-sky-300 transition-colors rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400">
                  Kịch bản chuyến đi
                </a>
              </li>
              <li>
                <a href="#cach-hoat-dong" className="hover:text-white dark:hover:text-sky-300 transition-colors rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400">
                  Cách hoạt động
                </a>
              </li>
              <li>
                <Link href="/guides" className="hover:text-white dark:hover:text-sky-300 transition-colors rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400">
                  Cẩm nang du lịch Việt Nam
                </Link>
              </li>
            </ul>
          </div>

          {/* Legal & Policy */}
          <div className="md:col-span-4 space-y-3">
            <div className="text-xs font-bold uppercase tracking-wider text-sky-400">
              Bảo mật & Điều khoản
            </div>
            <ul className="space-y-2 text-sm text-white/80 dark:text-slate-300">
              <li>
                <a href="#faq" className="hover:text-white dark:hover:text-sky-300 transition-colors rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400">
                  Câu hỏi thường gặp (FAQ)
                </a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setLegalModalType("privacy")}
                  className="hover:text-white dark:hover:text-sky-300 transition-colors cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                >
                  Chính sách bảo mật dữ liệu
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setLegalModalType("terms")}
                  className="hover:text-white dark:hover:text-sky-300 transition-colors cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                >
                  Điều khoản sử dụng dịch vụ
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setLegalModalType("contact")}
                  className="hover:text-white dark:hover:text-sky-300 transition-colors cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                >
                  Hỗ trợ &amp; Liên hệ
                </button>
              </li>
            </ul>
          </div>
        </div>

        {/* GIANT EDITORIAL BRAND WORDMARK: "Tung." (Inspired by Ledgerly & Bia Estética) */}
        <div className="pt-8 sm:pt-12 pb-3 sm:pb-5 overflow-hidden">
          <div
            className="font-black text-[18vw] lg:text-[13rem] xl:text-[14.5rem] leading-[0.82] tracking-tighter text-white/[0.14] dark:text-white/[0.10] group cursor-default transition-colors duration-500 hover:text-white/[0.22] dark:hover:text-white/[0.16] inline-flex items-baseline whitespace-nowrap"
            aria-label="Tung."
          >
            Tung
            <span className="text-sky-400 inline-block transition-transform duration-300 group-hover:scale-110 ml-0.5 sm:ml-1">
              .
            </span>
          </div>
        </div>

        {/* Bottom Copyright Bar */}
        <div className="pt-6 border-t border-white/10 dark:border-[#1E2A42] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/75 dark:text-slate-400">
          <p>© 2026 Smart Trip • Tung. Tất cả quyền được bảo lưu.</p>
          <div className="flex items-center gap-4 text-white/75 dark:text-slate-400">
            <button
              type="button"
              onClick={() => setLegalModalType("privacy")}
              className="hover:text-white transition-colors cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              Bảo mật
            </button>
            <span aria-hidden="true">•</span>
            <button
              type="button"
              onClick={() => setLegalModalType("terms")}
              className="hover:text-white transition-colors cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              Điều khoản
            </button>
            <span aria-hidden="true">•</span>
            <button
              type="button"
              onClick={() => setLegalModalType("contact")}
              className="hover:text-white transition-colors cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              Liên hệ
            </button>
          </div>
        </div>
      </div>

      <LegalModal type={legalModalType} onClose={closeLegalModal} />
    </footer>
  );
}
