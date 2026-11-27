import { z } from "zod";

export const TravelModeSchema = z.enum(["driving", "cycling", "walking"], {
  errorMap: () => ({ message: "Chế độ di chuyển không hợp lệ." }),
});

export const CoordinatePairSchema = z.tuple([
  z.number().finite().min(-90, "Vĩ độ không hợp lệ.").max(90, "Vĩ độ không hợp lệ."),
  z.number().finite().min(-180, "Kinh độ không hợp lệ.").max(180, "Kinh độ không hợp lệ."),
]);

export const RouteActionSchema = z
  .object({
    action: z.literal("route"),
    mode: TravelModeSchema.default("driving"),
    waypoints: z
      .array(CoordinatePairSchema)
      .min(2, "Cần ít nhất 2 điểm dừng để tính tuyến đường.")
      .max(25, "Tối đa 25 điểm dừng mỗi lần định tuyến."),
  })
  .strict();

export const TableActionSchema = z
  .object({
    action: z.literal("table"),
    mode: TravelModeSchema.default("driving"),
    origins: z
      .array(CoordinatePairSchema)
      .min(1, "Cần ít nhất 1 điểm xuất phát.")
      .max(25, "Tối đa 25 điểm xuất phát."),
    destinations: z
      .array(CoordinatePairSchema)
      .min(1, "Cần ít nhất 1 điểm đích.")
      .max(25, "Tối đa 25 điểm đích."),
  })
  .strict();

export const RoutingRequestSchema = z.discriminatedUnion("action", [
  RouteActionSchema,
  TableActionSchema,
]);

export type RoutingRequestInput = z.infer<typeof RoutingRequestSchema>;
