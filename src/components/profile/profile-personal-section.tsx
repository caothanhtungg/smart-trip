"use client";

import * as React from "react";
import {
  User,
  Mail,
  Lock,
  CheckCircle,
  Save,
} from "lucide-react";
import { useUserProfile } from "@/lib/user/user-context";
import { useToast } from "@/components/ui/toast";
import { ProfileValidationErrors } from "@/types/user";

export function ProfilePersonalSection() {
  const { profile, updateProfile, isLoading } = useUserProfile();
  const { toast } = useToast();

  const [editedDisplayName, setEditedDisplayName] = React.useState<string | null>(null);
  const currentDisplayName = editedDisplayName ?? (profile.displayName || profile.fullName || "");

  const formData = React.useMemo(() => ({
    displayName: currentDisplayName,
  }), [currentDisplayName]);

  const [errors, setErrors] = React.useState<ProfileValidationErrors>({});
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const handleReset = () => {
    setEditedDisplayName(null);
    setErrors({});
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);
    setErrors({});

    const res = await updateProfile({
      fullName: profile.fullName || formData.displayName,
      displayName: formData.displayName,
    });

    setIsSubmitting(false);

    if (res.success) {
      setEditedDisplayName(null);
      toast("Đã lưu thông tin cá nhân thành công!", "success");
    } else if (res.errors) {
      setErrors(res.errors);
      toast("Vui lòng kiểm tra lại các trường thông tin chưa hợp lệ.", "error");
    } else if (res.message) {
      toast(res.message, "error");
    }
  };

  if (isLoading) {
    return (
      <section
        className="bg-surface-card rounded-[20px] p-6 sm:p-8 shadow-[0_4px_16px_rgba(24,78,119,0.06)] border border-divider-border flex flex-col gap-6"
        id="thong-tin-ca-nhan"
      >
        <div className="flex items-center justify-between pb-4 border-b border-divider-border">
          <div className="flex items-center gap-2">
            <User className="w-6 h-6 text-cerulean" />
            <div>
              <div className="h-6 w-44 bg-hover-row dark:bg-[#1E293B] rounded-md animate-pulse mb-1.5" />
              <div className="h-4 w-64 bg-hover-row dark:bg-[#1E293B] rounded animate-pulse" />
            </div>
          </div>
        </div>

        {/* Inputs skeleton */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
          <div className="space-y-2">
            <div className="h-4 w-28 bg-hover-row dark:bg-[#1E293B] rounded animate-pulse" />
            <div className="h-11 w-full bg-hover-row dark:bg-[#1E293B] rounded-xl animate-pulse" />
          </div>
          <div className="space-y-2">
            <div className="h-4 w-28 bg-hover-row dark:bg-[#1E293B] rounded animate-pulse" />
            <div className="h-11 w-full bg-hover-row dark:bg-[#1E293B] rounded-xl animate-pulse" />
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      className="bg-surface-card rounded-[20px] p-6 sm:p-8 shadow-[0_4px_16px_rgba(24,78,119,0.06)] border border-divider-border flex flex-col gap-6"
      id="thong-tin-ca-nhan"
    >
      {/* Section Header */}
      <div className="flex flex-col gap-1 pb-4 border-b border-divider-border">
        <div className="flex items-center gap-2">
          <User className="w-6 h-6 text-cerulean" />
          <h2 className="text-xl sm:text-2xl font-bold text-yale-blue">
            Thông tin cá nhân
          </h2>
        </div>
        <p className="text-sm text-text-muted">
          Cập nhật tên hiển thị của bạn trên Smart Trip
        </p>
      </div>

      {/* 2-Column Form Grid */}
      <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-5">
        {/* Field: Group Display Name */}
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="displayName"
            className="text-xs font-semibold text-yale-blue flex items-center justify-between"
          >
            <span>Tên hiển thị</span>
            <span className="text-functional-negative text-xs">*</span>
          </label>
          <div className="relative">
            <User className="w-4 h-4 text-text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="displayName"
              type="text"
              value={formData.displayName}
              onChange={(e) => {
                setEditedDisplayName(e.target.value);
                if (errors.displayName) setErrors((p) => ({ ...p, displayName: undefined }));
              }}
              placeholder="Nhập tên gọi trong nhóm"
              className={`w-full h-11 pl-10 pr-4 rounded-xl border text-sm font-medium text-yale-blue dark:text-slate-100 bg-white dark:bg-[#1E293B] focus:outline-none focus:ring-2 transition-all ${errors.displayName
                ? "border-functional-negative focus:ring-functional-negative/20"
                : "border-divider-border dark:border-[#2E3C54] focus:border-cerulean dark:focus:border-sky-400 focus:ring-ocean-mist/30"
                }`}
            />
          </div>
          {errors.displayName ? (
            <p className="text-xs text-functional-negative mt-0.5">{errors.displayName}</p>
          ) : (
            <span className="text-[11px] text-text-muted">
              Tên gọi hiển thị trong các chuyến đi và bảng phân chia chi phí.
            </span>
          )}
        </div>

        {/* Field: Readonly Email */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <label
              htmlFor="email"
              className="text-xs font-semibold text-yale-blue"
            >
              Địa chỉ Email
            </label>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-functional-positive bg-lime-cream/60 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border dark:border-emerald-500/20 px-2 py-0.5 rounded-full">
              <CheckCircle className="w-3 h-3" />
              <span>Đã xác thực</span>
            </span>
          </div>
          <div className="relative">
            <Mail className="w-4 h-4 text-text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="email"
              type="email"
              readOnly
              disabled
              value={profile.email}
              className="w-full h-11 pl-10 pr-10 rounded-xl border border-divider-border dark:border-[#1E2A42] bg-surface-container-low dark:bg-[#0E1527] text-text-muted dark:text-slate-400 text-sm font-medium cursor-not-allowed select-all"
            />
            <Lock className="w-4 h-4 text-text-muted/60 absolute right-3.5 top-1/2 -translate-y-1/2" />
          </div>
          <span className="text-[11px] text-text-muted">
            Email tài khoản liên kết Google Auth (chế độ chỉ đọc).
          </span>
        </div>

        {/* Form Actions Footer */}
        <div className="col-span-1 md:col-span-2 flex items-center justify-end gap-3 pt-4 border-t border-divider-border/60">
          <button
            type="button"
            onClick={handleReset}
            disabled={isSubmitting || editedDisplayName === null}
            className="h-10 px-5 text-sm font-semibold text-text-muted dark:text-slate-400 hover:text-yale-blue dark:hover:text-slate-100 transition-colors rounded-xl disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            Hủy bỏ
          </button>
          <button
            type="submit"
            disabled={isSubmitting || editedDisplayName === null}
            className="h-10 px-6 rounded-xl bg-cerulean hover:bg-baltic-blue text-white text-sm font-semibold shadow-xs flex items-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <div className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                <span>Đang lưu...</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>Lưu thay đổi</span>
              </>
            )}
          </button>
        </div>
      </form>
    </section>
  );
}
