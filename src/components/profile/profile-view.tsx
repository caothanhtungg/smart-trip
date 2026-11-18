"use client";

import * as React from "react";
import Link from "next/link";
import { motion, type Variants } from "motion/react";
import { ArrowLeft } from "lucide-react";
import { useUserProfile } from "@/lib/user/user-context";
import { ProfileSidebar } from "./profile-sidebar";
import { ProfilePersonalSection } from "./profile-personal-section";
import { ProfileBankSection } from "./profile-bank-section";

const profileContainerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.05,
    },
  },
};

const profileItemVariants: Variants = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.35, ease: [0.16, 1, 0.3, 1] as const },
  },
};

export function ProfileView() {
  const { profile } = useUserProfile();
  const [activeSection, setActiveSection] = React.useState("thong-tin-ca-nhan");
  const hasBankSetup = Boolean(profile.bankInfo?.bankBin && profile.bankInfo?.accountNumber);

  const handleSelectSection = (sectionId: string) => {
    setActiveSection(sectionId);
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <motion.div
      variants={profileContainerVariants}
      initial="hidden"
      animate="visible"
      className="w-full max-w-[1200px] mx-auto px-4 sm:px-6 py-6 sm:py-10"
    >
      {/* Top Back Navigation to Trips */}
      <motion.div variants={profileItemVariants} className="mb-4">
        <Link
          href="/trips"
          className="inline-flex items-center gap-2 text-sm font-semibold text-text-muted hover:text-cerulean transition-colors group"
        >
          <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
          <span>Quay lại Chuyến đi của tôi</span>
        </Link>
      </motion.div>

      {/* Page Header */}
      <motion.div variants={profileItemVariants} className="flex flex-col gap-2 mb-6 sm:mb-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-yale-blue tracking-tight">
              Hồ sơ của tôi
            </h1>
            <p className="text-xs sm:text-sm text-text-muted mt-1 leading-relaxed">
              Quản lý thông tin cá nhân và phương thức nhận tiền chia sẻ chi phí trong các chuyến đi
            </p>
          </div>

          {/* Live bank status pill */}
          <div className="hidden md:flex items-center gap-2 px-3.5 py-1.5 bg-surface-card rounded-full border border-divider-border shadow-xs self-start md:self-auto">
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                hasBankSetup ? "bg-emerald animate-pulse" : "bg-functional-warning"
              }`}
            />
            <span className="text-xs font-semibold text-yale-blue">
              {hasBankSetup
                ? "Tài khoản nhận tiền: Đã thiết lập VietQR"
                : "Tài khoản nhận tiền: Chưa thiết lập ngân hàng"}
            </span>
          </div>
        </div>
      </motion.div>

      {/* 12-Column Responsive Workspace Layout */}
      <div className="grid grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* LEFT SIDE NAVIGATION (3 columns) */}
        <ProfileSidebar
          activeSection={activeSection}
          onSelectSection={handleSelectSection}
        />

        {/* RIGHT MAIN CONTENT (9 columns) */}
        <div className="col-span-12 lg:col-span-9 flex flex-col gap-6 sm:gap-8">
          {/* SECTION 1: Personal Information */}
          <motion.div variants={profileItemVariants}>
            <ProfilePersonalSection />
          </motion.div>

          {/* SECTION 2: Receiving Bank Account & VietQR */}
          <motion.div variants={profileItemVariants}>
            <ProfileBankSection />
          </motion.div>
        </div>
      </div>
    </motion.div>
  );
}
