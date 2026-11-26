"use client";

import * as React from "react";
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
import { Particles, ParticlesEffect } from "@animate-ui/react/primitives/effects/particles";
import { CountingNumber } from "@animate-ui/react/primitives/texts/counting-number";
import {
  QrCode,
  MapPin,
  Receipt,
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  Zap,
  Clock,
  Split,
  Eye,
  Lock,
} from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { MobileCardRail } from "@/components/landing/mobile-card-rail";

function BentoFeaturesInner() {
  const [simplified, setSimplified] = React.useState(true);
  const [receiptPreviewOpen, setReceiptPreviewOpen] = React.useState(false);
  const closeReceiptPreview = React.useCallback(() => setReceiptPreviewOpen(false), []);
  const reduceMotion = useShouldReduceMotion();
  const pressTransition = useTempoTransition(spring.press);
  const selectionTransition = useTempoTransition(spring.selection);
  const panelInTransition = useTempoTransition(transition.panelIn);

  return (
    <section id="tinh-nang" className="w-full py-20 lg:py-28 bg-bg-canvas/55 dark:bg-[#0B1120]/55 relative scroll-mt-20">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        {/* Clean Editorial Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-14 lg:mb-16">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-cerulean dark:text-sky-400 mb-3">
            Tính năng đột phá cho chuyến đi
          </p>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-yale-blue dark:text-white tracking-tight leading-[1.2]">
            Tất cả những gì nhóm bạn cần để đi chơi không lo nghĩ
          </h2>
          <p className="mt-4 text-base sm:text-lg text-text-muted dark:text-slate-400 leading-relaxed">
            Thay thế bảng tính rời rạc và nhóm chat đòi nợ ngượng ngùng bằng trải nghiệm tự động, minh bạch.
          </p>
        </div>

        {/* Bento Grid Container: Horizontal Rail below lg, 12-column Bento on Desktop */}
        <MobileCardRail
          breakpoint="lg"
          gridClassName="lg:grid lg:grid-cols-12 lg:gap-6"
          ariaLabel="Tính năng nổi bật"
        >
          {/* ================= CARD 1: SMART SETTLEMENT (7 cols) ================= */}
          <div className="w-[88vw] max-w-[360px] shrink-0 snap-center lg:w-auto lg:max-w-none lg:shrink lg:col-span-7 h-full rounded-[24px] bg-white dark:bg-[#141C2E] border border-border-hairline dark:border-[#24314A] p-5 sm:p-8 flex flex-col justify-between [@media(hover:hover)_and_(pointer:fine)]:hover:-translate-y-0.5 [@media(hover:hover)_and_(pointer:fine)]:hover:shadow-[0_18px_45px_rgba(24,78,119,0.08)] dark:[@media(hover:hover)_and_(pointer:fine)]:hover:border-sky-500/35 transition-[transform,box-shadow,border-color] duration-200 group min-w-0">
              <div>
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-6 min-w-0">
                  <div className="w-12 h-12 rounded-2xl bg-lime-cream dark:bg-emerald-950/60 dark:border dark:border-emerald-500/30 flex items-center justify-center text-yale-blue dark:text-emerald-400 shadow-sm shrink-0">
                    <Split className="w-6 h-6" aria-hidden="true" />
                  </div>

                  {/* Interactive Gliding Toggle Button */}
                  <div className="flex flex-wrap items-center gap-1 bg-bg-canvas dark:bg-[#0B1120] p-1 rounded-full border border-border-hairline dark:border-[#24314A] text-xs font-semibold max-w-full relative">
                    <button
                      type="button"
                      onClick={() => setSimplified(false)}
                      aria-pressed={!simplified}
                      className={`relative px-3 py-1.5 rounded-full cursor-pointer whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cerulean ${
                        !simplified
                          ? "text-yale-blue dark:text-white"
                          : "text-text-muted dark:text-slate-400 hover:text-yale-blue dark:hover:text-white"
                      }`}
                    >
                      {!simplified && (
                        <motion.div
                          layoutId="bento-toggle-indicator"
                          className="absolute inset-0 bg-white dark:bg-[#1E293B] rounded-full shadow-sm border border-border-hairline/80 dark:border-[#2D3E60]"
                          transition={selectionTransition}
                        />
                      )}
                      <span className="relative z-10">Chưa rút gọn</span>
                    </button>

                    <div className="relative">
                      <Particles animate={simplified && !reduceMotion}>
                        <ParticlesEffect
                          count={8}
                          radius={22}
                          className="w-1.5 h-1.5 rounded-full bg-cerulean dark:bg-sky-400 pointer-events-none"
                        />
                        <button
                          type="button"
                          onClick={() => setSimplified(true)}
                          aria-pressed={simplified}
                          className={`relative px-3 py-1.5 rounded-full cursor-pointer whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cerulean ${
                            simplified
                              ? "text-white"
                              : "text-text-muted dark:text-slate-400 hover:text-yale-blue dark:hover:text-white"
                          }`}
                        >
                          {simplified && (
                            <motion.div
                              layoutId="bento-toggle-indicator"
                              className="absolute inset-0 bg-cerulean dark:bg-sky-600 rounded-full shadow-sm"
                              transition={selectionTransition}
                            />
                          )}
                          <span className="relative z-10">Đã rút gọn tối ưu</span>
                        </button>
                      </Particles>
                    </div>
                  </div>
                </div>

                <h3 className="text-xl sm:text-2xl font-bold text-yale-blue dark:text-white tracking-tight">
                  Thuật toán rút gọn công nợ thông minh
                </h3>
                <p className="mt-2 text-sm sm:text-base text-text-muted dark:text-slate-400 leading-relaxed">
                  Biến ma trận chuyển tiền chéo phức tạp giữa nhiều người thành số lượt chuyển khoản tối thiểu nhất. Không ai phải chuyển tiền qua lại nhiều lần.
                </p>
              </div>

              {/* Interactive Simulation Graphic with Animate UI Blur Bridge */}
              <div className="relative my-6 p-5 rounded-2xl bg-slate-50 dark:bg-[#0B1120] border border-border-hairline dark:border-[#24314A] overflow-hidden min-h-[168px] flex flex-col justify-center">
                <AnimatePresence mode="popLayout" initial={false}>
                  {simplified ? (
                    <motion.div
                      key="simplified"
                      initial={{ opacity: 0, filter: blur.disclosure, y: 4 }}
                      animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
                      exit={{ opacity: 0, filter: blur.disclosure, y: -4 }}
                      transition={panelInTransition}
                      className="space-y-3"
                    >
                      <div className="flex items-center justify-between text-xs font-bold text-functional-positive dark:text-emerald-400 pb-2 border-b border-border-hairline dark:border-[#24314A]">
                        <span className="flex items-center gap-1.5">
                          <Zap className="w-4 h-4 text-functional-positive dark:text-emerald-400" aria-hidden="true" />
                          Chỉ còn đúng 2 giao dịch tất toán:
                        </span>
                        <span className="bg-emerald-500/15 dark:bg-emerald-950/60 text-functional-positive dark:text-emerald-300 px-2 py-0.5 rounded-md text-[11px] border border-transparent dark:border-emerald-500/30 flex items-center gap-0.5">
                          <span>Tiết kiệm</span>
                          <CountingNumber number={75} inView inViewOnce />
                          <span>% thao tác</span>
                        </span>
                      </div>

                      {/* Transaction 1 */}
                      <div className="p-3 rounded-xl bg-white dark:bg-[#141C2E] border border-border-hairline dark:border-[#24314A] flex items-center justify-between shadow-xs">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-lime-cream dark:bg-emerald-900/60 text-yale-blue dark:text-emerald-300 font-bold text-xs flex items-center justify-center">
                            T
                          </div>
                          <span className="text-xs font-semibold text-yale-blue dark:text-slate-200">Cao Tùng</span>
                          <ArrowRight className="w-3.5 h-3.5 text-cerulean dark:text-sky-400" aria-hidden="true" />
                          <div className="w-7 h-7 rounded-full bg-emerald-fill dark:bg-teal-900/60 text-yale-blue dark:text-teal-300 font-bold text-xs flex items-center justify-center">
                            L
                          </div>
                          <span className="text-xs font-semibold text-yale-blue dark:text-slate-200">Phương Lan</span>
                        </div>
                        <div className="text-xs font-bold text-cerulean dark:text-sky-400 tabular-nums">450.000 ₫</div>
                      </div>

                      {/* Transaction 2 */}
                      <div className="p-3 rounded-xl bg-white dark:bg-[#141C2E] border border-border-hairline dark:border-[#24314A] flex items-center justify-between shadow-xs">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-teal-700 text-white font-bold text-xs flex items-center justify-center">
                            M
                          </div>
                          <span className="text-xs font-semibold text-yale-blue dark:text-slate-200">Quang Minh</span>
                          <ArrowRight className="w-3.5 h-3.5 text-cerulean dark:text-sky-400" aria-hidden="true" />
                          <div className="w-7 h-7 rounded-full bg-lime-cream dark:bg-emerald-900/60 text-yale-blue dark:text-emerald-300 font-bold text-xs flex items-center justify-center">
                            L
                          </div>
                          <span className="text-xs font-semibold text-yale-blue dark:text-slate-200">Phương Lan</span>
                        </div>
                        <div className="text-xs font-bold text-cerulean dark:text-sky-400 tabular-nums">350.000 ₫</div>
                      </div>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="unsimplified"
                      initial={{ opacity: 0, filter: blur.disclosure, y: 4 }}
                      animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
                      exit={{ opacity: 0, filter: blur.disclosure, y: -4 }}
                      transition={panelInTransition}
                      className="space-y-2"
                    >
                      <div className="text-xs font-bold text-rose-600 dark:text-rose-400 pb-1">
                        Cảnh báo: 8 giao dịch chéo lằng nhằng nếu tính thủ công!
                      </div>
                      <div className="text-xs text-text-muted dark:text-slate-400 space-y-1">
                        <div className="p-2 bg-white dark:bg-[#141C2E] rounded-lg border border-border-hairline dark:border-[#24314A] flex justify-between">
                          <span>Tùng nợ Minh (tiền vé xe): 120.000 ₫</span>
                          <span className="text-text-muted/60 dark:text-slate-500">Giao dịch 1</span>
                        </div>
                        <div className="p-2 bg-white dark:bg-[#141C2E] rounded-lg border border-border-hairline dark:border-[#24314A] flex justify-between">
                          <span>Minh nợ Lan (tiền ăn trưa): 250.000 ₫</span>
                          <span className="text-text-muted/60 dark:text-slate-500">Giao dịch 2</span>
                        </div>
                        <div className="p-2 bg-white dark:bg-[#141C2E] rounded-lg border border-border-hairline dark:border-[#24314A] flex justify-between">
                          <span>Hân nợ Tùng (tiền nước uống): 85.000 ₫</span>
                          <span className="text-text-muted/60 dark:text-slate-500">Giao dịch 3...</span>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div className="flex items-center gap-2 text-xs text-text-muted dark:text-slate-400 pt-2 border-t border-border-hairline dark:border-[#24314A]">
                <CheckCircle2 className="w-4 h-4 text-functional-positive dark:text-emerald-400 shrink-0" aria-hidden="true" />
                <span>Đảm bảo tổng công nợ luôn cân bằng theo từng đồng (Tổng ròng = 0)</span>
              </div>
          </div>

          {/* ================= CARD 2: VIETQR NAPAS 24/7 (5 cols) ================= */}
          <div className="w-[88vw] max-w-[360px] shrink-0 snap-center lg:w-auto lg:max-w-none lg:shrink lg:col-span-5 h-full rounded-[24px] bg-white dark:bg-[#141C2E] border border-border-hairline dark:border-[#24314A] p-5 sm:p-8 flex flex-col justify-between [@media(hover:hover)_and_(pointer:fine)]:hover:-translate-y-0.5 [@media(hover:hover)_and_(pointer:fine)]:hover:shadow-[0_18px_45px_rgba(24,78,119,0.08)] dark:[@media(hover:hover)_and_(pointer:fine)]:hover:border-sky-500/35 transition-[transform,box-shadow,border-color] duration-200 group min-w-0">
              <div>
                <div className="w-12 h-12 rounded-2xl bg-cerulean/10 dark:bg-sky-500/15 flex items-center justify-center text-cerulean dark:text-sky-400 mb-6 shadow-sm">
                  <QrCode className="w-6 h-6" aria-hidden="true" />
                </div>
                <h3 className="text-xl sm:text-2xl font-bold text-yale-blue dark:text-white tracking-tight">
                  Mã VietQR Napas 24/7 một chạm
                </h3>
                <p className="mt-2 text-sm sm:text-base text-text-muted dark:text-slate-400 leading-relaxed">
                  Không cần hỏi số tài khoản, không lo bấm nhầm số tiền. Mở bất kỳ app ngân hàng nào quét mã là xong ngay tức khắc.
                </p>
              </div>

              {/* Visual QR Simulation Box */}
              <div className="my-6 p-4 rounded-2xl bg-slate-50 dark:bg-[#0B1120] border border-border-hairline dark:border-[#24314A] shadow-sm flex items-center gap-4">
                <div className="w-20 h-20 bg-yale-blue dark:bg-slate-900 rounded-xl border border-transparent dark:border-[#24314A] flex items-center justify-center shrink-0 shadow-md relative overflow-hidden">
                  <QrCode className="w-14 h-14 text-white" aria-hidden="true" />
                  <div className="absolute inset-x-0 h-1 bg-gradient-to-r from-transparent via-lime-cream to-transparent animate-[scan_2s_ease-in-out_infinite] motion-reduce:hidden" />
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="text-xs font-bold text-yale-blue dark:text-white truncate">TECHCOMBANK</div>
                  <div className="text-[11px] text-text-muted dark:text-slate-400">Chủ TK: NGUYEN PHUONG LAN</div>
                  <div className="inline-block px-2 py-0.5 rounded-md bg-emerald-500/20 dark:bg-emerald-950/60 text-yale-blue dark:text-emerald-300 text-[11px] font-bold border border-transparent dark:border-emerald-500/30">
                    Khớp sẵn <CountingNumber number={450000} thousandSeparator="." inView inViewOnce /> ₫
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 text-xs text-text-muted dark:text-slate-400 pt-2 border-t border-border-hairline dark:border-[#24314A]">
                <ShieldCheck className="w-4 h-4 text-functional-positive dark:text-emerald-400 shrink-0" aria-hidden="true" />
                <span>Tuân thủ chuẩn thanh toán liên ngân hàng EMVCo Napas 247</span>
              </div>
          </div>

          {/* ================= CARD 3: ITINERARY & SPENDING (5 cols) ================= */}
          <div className="w-[88vw] max-w-[360px] shrink-0 snap-center lg:w-auto lg:max-w-none lg:shrink lg:col-span-5 h-full rounded-[24px] bg-white dark:bg-[#141C2E] border border-border-hairline dark:border-[#24314A] p-5 sm:p-8 flex flex-col justify-between [@media(hover:hover)_and_(pointer:fine)]:hover:-translate-y-0.5 [@media(hover:hover)_and_(pointer:fine)]:hover:shadow-[0_18px_45px_rgba(24,78,119,0.08)] dark:[@media(hover:hover)_and_(pointer:fine)]:hover:border-sky-500/35 transition-[transform,box-shadow,border-color] duration-200 group min-w-0">
              <div>
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 dark:bg-emerald-950/60 flex items-center justify-center text-yale-blue dark:text-emerald-400 mb-6 shadow-sm border border-transparent dark:border-emerald-500/30">
                  <MapPin className="w-6 h-6" aria-hidden="true" />
                </div>
                <h3 className="text-xl sm:text-2xl font-bold text-yale-blue dark:text-white tracking-tight">
                  Lịch trình gắn liền chi tiêu
                </h3>
                <p className="mt-2 text-sm sm:text-base text-text-muted dark:text-slate-400 leading-relaxed">
                  Mỗi địa điểm tham quan hay quán ăn đều có thể đính kèm chi phí thực tế, giúp nhóm kiểm soát ngân sách theo từng chặng đường.
                </p>
              </div>

              {/* Timeline Snippet */}
              <div className="my-6 space-y-2 bg-slate-50 dark:bg-[#0B1120] p-3.5 rounded-2xl border border-border-hairline dark:border-[#24314A] shadow-sm">
                <div className="flex items-center justify-between text-xs font-semibold text-yale-blue dark:text-white">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-cerulean dark:bg-sky-400" />
                    Điểm đến: Cà phê Túi Mơ To
                  </span>
                  <span className="text-cerulean dark:text-sky-400 font-bold tabular-nums">
                    <CountingNumber number={320000} thousandSeparator="." inView inViewOnce /> ₫
                  </span>
                </div>
                <div className="text-[11px] text-text-muted dark:text-slate-400 pl-3.5">
                  4 người tham gia • Lan thanh toán trước
                </div>
              </div>

              <div className="flex items-center gap-2 text-xs text-text-muted dark:text-slate-400 pt-2 border-t border-border-hairline dark:border-[#24314A]">
                <Clock className="w-4 h-4 text-functional-positive dark:text-emerald-400" aria-hidden="true" />
                <span>Sắp xếp linh hoạt theo ngày và khung giờ di chuyển</span>
              </div>
          </div>

          {/* ================= CARD 4: TRANSPARENT RECEIPTS (7 cols) ================= */}
          <div className="w-[88vw] max-w-[360px] shrink-0 snap-center lg:w-auto lg:max-w-none lg:shrink lg:col-span-7 h-full rounded-[24px] bg-white dark:bg-[#141C2E] border border-border-hairline dark:border-[#24314A] p-5 sm:p-8 flex flex-col justify-between [@media(hover:hover)_and_(pointer:fine)]:hover:-translate-y-0.5 [@media(hover:hover)_and_(pointer:fine)]:hover:shadow-[0_18px_45px_rgba(24,78,119,0.08)] dark:[@media(hover:hover)_and_(pointer:fine)]:hover:border-sky-500/35 transition-[transform,box-shadow,border-color] duration-200 group min-w-0">
              <div>
                <div className="w-12 h-12 rounded-2xl bg-emerald-fill/60 dark:bg-emerald-950/60 flex items-center justify-center text-yale-blue dark:text-emerald-400 mb-6 shadow-sm border border-transparent dark:border-emerald-500/30">
                  <Receipt className="w-6 h-6" aria-hidden="true" />
                </div>
                <h3 className="text-xl sm:text-2xl font-bold text-yale-blue dark:text-white tracking-tight">
                  Lưu trữ ảnh hóa đơn minh bạch
                </h3>
                <p className="mt-2 text-sm sm:text-base text-text-muted dark:text-slate-400 leading-relaxed">
                  Chụp và đính kèm hóa đơn ngay lúc thanh toán. Mọi thành viên đều có thể mở xem ảnh gốc với độ phân giải cao, nói không với nghi ngờ hay tranh cãi.
                </p>
              </div>

              {/* Receipt Preview Row */}
              <div className="my-6 p-4 rounded-2xl bg-slate-50 dark:bg-[#0B1120] border border-border-hairline dark:border-[#24314A] flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-14 h-14 rounded-xl bg-white dark:bg-[#141C2E] border border-border-hairline dark:border-[#24314A] flex flex-col items-center justify-center text-cerulean dark:text-sky-400 shadow-sm shrink-0">
                    <Receipt className="w-7 h-7" />
                    <span className="text-[9px] font-bold mt-0.5">HÓA ĐƠN</span>
                  </div>
                  <div>
                    <div className="text-xs font-bold text-yale-blue dark:text-white">Hóa đơn BBQ & Nướng ngói Đà Lạt</div>
                    <div className="text-[11px] text-text-muted dark:text-slate-400">Định dạng ảnh bảo mật Magic Bytes (JPEG/PNG/WEBP)</div>
                    <div className="text-xs font-semibold text-functional-positive dark:text-emerald-400 mt-0.5 tabular-nums">
                      Tổng tiền khớp <CountingNumber number={1450000} thousandSeparator="." inView inViewOnce /> ₫
                    </div>
                  </div>
                </div>

                <motion.button
                  type="button"
                  onClick={() => setReceiptPreviewOpen(true)}
                  whileTap={reduceMotion ? undefined : { scale: scale.press }}
                  transition={pressTransition}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white dark:bg-[#141C2E] border border-border-hairline dark:border-[#24314A] text-xs font-semibold text-cerulean dark:text-sky-400 hover:bg-hover-row dark:hover:bg-[#1E2A42] shadow-sm cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cerulean"
                >
                  <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Xem ảnh gốc</span>
                </motion.button>
              </div>

              <div className="flex items-center gap-2 text-xs text-text-muted dark:text-slate-400 pt-2 border-t border-border-hairline dark:border-[#24314A]">
                <Lock className="w-4 h-4 text-functional-positive dark:text-emerald-400 shrink-0" aria-hidden="true" />
                <span>Lưu trữ bảo mật phân quyền, chỉ thành viên trong chuyến đi mới xem được</span>
              </div>
          </div>
        </MobileCardRail>
        </div>

        <Modal
          isOpen={receiptPreviewOpen}
          onClose={closeReceiptPreview}
          title="Hóa đơn mẫu • BBQ & Nướng ngói Đà Lạt"
          description="Minh họa chi tiết hóa đơn gốc đính kèm vào khoản chi của chuyến đi"
          maxWidth="md"
        >
          <div className="rounded-2xl border border-border-hairline dark:border-[#24314A] bg-bg-canvas dark:bg-[#0B1120] p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-dashed border-border-hairline dark:border-[#24314A] pb-3">
              <div>
                <p className="text-sm font-bold text-yale-blue dark:text-white">QUÁN NƯỚNG NGÓI ĐÀ LẠT</p>
                <p className="text-xs text-text-muted dark:text-slate-400">HĐ #DL-2026-084 • Thanh toán bởi Cao Tùng</p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 text-functional-positive dark:text-emerald-300 text-xs font-bold">
                Đã đối soát
              </span>
            </div>

            <div className="space-y-2 text-xs sm:text-sm">
              <div className="flex justify-between text-text-body dark:text-slate-200">
                <span>Combo Lẩu gà lá é &amp; Nướng x4</span>
                <span className="font-semibold tabular-nums">920.000 ₫</span>
              </div>
              <div className="flex justify-between text-text-body dark:text-slate-200">
                <span>Ba chỉ bò Mỹ &amp; Hải sản thêm</span>
                <span className="font-semibold tabular-nums">380.000 ₫</span>
              </div>
              <div className="flex justify-between text-text-body dark:text-slate-200">
                <span>Đồ uống &amp; Khăn lạnh (chia theo món)</span>
                <span className="font-semibold tabular-nums">150.000 ₫</span>
              </div>
            </div>

            <div className="border-t border-dashed border-border-hairline dark:border-[#24314A] pt-3 flex items-center justify-between">
              <span className="text-sm font-bold text-yale-blue dark:text-white">Tổng hóa đơn gốc</span>
              <span className="text-base font-extrabold text-cerulean dark:text-sky-400 tabular-nums">1.450.000 ₫</span>
            </div>

            <p className="text-xs text-text-muted dark:text-slate-400 leading-relaxed">
              Trong chuyến đi thực tế, ảnh chụp hóa đơn gốc (JPEG/PNG/WEBP) được kiểm tra định dạng an toàn và chỉ hiển thị cho các thành viên thuộc chuyến đi.
            </p>
          </div>
        </Modal>
      </section>
  );
}

export function BentoFeatures() {
  return (
    <ReducedMotionConfig>
      <BentoFeaturesInner />
    </ReducedMotionConfig>
  );
}
