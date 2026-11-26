import { describe, expect, it } from "vitest";
import {
  buildFocusMapPopupHtml,
  buildMapPointPopupHtml,
  buildRoadsidePoiPopupHtml,
} from "./map-popup";

describe("map-popup security and rendering", () => {
  it("escapes XSS payloads in focus map popup name", () => {
    const html = buildFocusMapPopupHtml('<img src=x onerror="alert(1)">');
    expect(html).not.toContain("<img");
    expect(html).not.toContain("<script");
    expect(html).toContain("&lt;img src=x onerror=&quot;alert(1)&quot;&gt;");
  });

  it("escapes Stored XSS payloads across map point fields and resolves fallback photo URL cleanly", () => {
    const html = buildMapPointPopupHtml({
      title: 'Hồ Xuân Hương <script>alert("xss")</script>',
      address: '<svg onload=alert(1)> Đà Lạt',
      weather: {
        tempC: 22,
        condition: "rainy",
        labelVi: 'Mưa rào <b onclick="evil()">nhẹ</b>',
        isOutdoorWarning: true,
        warningMessage: '<img src=x onerror=alert(document.cookie)>',
      },
    });

    expect(html).not.toContain("[object Object]");
    expect(html).toMatch(/\/images\/destinations\/|https:\/\/images\.unsplash\.com\//);
    expect(html).not.toContain("<script>");
    expect(html).not.toContain("<svg");
    expect(html).not.toContain("<img");
    expect(html).toContain("&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;");
    expect(html).toContain("&lt;img src=x onerror=alert(document.cookie)&gt;");
  });

  it("drops unsafe javascript: or CSS injection photoUrl values", () => {
    const jsUrlHtml = buildMapPointPopupHtml({
      title: "An toàn",
      photoUrl: "javascript:alert(1)",
    });
    expect(jsUrlHtml).not.toContain("javascript:");

    const breakoutHtml = buildMapPointPopupHtml({
      title: "Breakout",
      photoUrl: "https://example.com/a.jpg');background:url('javascript:alert(1)",
    });
    expect(breakoutHtml).not.toContain("background:url('javascript");
  });

  it("escapes Stored XSS payloads in roadside POI fields and sanitizes tel: href", () => {
    const html = buildRoadsidePoiPopupHtml({
      id: "poi-1",
      type: "gas_station",
      name: '<script>fetch("https://evil.test")</script>Petrolimex',
      brand: '<img src=x onerror=alert(2)>',
      address: '123 Lê Lợi <iframe src="javascript:alert(3)">',
      phone: '0909 123 456" onmouseover="evil()',
      latitude: 11.94,
      longitude: 108.45,
    });

    expect(html).not.toContain("<script>");
    expect(html).not.toContain("<img");
    expect(html).not.toContain("<iframe");
    expect(html).not.toContain('" onmouseover=');
    expect(html).toContain('href="tel:0909123456"');
    expect(html).toContain("&lt;script&gt;");
  });
});
