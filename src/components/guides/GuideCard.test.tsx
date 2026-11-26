import * as React from "react";
import fs from "node:fs";
import path from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { TRAVEL_GUIDES } from "@/lib/guides/guide-data";
import { GuideCard } from "@/components/guides/GuideCard";

describe("GuideCard Dark Mode Contrast & SSR", () => {
  it("renders crisp white dark-mode title, readable dark summary, and dark dividers", () => {
    const html = renderToStaticMarkup(
      <GuideCard guide={TRAVEL_GUIDES[0]} onOpenDetail={vi.fn()} />,
    );

    // Title uses white in dark mode so it contrasts cleanly against #141C2E card background
    expect(html).toContain("dark:text-white");
    expect(html).toContain("dark:group-hover:text-[#38BDF8]");

    // Summary description uses high-contrast slate in dark mode
    expect(html).toContain("dark:text-slate-300");

    // Horizontal dividers inside card adapt cleanly in dark mode instead of stark white borders
    expect(html).toContain("dark:border-[#24314A]");
  });

  it("ensures GuidesPage summary header and empty state support Dark Mode contrast", () => {
    const source = fs.readFileSync(
      path.resolve(process.cwd(), "src/app/(app)/guides/page.tsx"),
      "utf8",
    );

    expect(source).toContain('text-[#184E77] dark:text-white">{filteredGuides.length}');
    expect(source).toContain("text-slate-600 dark:text-slate-300 font-medium");
    expect(source).toContain("bg-white dark:bg-[#141C2E] rounded-2xl border border-dashed border-slate-200 dark:border-[#24314A]");
  });
});
