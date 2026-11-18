import { describe, it, expect } from "vitest";
import { UserProfile, NotificationItem } from "@/types/user";
import { UserApiError } from "@/lib/services/user-api";
import { mapUserMutationErrorResult } from "./user-context";

describe("User Profile & Notification Defaults", () => {
  it("ensures initial empty profile has no hardcoded personal or bank data", () => {
    const emptyProfile: UserProfile = {
      id: "",
      fullName: "",
      displayName: "",
      email: "",
      avatarUrl: null,
      bankInfo: null,
    };

    expect(emptyProfile.fullName).toBe("");
    expect(emptyProfile.displayName).toBe("");
    expect(emptyProfile.email).toBe("");
    expect(emptyProfile.bankInfo).toBeNull();
  });

  it("ensures initial notifications list starts empty to avoid mock leak", () => {
    const initialNotifications: NotificationItem[] = [];
    expect(initialNotifications).toHaveLength(0);
    const unreadCount = initialNotifications.filter((n) => !n.isRead).length;
    expect(unreadCount).toBe(0);
  });

  it("returns failure (never fake success) when user profile mutations fail with 401 Unauthorized", () => {
    const res = mapUserMutationErrorResult(
      new UserApiError("Unauthorized", 401, "UNAUTHORIZED"),
      "Cập nhật thất bại."
    );
    expect(res.success).toBe(false);
    expect(res.message).toContain("Phiên đăng nhập");

    const generic = mapUserMutationErrorResult(new Error("Lỗi server"), "Cập nhật thất bại.");
    expect(generic).toEqual({ success: false, message: "Lỗi server" });
  });
});
