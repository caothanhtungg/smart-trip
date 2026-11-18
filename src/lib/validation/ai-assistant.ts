import { z } from "zod";

export const AITripContextSchema = z.object({
  id: z.string().trim().max(100, "Mã chuyến đi tối đa 100 ký tự").optional(),
  title: z.string().trim().max(150, "Tên chuyến đi tối đa 150 ký tự").optional(),
  destination: z.string().trim().max(150, "Điểm đến tối đa 150 ký tự").optional(),
  startDate: z.string().trim().max(20, "Ngày bắt đầu không hợp lệ").optional(),
  endDate: z.string().trim().max(20, "Ngày kết thúc không hợp lệ").optional(),
  memberCount: z.number().int().min(1).max(200, "Số thành viên tối đa 200").optional(),
});

export const AIAssistantRequestSchema = z.object({
  message: z
    .string({ required_error: "Vui lòng nhập câu hỏi" })
    .trim()
    .min(1, "Câu hỏi không được để trống")
    .max(500, "Câu hỏi tối đa 500 ký tự"),
  tripContext: AITripContextSchema.optional(),
});

export const GlobalAIAssistantSchema = AIAssistantRequestSchema.extend({
  destination: z.string().trim().max(150, "Điểm đến tối đa 150 ký tự").optional(),
});

export type AIAssistantRequestInput = z.infer<typeof AIAssistantRequestSchema>;
export type GlobalAIAssistantInput = z.infer<typeof GlobalAIAssistantSchema>;
