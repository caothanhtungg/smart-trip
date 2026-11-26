import * as React from "react";
import fs from "node:fs";
import path from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ThemeProvider } from "@/lib/theme/theme-context";
import LoginPage from "@/app/(public)/login/page";

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
  }),
}));

describe("Login & Signup Page Ribbon Glow Integration", () => {
  it("renders LoginPage on SSR with RibbonGlow canvas backdrop and auth headings", () => {
    const html = renderToStaticMarkup(
      <ThemeProvider>
        <LoginPage />
      </ThemeProvider>,
    );

    expect(html).toContain("<canvas");
    expect(html).toContain("Đăng nhập");
    expect(html).toContain("Đăng ký");
  });

  it("replaces static blur-3xl blobs with ReducedMotion-wrapped LandingRibbonBackdrop", () => {
    const source = fs.readFileSync(
      path.resolve(process.cwd(), "src/app/(public)/login/page.tsx"),
      "utf8",
    );

    expect(source).toContain("LandingRibbonBackdrop");
    expect(source).toContain("<ReducedMotionConfig>");
    expect(source).not.toContain("Ambient background glows");
    expect(source).not.toContain("bg-lime-cream/40 dark:bg-sky-500/10");
    expect(source).toContain("overflow-x-clip");
    expect(source).toContain("backdrop-blur-xl");
    expect(source).toContain("bg-white/90");
    expect(source).toContain("dark:bg-[#111827]/85");
  });
});
