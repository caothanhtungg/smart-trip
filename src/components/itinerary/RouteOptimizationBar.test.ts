import { describe, expect, it } from "vitest";
import { extractOptimizeErrorMessage } from "./RouteOptimizationBar";

describe("RouteOptimizationBar error parsing", () => {
  it("extracts nested error.message returned by handleApiError", () => {
    const body = {
      success: false,
      error: {
        code: "BAD_REQUEST",
        message: "Chỉ có thể tối ưu lộ trình khi chuyến đi đang ở trạng thái lên kế hoạch.",
      },
    };
    expect(extractOptimizeErrorMessage(body)).toBe(
      "Chỉ có thể tối ưu lộ trình khi chuyến đi đang ở trạng thái lên kế hoạch."
    );
  });

  it("falls back to top-level message and then default message", () => {
    expect(extractOptimizeErrorMessage({ message: "Lỗi riêng" })).toBe("Lỗi riêng");
    expect(extractOptimizeErrorMessage({})).toBe("Không thể tối ưu lộ trình");
    expect(extractOptimizeErrorMessage(null)).toBe("Không thể tối ưu lộ trình");
  });
});
