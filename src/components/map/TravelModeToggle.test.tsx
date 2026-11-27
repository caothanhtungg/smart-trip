import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { TravelModeToggle } from "./TravelModeToggle";

describe("TravelModeToggle", () => {
  it("renders all 3 OSM travel modes safely in SSR with radiogroup semantics", () => {
    const html = renderToStaticMarkup(
      <TravelModeToggle mode="cycling" onChange={vi.fn()} />
    );

    expect(html).toContain('role="radiogroup"');
    expect(html).toContain("Lái xe");
    expect(html).toContain("Xe đạp");
    expect(html).toContain("Đi bộ");
    expect(html).toContain('aria-checked="true"');
  });
});
