import { describe, expect, it } from "vitest";
import { buildTripCardAvatarItems } from "./trip-card";
import type { TripMember } from "@/types/trip";

describe("TripCard avatar mapping", () => {
  it("maps each member avatarUrl to the AvatarGroup src field", () => {
    const members: TripMember[] = [
      {
        id: "member-1",
        name: "Linh Lê",
        role: "HOST",
        status: "ACTIVE",
        joinOrder: 1,
        avatarUrl: "https://lh3.googleusercontent.com/avatar.jpg",
        isNoAccount: false,
      },
      {
        id: "member-2",
        name: "Minh",
        role: "MEMBER",
        status: "ACTIVE",
        joinOrder: 2,
        avatarUrl: null,
        isNoAccount: true,
      },
    ];

    expect(buildTripCardAvatarItems(members)).toEqual([
      {
        id: "member-1",
        name: "Linh Lê",
        src: "https://lh3.googleusercontent.com/avatar.jpg",
        isNoAccount: false,
      },
      {
        id: "member-2",
        name: "Minh",
        src: null,
        isNoAccount: true,
      },
    ]);
  });
});
