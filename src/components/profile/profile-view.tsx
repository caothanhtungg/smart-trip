"use client";

import * as React from "react";
import { motion, type Variants } from "motion/react";
import { BadgeCheck, Camera, Upload, Trash2, Loader2 } from "lucide-react";
import { useUserProfile } from "@/lib/user/user-context";
import { useToast } from "@/components/ui/toast";
import { ProfilePersonalSection } from "./profile-personal-section";
import { ProfileBankSection } from "./profile-bank-section";
import { ProfileLoginMethodsSection } from "./profile-login-methods-section";

const container: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.08, delayChildren: 0.05 } },
};
const item: Variants = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.35, ease: [0.16, 1, 0.3, 1] as const } },
};

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return parts.length > 1 ? `${parts[0][0]}${parts.at(-1)?.[0] ?? ""}`.toUpperCase() : (parts[0] ?? "U").slice(0, 2).toUpperCase();
}

export function ProfileView() {
  const { profile, isLoading, updateAvatar } = useUserProfile();
  const { toast } = useToast();

  const [isAvatarMenuOpen, setIsAvatarMenuOpen] = React.useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = React.useState(false);
  const avatarContainerRef = React.useRef<HTMLDivElement>(null);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  const displayName = profile.displayName || profile.fullName || "Người dùng";
  const hasBankSetup = Boolean(profile.bankInfo?.bankBin && profile.bankInfo?.accountNumber);

  // Close avatar actions menu on click outside or Escape
  React.useEffect(() => {
    if (!isAvatarMenuOpen) return;

    function handleClickOutside(e: MouseEvent | TouchEvent) {
      if (
        avatarContainerRef.current &&
        !avatarContainerRef.current.contains(e.target as Node)
      ) {
        setIsAvatarMenuOpen(false);
      }
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setIsAvatarMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("touchstart", handleClickOutside, { passive: true });
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isAvatarMenuOpen]);

  // Handle avatar file selection & upload
  const handleAvatarFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";

    if (file.size > 5 * 1024 * 1024) {
      toast("Kích thước ảnh vượt quá 5MB. Vui lòng chọn ảnh nhỏ hơn.", "error");
      return;
    }

    const validTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!validTypes.includes(file.type)) {
      toast("Định dạng không được hỗ trợ. Vui lòng chọn JPG, PNG hoặc WEBP.", "error");
      return;
    }

    try {
      setIsUploadingAvatar(true);
      const reader = new FileReader();
      const base64Promise = new Promise<string>((resolve, reject) => {
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = (err) => reject(err);
      });
      reader.readAsDataURL(file);

      const base64Data = await base64Promise;
      const res = await updateAvatar(base64Data);

      if (res.success) {
        toast("Đã cập nhật ảnh đại diện thành công!", "success");
      } else {
        toast(res.message || "Không thể cập nhật ảnh đại diện.", "error");
      }
    } catch {
      toast("Lỗi xử lý tệp ảnh. Vui lòng thử lại.", "error");
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  // Handle avatar removal
  const handleRemoveAvatar = async () => {
    if (!profile.avatarUrl) return;
    setIsAvatarMenuOpen(false);

    try {
      setIsUploadingAvatar(true);
      const res = await updateAvatar(null);
      if (res.success) {
        toast("Đã xóa ảnh đại diện thành công!", "success");
      } else {
        toast(res.message || "Không thể xóa ảnh đại diện.", "error");
      }
    } catch {
      toast("Lỗi khi xóa ảnh. Vui lòng thử lại.", "error");
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  return (
    <motion.main variants={container} initial="hidden" animate="visible" className="w-full max-w-[1200px] mx-auto px-4 sm:px-6 py-6 sm:py-10">
      <motion.section
        variants={item}
        aria-label="Tóm tắt hồ sơ"
        className="relative z-30 rounded-[22px] border border-divider-border bg-surface-card shadow-[0_4px_16px_rgba(24,78,119,0.06)]"
      >
        <div className="relative h-28 overflow-hidden rounded-t-[21px] bg-gradient-to-r from-yale-blue via-baltic-blue to-tropical-teal sm:h-32">
          <svg className="absolute inset-0 h-full w-full text-white/20" viewBox="0 0 1200 160" preserveAspectRatio="none" aria-hidden="true">
            <path d="M-80 128C150 36 315 18 515 92s366 80 765-49M-90 96C146 19 320 13 520 76s406 57 780-35M-60 150C185 67 351 60 549 118s399 50 723-27" fill="none" stroke="currentColor" strokeWidth="1" />
            <ellipse cx="930" cy="55" rx="128" ry="38" fill="none" stroke="currentColor" strokeDasharray="5 5" /><ellipse cx="930" cy="55" rx="76" ry="21" fill="none" stroke="currentColor" />
          </svg>
        </div>
        <div className="relative flex flex-col gap-4 px-5 pb-5 pt-14 sm:px-7 sm:pb-6 sm:pt-5 md:flex-row md:items-center md:justify-between md:pl-36">
          <div className="absolute left-5 top-0 -translate-y-1/2 sm:left-7 md:top-1/2 md:-translate-y-1/2">
            <div className="relative" ref={avatarContainerRef}>
              {profile.avatarUrl ? (
                // Avatar values may be data URLs or user-provided remote URLs and cannot use the Next image optimizer.
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={profile.avatarUrl}
                  alt={`Ảnh đại diện của ${displayName}`}
                  className="h-24 w-24 rounded-full border-4 border-surface-card object-cover shadow-md sm:h-28 sm:w-28"
                />
              ) : (
                <div className="flex h-24 w-24 items-center justify-center rounded-full border-4 border-surface-card bg-[#E0F2FE] dark:bg-sky-950/70 text-2xl font-bold text-[#0369A1] dark:text-[#38BDF8] shadow-md sm:h-28 sm:w-28 sm:text-3xl">
                  {isLoading ? "" : initials(displayName)}
                </div>
              )}

              {/* Camera Icon Button */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsAvatarMenuOpen((prev) => !prev);
                }}
                disabled={isUploadingAvatar}
                aria-label="Tùy chọn ảnh đại diện"
                aria-haspopup="menu"
                aria-expanded={isAvatarMenuOpen}
                className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full border-2 border-surface-card dark:border-[#141C2E] bg-cerulean hover:bg-baltic-blue dark:bg-[#0369A1] dark:hover:bg-[#0284C7] text-white shadow-md hover:scale-105 transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-ocean-mist disabled:opacity-60"
                title="Thay đổi hoặc xóa ảnh đại diện"
              >
                {isUploadingAvatar ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Camera className="h-4 w-4" aria-hidden="true" />
                )}
              </button>

              {/* Hidden File Input */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={handleAvatarFileChange}
              />

              {/* Avatar Actions Dropdown Popover */}
              {isAvatarMenuOpen && (
                <div
                  role="menu"
                  aria-orientation="vertical"
                  className="absolute left-0 sm:left-2 top-full mt-2 w-52 rounded-2xl border border-divider-border bg-surface-card p-1.5 shadow-[0_16px_36px_rgba(24,78,119,0.2)] dark:shadow-[0_16px_36px_rgba(0,0,0,0.6)] z-50 animate-in fade-in zoom-in-95 duration-150 flex flex-col gap-1"
                >
                  <div className="px-3 py-1.5 border-b border-divider-border/60 mb-0.5">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-text-muted">
                      Ảnh đại diện
                    </span>
                  </div>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setIsAvatarMenuOpen(false);
                      fileInputRef.current?.click();
                    }}
                    disabled={isUploadingAvatar}
                    className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-yale-blue dark:text-slate-100 hover:bg-hover-row dark:hover:bg-[#243050] transition-colors w-full text-left cursor-pointer"
                  >
                    <Upload className="w-4 h-4 text-cerulean shrink-0" />
                    <span>{profile.avatarUrl ? "Thay đổi ảnh" : "Thêm ảnh"}</span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleRemoveAvatar}
                    disabled={!profile.avatarUrl || isUploadingAvatar}
                    className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-functional-negative hover:bg-functional-negative/10 transition-colors w-full text-left cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <Trash2 className="w-4 h-4 shrink-0" />
                    <span>Xóa ảnh</span>
                  </button>
                </div>
              )}
            </div>
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-2xl font-bold tracking-tight text-yale-blue sm:text-3xl">
              {displayName}
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
              <span className="truncate text-text-muted">
                {profile.email || "Đang tải email..."}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-functional-positive/30 bg-lime-cream/60 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-500/20 px-2 py-0.5 text-xs font-semibold text-functional-positive">
                <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Email đã xác thực
              </span>
            </div>
          </div>
          <div
            className={`inline-flex w-fit items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-semibold ${hasBankSetup
              ? "border-functional-positive/35 bg-lime-cream/60 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-500/20 text-yale-blue"
              : "border-functional-warning/45 bg-functional-warning-bg dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-500/30 text-yale-blue"
              }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${hasBankSetup ? "bg-functional-positive" : "bg-functional-warning"
                }`}
              aria-hidden="true"
            />
            {hasBankSetup
              ? "Đã liên kết tài khoản nhận tiền"
              : "Chưa liên kết tài khoản nhận tiền"}
          </div>
        </div>
      </motion.section>

      <div className="mt-7 grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(440px,0.85fr)] xl:gap-7">
        <div className="flex min-w-0 flex-col gap-6">
          <motion.div variants={item}>
            <ProfilePersonalSection />
          </motion.div>
          <motion.div variants={item}>
            <ProfileLoginMethodsSection />
          </motion.div>
        </div>
        <motion.div variants={item} className="min-w-0">
          <ProfileBankSection />
        </motion.div>
      </div>
    </motion.main>
  );
}
