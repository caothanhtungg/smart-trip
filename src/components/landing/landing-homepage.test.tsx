import * as React from "react";
import { renderToString } from "react-dom/server";
import { describe, it, expect, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";

vi.mock("next/image", () => ({
  default: (props: Record<string, unknown>) => {
    const { src, alt, className } = props;
    return React.createElement("img", {
      src: typeof src === "string" ? src : "",
      alt: typeof alt === "string" ? alt : "",
      className: typeof className === "string" ? className : undefined,
    });
  },
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...rest
  }: {
    href: string;
    children: React.ReactNode;
    [key: string]: unknown;
  }) => React.createElement("a", { href, ...rest }, children),
}));

import LandingPage from "@/app/(public)/page";
import { ThemeProvider } from "@/lib/theme/theme-context";
import { ToastProvider } from "@/components/ui/toast";
import { AnimateUIProvider } from "@animate-ui/react/provider";
import { LegalModal } from "@/components/layout/LegalModal";
import { Modal } from "@/components/ui/modal";

function renderFullHomepageHtml(): string {
  return renderToString(
    <ThemeProvider>
      <ToastProvider>
        <AnimateUIProvider>
          <LandingPage />
        </AnimateUIProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

describe("Homepage Interactive & Structural Integrity", () => {
  it("renders the entire homepage cleanly on SSR with all sections and zero crashes", () => {
    const html = renderFullHomepageHtml();
    expect(html.length).toBeGreaterThan(5000);

    // Every anchor link target must exist and appear exactly once (no duplicate IDs)
    const sectionIds = ["tinh-nang", "kich-ban", "cach-hoat-dong", "faq"];
    for (const id of sectionIds) {
      const matches = html.match(new RegExp(`id="${id}"`, "g")) ?? [];
      expect(matches, `Section id="${id}" should appear exactly once`).toHaveLength(1);
    }

    // Hero static compact headline & subtitle render cleanly without removed Hero clutter
    expect(html).toContain("Đi chung, chia gọn.");
    expect(html).toContain("Hết lo tính toán sau chuyến đi.");
    expect(html).toContain(
      "Lập lịch trình theo ngày, chia chi phí linh hoạt và tất toán công nợ nhóm qua mã VietQR."
    );
    expect(html).not.toContain("Ứng dụng du lịch nhóm thông minh thế hệ mới");
    expect(html).not.toContain("Mọi ngân hàng Napas 24/7");
    expect(html).not.toContain("Đối soát VietQR Napas 24/7 tức thì");
    expect(html).not.toContain("100% Khớp");

    // Header & Hero primary interactive controls render as real buttons/links
    expect(html).toContain('aria-label="Đổi giao diện sáng tối"');
    expect(html).toContain('aria-label="Mở menu"');
    expect(html).toContain('href="#tinh-nang"');
    expect(html).toContain('href="#kich-ban"');
    expect(html).toContain('href="#cach-hoat-dong"');
    expect(html).toContain('href="#faq"');
    expect(html).toContain('href="/guides"');
    expect(html).toContain('href="/login"');

    // Bento interactive toggles & sample receipt modal button
    expect(html).toContain("Chưa rút gọn");
    expect(html).toContain("Đã rút gọn tối ưu");
    expect(html).toContain("Xem ảnh gốc");

    // Trip scenarios tabs
    expect(html).toContain("Nhóm bạn thân");
    expect(html).toContain("Team building công ty");
    expect(html).toContain("Du lịch gia đình");

    // Travel inspiration category pills, mobile rail pagination, and prefilled schedule links
    expect(html).toContain("Tất cả điểm đến");
    expect(html).toContain("Biển đảo ngọc");
    expect(html).toContain('href="/trips/new?destination=');
    expect(html).toContain("Xem mục 1/");

    // HowItWorks Sticky Scrollytelling steps & interactive index selectors
    expect(html).toContain("4 bước cho một chuyến đi thảnh thơi");
    expect(html).toContain("Lập nhóm &amp; mời bạn");
    expect(html).toContain("Chốt sổ &amp; VietQR");

    // FAQ accordion buttons
    expect(html).toContain('aria-expanded="true"');
    expect(html).toContain('aria-expanded="false"');

    // Footer legal buttons (not dead spans)
    expect(html).toContain("Chính sách bảo mật dữ liệu");
    expect(html).toContain("Điều khoản sử dụng dịch vụ");
    expect(html).toContain("Hỗ trợ &amp; Liên hệ");
  });

  it("renders LegalModal cleanly for privacy, terms, and contact", () => {
    for (const type of ["privacy", "terms", "contact"] as const) {
      const modalHtml = renderToString(<LegalModal type={type} onClose={() => {}} />);
      expect(modalHtml).toContain('role="dialog"');
      expect(modalHtml).toContain('aria-modal="true"');
      expect(modalHtml).toContain("Đóng lại");
    }

    expect(renderToString(<LegalModal type={null} onClose={() => {}} />)).toBe("");
  });

  it("renders UI Modal dialog cleanly when open and null when closed", () => {
    const closedHtml = renderToString(
      <Modal isOpen={false} onClose={() => {}} title="Hidden">
        <p>Hidden body</p>
      </Modal>
    );
    expect(closedHtml).toBe("");

    const openHtml = renderToString(
      <Modal isOpen={true} onClose={() => {}} title="Hóa đơn mẫu">
        <p>Nội dung mẫu</p>
      </Modal>
    );
    expect(openHtml).toContain('role="dialog"');
    expect(openHtml).toContain("Hóa đơn mẫu");
    expect(openHtml).toContain("Nội dung mẫu");
  });

  it("contains no known CSS/Motion regressions in landing source files", () => {
    const files = [
      "src/app/(public)/page.tsx",
      "src/components/ui/ribbon-glow.tsx",
      "src/components/landing/landing-ribbon-backdrop.tsx",
      "src/components/landing/landing-header.tsx",
      "src/components/landing/mobile-card-rail.tsx",
      "src/components/landing/how-it-works-scrollytelling.tsx",
      "src/components/landing/bento-features.tsx",
      "src/components/landing/trip-scenarios.tsx",
      "src/components/landing/travel-inspiration.tsx",
      "src/components/landing/travel-prep-strip.tsx",
      "src/components/landing/travel-story-banner.tsx",
      "src/components/landing/landing-faq.tsx",
      "src/components/landing/landing-cta-banner.tsx",
      "src/components/landing/landing-footer.tsx",
    ];

    for (const relPath of files) {
      const absPath = path.resolve(process.cwd(), relPath);
      const src = fs.readFileSync(absPath, "utf8");
      expect(src, `${relPath} should not use undefined bg-emerald`).not.toMatch(/\bbg-emerald(?![-\w])/);
      expect(src, `${relPath} should not double-wrap blur(blur(...))`).not.toContain("blur(blur(");
      expect(src, `${relPath} should not pass transform: scale(...) string to whileTap`).not.toContain(
        "whileTap={{ transform:"
      );
      // text-yale-blue in globals.css has higher specificity (0,2,1) under html.dark than Tailwind dark:text-*, so never pair with dark:text-slate-9*
      for (const line of src.split("\n")) {
        if (line.includes("text-lime-cream")) {
          expect(line, `${relPath} line with text-lime-cream must include dark:text- override`).toContain(
            "dark:text-"
          );
        }
        if (line.includes("text-yale-blue") && /dark:text-(?:slate-9|black)/.test(line)) {
          throw new Error(
            `${relPath} pairs text-yale-blue with dark:text-slate-9*/black, which gets overridden by html.dark .text-yale-blue`
          );
        }
      }
      // Magnetic applies inline style={{ display: "inline-block" }}, which overrides Tailwind responsive hidden utilities
      expect(src, `${relPath} must not put hidden directly on <Magnetic>`).not.toMatch(
        /<Magnetic[^>]*className="[^"]*\bhidden\b[^"]*"/
      );
    }

    // Hero <video> must not nest <Image fill> or flash an unrelated poster image on reload
    const pageSrc = fs.readFileSync(path.resolve(process.cwd(), "src/app/(public)/page.tsx"), "utf8");
    expect(pageSrc).not.toMatch(/<video[\s\S]*<Image[\s\S]*<\/video>/);
    expect(pageSrc).not.toContain('poster="/images/destinations/ha-long/vinh-ha-long-cover.jpg"');

    // SmartTripAnimatedLogo arrow hover uses spring physics and must stay <= 2 keyframes
    const logoSrc = fs.readFileSync(
      path.resolve(process.cwd(), "src/components/brand/smart-trip-animated-logo.tsx"),
      "utf8"
    );
    expect(logoSrc).not.toMatch(/arrowVariants[\s\S]*\[0,\s*6,/);

    // RibbonGlow must stay responsive cleanly without hard-coded 1200px viewport overflow
    const ribbonSrc = fs.readFileSync(path.resolve(process.cwd(), "src/components/ui/ribbon-glow.tsx"), "utf8");
    expect(ribbonSrc).not.toContain("minWidth: 1200");
    expect(ribbonSrc).not.toContain("eslint-disable");
  });
});
