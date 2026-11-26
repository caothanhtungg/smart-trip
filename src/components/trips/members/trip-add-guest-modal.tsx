"use client";

import * as React from "react";
import { Info } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CreateGuestMemberFormData, TripMember } from "@/types/trip";
import { validateGuestMemberForm } from "@/lib/members/validation";

interface TripAddGuestModalProps {
  isOpen: boolean;
  onClose: () => void;
  existingMembers: TripMember[];
  onAddGuest: (
    formData: CreateGuestMemberFormData
  ) => Promise<{ success: boolean; message?: string }> | { success: boolean; message?: string };
}

function TripAddGuestDialog({
  onClose,
  existingMembers,
  onAddGuest,
}: Omit<TripAddGuestModalProps, "isOpen">) {
  const [displayName, setDisplayName] = React.useState("");
  const [note, setNote] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const formData: CreateGuestMemberFormData = {
      displayName: displayName.trim(),
      note: note.trim() || undefined,
    };

    const validation = validateGuestMemberForm(formData, existingMembers);
    if (!validation.isValid) {
      setError(validation.errors.displayName || validation.errors.note || "Dữ liệu không hợp lệ");
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const res = await onAddGuest(formData);
      if (!res.success) {
        setError(res.message || "Không thể thêm thành viên");
        return;
      }

      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Đã có lỗi xảy ra khi thêm thành viên.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title="Thêm thành viên chưa có tài khoản"
      description="Thêm người tham gia để chia tiền mà không cần họ phải cài ứng dụng trước"
    >
      <form onSubmit={handleSubmit} className="space-y-4 py-2">
        {/* Name input */}
        <div className="space-y-1.5">
          <label htmlFor="guest-name" className="text-sm font-semibold text-yale-blue block">
            Tên hiển thị trong nhóm <span className="text-functional-negative">*</span>
          </label>
          <Input
            id="guest-name"
            type="text"
            placeholder="Ví dụ: Hoàng, Bác Hùng, Linh Em..."
            value={displayName}
            onChange={(e) => {
              setDisplayName(e.target.value);
              if (error) setError(null);
            }}
            maxLength={100}
            disabled={isSubmitting}
            autoFocus
            className="h-11"
          />
        </div>

        {/* Note input */}
        <div className="space-y-1.5">
          <label htmlFor="guest-note" className="text-sm font-semibold text-yale-blue block">
            Ghi chú <span className="text-text-muted font-normal text-xs">(Tùy chọn)</span>
          </label>
          <Input
            id="guest-note"
            type="text"
            placeholder="Ví dụ: Bạn của Tùng, Thanh toán tiền mặt..."
            value={note}
            onChange={(e) => {
              setNote(e.target.value);
              if (error) setError(null);
            }}
            maxLength={200}
            disabled={isSubmitting}
            className="h-11"
          />
        </div>

        {/* Error notification */}
        {error && (
          <div className="p-3 rounded-xl bg-functional-warning-bg border border-functional-warning/30 text-xs text-functional-negative font-medium">
            {error}
          </div>
        )}

        {/* Info callout */}
        <div className="p-3.5 bg-surface-container-low dark:bg-[#1E293B]/70 rounded-xl border border-divider-border dark:border-[#2E3C54] flex items-start gap-2.5 text-xs text-text-muted dark:text-slate-300 leading-relaxed">
          <Info className="w-4 h-4 text-cerulean dark:text-sky-400 shrink-0 mt-0.5" />
          <span>
            Thành viên này sẽ xuất hiện ngay trong danh sách chia tiền và công nợ của chuyến đi. Khi
            họ đăng ký tài khoản, họ có thể yêu cầu liên kết để nhận lại toàn bộ dữ liệu lịch sử.
          </span>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-3 pt-3 border-t border-border-hairline">
          <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
            Hủy
          </Button>
          <Button
            type="submit"
            variant="primary"
            disabled={isSubmitting}
            className="bg-cerulean hover:bg-baltic-blue"
          >
            {isSubmitting ? "Đang thêm..." : "Tạo thành viên"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export function TripAddGuestModal(props: TripAddGuestModalProps) {
  if (!props.isOpen) return null;
  return <TripAddGuestDialog key="add-guest-dialog" {...props} />;
}
