"use client";

import * as React from "react";
import Link from "next/link";
import { Menu, X, ArrowRight, Sparkles, Sun, Moon } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import {
  spring,
  transition,
  scale,
  blur,
  ReducedMotionConfig,
  useShouldReduceMotion,
  useTempoTransition,
} from "@animate-ui/react/utils/motion";
import { ScrollProgress, ScrollProgressProvider } from "@animate-ui/react/primitives/scroll-progress";
import { Magnetic } from "@animate-ui/react/primitives/effects/magnetic";
import { SmartTripAnimatedLogo } from "@/components/brand/smart-trip-animated-logo";
import { useTheme } from "@/lib/theme/theme-context";

const emptySubscribe = () => () => {};

const HEADER_NAV_ITEMS = [
  { id: "tinh-nang", desktopLabel: "Tính năng", mobileLabel: "Tính năng" },
  { id: "kich-ban", desktopLabel: "Kịch bản", mobileLabel: "Kịch bản chuyến đi" },
  { id: "cach-hoat-dong", desktopLabel: "Cách hoạt động", mobileLabel: "Cách hoạt động" },
  { id: "faq", desktopLabel: "Hỏi đáp", mobileLabel: "Câu hỏi thường gặp" },
] as const;

function LandingHeaderInner() {
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [scrolled, setScrolled] = React.useState(false);
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const reduceMotion = useShouldReduceMotion();
  const pressTransition = useTempoTransition(spring.press);
  const swapTransition = useTempoTransition(transition.swap);
  const disclosureTransition = useTempoTransition(transition.disclosure);

  React.useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const isTransparent = !scrolled && !mobileMenuOpen;
  const isDark = mounted ? resolvedTheme === "dark" : false;

  const handleToggleTheme = () => {
    setTheme(isDark ? "light" : "dark");
  };

  const handleMobileAnchorClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    sectionId: string
  ) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    // Defer scroll until after the mobile drawer state update so AnimatePresence collapse doesn't cancel anchor scrolling.
    window.requestAnimationFrame(() => {
      const target = document.getElementById(sectionId);
      if (target) {
        target.scrollIntoView({
          behavior: reduceMotion ? "auto" : "smooth",
          block: "start",
        });
        window.history.replaceState(null, "", `#${sectionId}`);
      }
    });
  };

  const navLinkClass = isTransparent
    ? "px-3.5 py-2 rounded-xl text-white/95 hover:text-white hover:bg-white/15 transition-colors drop-shadow-[0_1px_4px_rgba(0,0,0,0.45)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
    : "px-3.5 py-2 rounded-xl hover:text-yale-blue dark:hover:text-white hover:bg-hover-row dark:hover:bg-[#1E2A42] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cerulean";

  return (
    <ScrollProgressProvider global>
      {/* Expressive Scroll Progress Bar across top viewport */}
      <ScrollProgress className="fixed top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-cerulean via-emerald-500 to-lime-cream dark:from-sky-500 dark:via-teal-400 dark:to-lime-400 z-50 pointer-events-none" />

      <header
        data-transparent={isTransparent ? "true" : "false"}
        className="fixed top-0 left-0 w-full z-40 max-w-[100vw] pointer-events-none"
      >
        {/* Floating frosted-glass pill backdrop when scrolled or mobile drawer is open (exact y=36px center alignment) */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute transition-[opacity,transform] duration-300 ease-out ${
            !isTransparent
              ? "inset-x-3 sm:inset-x-5 top-1.5 h-[60px] rounded-2xl bg-white/80 dark:bg-[#0A0F1D]/80 backdrop-blur-xl border border-border-hairline/90 dark:border-[#24314A] shadow-[0_8px_32px_rgba(24,78,119,0.09)] dark:shadow-[0_8px_32px_rgba(0,0,0,0.45)] opacity-100 scale-100"
              : "inset-x-0 top-0 h-[72px] rounded-none bg-transparent border border-transparent opacity-0 scale-[0.99]"
          }`}
        />

        <div className="pointer-events-auto relative z-10 h-[72px] max-w-[1200px] w-full mx-auto px-5 sm:px-8 flex items-center justify-between gap-2">
          {/* Left: Brand Logo & Navigation */}
          <div className="flex items-center gap-4 sm:gap-8 min-w-0">
            <Link
              href="/"
              className="flex items-center gap-2 group shrink-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cerulean"
              aria-label="Smart Trip - Trang chủ"
            >
              <SmartTripAnimatedLogo
                variant="horizontal"
                theme={isTransparent || isDark ? "reversed" : "auto"}
                className="h-10 aspect-[360/96] max-w-[156px] sm:h-11 sm:max-w-[172px]"
                priority
              />
            </Link>

            {/* Desktop Navigation Links */}
            <nav
              aria-label="Điều hướng chính"
              className={`hidden lg:flex items-center gap-1 text-sm font-semibold ${
                isTransparent ? "text-white" : "text-slate-700 dark:text-slate-100"
              }`}
            >
              {HEADER_NAV_ITEMS.map((item) => (
                <a key={item.id} href={`#${item.id}`} className={navLinkClass}>
                  {item.desktopLabel}
                </a>
              ))}
              <Link
                href="/guides"
                className={`px-3.5 py-2 rounded-xl transition-colors flex items-center gap-1.5 font-semibold focus-visible:outline-none focus-visible:ring-2 ${
                  isTransparent
                    ? "text-sky-200 dark:text-sky-300 hover:text-white dark:hover:text-white hover:bg-white/15 drop-shadow-[0_1px_4px_rgba(0,0,0,0.45)] focus-visible:ring-white/80"
                    : "text-cerulean dark:text-sky-400 hover:text-yale-blue dark:hover:text-white hover:bg-hover-row dark:hover:bg-[#1E2A42] focus-visible:ring-cerulean"
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Cẩm nang</span>
              </Link>
            </nav>
          </div>

          {/* Right: Actions */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {/* Theme Switcher Button */}
            <motion.button
              type="button"
              onClick={handleToggleTheme}
              whileTap={reduceMotion ? undefined : { scale: scale.press }}
              transition={pressTransition}
              aria-label={
                mounted
                  ? isDark
                    ? "Chuyển sang giao diện sáng"
                    : "Chuyển sang giao diện tối"
                  : "Đổi giao diện sáng tối"
              }
              aria-pressed={isDark}
              title={mounted ? (isDark ? "Giao diện sáng" : "Giao diện tối") : "Đổi giao diện"}
              className={`relative inline-flex items-center justify-center w-10 h-10 rounded-xl transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 ${
                isTransparent
                  ? "bg-white/95 text-amber-600 hover:bg-white border border-white/90 shadow-sm dark:bg-[#0F172A]/90 dark:text-sky-300 dark:border-sky-400/40 dark:hover:bg-[#1E293B] backdrop-blur-sm focus-visible:ring-white"
                  : "bg-bg-canvas text-amber-600 hover:bg-hover-row border border-border-hairline dark:bg-[#141C2E] dark:text-sky-300 dark:hover:bg-[#1E2A42] dark:border-[#24314A] focus-visible:ring-cerulean"
              }`}
            >
              <span className="relative w-[18px] h-[18px] inline-flex items-center justify-center pointer-events-none">
                <AnimatePresence initial={false}>
                  <motion.span
                    key={mounted ? (isDark ? "sun" : "moon") : "moon"}
                    initial={
                      reduceMotion
                        ? { opacity: 0 }
                        : { opacity: 0, filter: blur.icon, scale: scale.icon }
                    }
                    animate={{ opacity: 1, filter: "blur(0px)", scale: 1 }}
                    exit={
                      reduceMotion
                        ? { opacity: 0 }
                        : { opacity: 0, filter: blur.icon, scale: scale.icon }
                    }
                    transition={swapTransition}
                    className="absolute inset-0 flex items-center justify-center"
                  >
                    {isDark ? (
                      <Sun className="w-[18px] h-[18px]" aria-hidden="true" />
                    ) : (
                      <Moon className="w-[18px] h-[18px]" aria-hidden="true" />
                    )}
                  </motion.span>
                </AnimatePresence>
              </span>
            </motion.button>

            <Link
              href="/login"
              className={`hidden sm:inline-flex items-center justify-center text-sm font-semibold px-4 py-2.5 rounded-xl transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 ${
                isTransparent
                  ? "text-white hover:bg-white/15 drop-shadow-[0_1px_4px_rgba(0,0,0,0.45)] focus-visible:ring-white/80"
                  : "text-yale-blue dark:text-slate-200 hover:bg-hover-row dark:hover:bg-[#1E2A42] focus-visible:ring-cerulean"
              }`}
            >
              Đăng nhập
            </Link>

            <div className="hidden sm:inline-flex">
              <Magnetic strength={0.25} range={70} disableOnTouch>
                <motion.div
                  whileTap={reduceMotion ? undefined : { scale: scale.press }}
                  transition={pressTransition}
                >
                  <Link
                    href="/login"
                    className="inline-flex items-center justify-center h-10 px-5 text-sm font-semibold text-white bg-cerulean hover:bg-baltic-blue dark:bg-sky-400 dark:text-slate-950 dark:hover:bg-sky-300 rounded-full shadow-[0_4px_16px_rgba(26,117,159,0.2)] transition-[background-color,box-shadow,color] duration-200 cursor-pointer group shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-yale-blue"
                  >
                    <span>Bắt đầu miễn phí</span>
                    <ArrowRight
                      className="w-4 h-4 ml-1.5 group-hover:translate-x-0.5 transition-transform"
                      aria-hidden="true"
                    />
                  </Link>
                </motion.div>
              </Magnetic>
            </div>

            {/* Mobile hamburger button with Animate UI Press & Icon Swap */}
            <motion.button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              whileTap={reduceMotion ? undefined : { scale: scale.press }}
              transition={pressTransition}
              className={`relative lg:hidden p-2 rounded-xl transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 ${
                isTransparent
                  ? "bg-white/15 text-white hover:bg-white/25 border border-white/25 backdrop-blur-sm focus-visible:ring-white"
                  : "bg-cerulean/15 text-yale-blue hover:bg-cerulean/20 dark:bg-sky-500/15 dark:text-sky-300 dark:hover:bg-sky-500/25 focus-visible:ring-cerulean"
              }`}
              aria-label={mobileMenuOpen ? "Đóng menu" : "Mở menu"}
              aria-expanded={mobileMenuOpen}
            >
              <span className="relative w-6 h-6 inline-flex items-center justify-center pointer-events-none">
                <AnimatePresence initial={false}>
                  <motion.span
                    key={mobileMenuOpen ? "close" : "open"}
                    initial={
                      reduceMotion
                        ? { opacity: 0 }
                        : { opacity: 0, filter: blur.icon, scale: scale.icon }
                    }
                    animate={{ opacity: 1, filter: "blur(0px)", scale: 1 }}
                    exit={
                      reduceMotion
                        ? { opacity: 0 }
                        : { opacity: 0, filter: blur.icon, scale: scale.icon }
                    }
                    transition={swapTransition}
                    className="absolute inset-0 flex items-center justify-center"
                  >
                    {mobileMenuOpen ? (
                      <X className="w-6 h-6" aria-hidden="true" />
                    ) : (
                      <Menu className="w-6 h-6 stroke-[2.5]" aria-hidden="true" />
                    )}
                  </motion.span>
                </AnimatePresence>
              </span>
            </motion.button>
          </div>
        </div>

        {/* Mobile Navigation Dropdown with Animate UI Disclosure Transition */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0, filter: "blur(2px)" }}
              animate={{ opacity: 1, height: "auto", filter: "blur(0px)" }}
              exit={{ opacity: 0, height: 0, filter: "blur(2px)" }}
              transition={disclosureTransition}
              className="pointer-events-auto lg:hidden mx-3 mt-1 rounded-2xl bg-white/95 dark:bg-[#0A0F1D]/95 backdrop-blur-xl border border-border-hairline dark:border-[#24314A] px-5 py-4 flex flex-col gap-2 shadow-2xl overflow-hidden"
            >
              {HEADER_NAV_ITEMS.map((item) => (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={(e) => handleMobileAnchorClick(e, item.id)}
                  className="text-base font-semibold text-yale-blue dark:text-slate-200 py-2.5 border-b border-border-hairline dark:border-[#1E2A42] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cerulean rounded-lg"
                >
                  {item.mobileLabel}
                </a>
              ))}
              <Link
                href="/guides"
                onClick={() => setMobileMenuOpen(false)}
                className="text-base font-semibold text-cerulean dark:text-sky-400 py-2.5 border-b border-border-hairline dark:border-[#1E2A42] flex items-center justify-between focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cerulean rounded-lg"
              >
                <span>Cẩm nang du lịch</span>
                <Sparkles className="w-4 h-4 text-cerulean dark:text-sky-400" aria-hidden="true" />
              </Link>
              <div className="pt-2 flex flex-col gap-2">
                <Link
                  href="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full h-11 flex items-center justify-center rounded-xl bg-bg-canvas dark:bg-[#141C2E] text-yale-blue dark:text-white font-bold text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cerulean"
                >
                  Đăng nhập tài khoản
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>
    </ScrollProgressProvider>
  );
}

export function LandingHeader() {
  return (
    <ReducedMotionConfig>
      <LandingHeaderInner />
    </ReducedMotionConfig>
  );
}
