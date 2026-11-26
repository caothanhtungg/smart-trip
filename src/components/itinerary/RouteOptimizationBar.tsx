'use client';

import React, { useState } from 'react';
import { Sparkles, Loader2 } from 'lucide-react';
import { useToast } from '@/components/ui/toast';

interface RouteOptimizationBarProps {
  tripId: string;
  dayDate: string;
  itemCount: number;
  onOptimized: () => Promise<void>;
  isLocked?: boolean;
}

/**
 * Extracts a human-readable error message from standard API error envelopes or legacy responses.
 */
export function extractOptimizeErrorMessage(json: unknown): string {
  if (json && typeof json === 'object') {
    const obj = json as { error?: { message?: unknown }; message?: unknown };
    if (typeof obj.error?.message === 'string' && obj.error.message.trim()) {
      return obj.error.message;
    }
    if (typeof obj.message === 'string' && obj.message.trim()) {
      return obj.message;
    }
  }
  return 'Không thể tối ưu lộ trình';
}

export function RouteOptimizationBar({
  tripId,
  dayDate,
  itemCount,
  onOptimized,
  isLocked = false,
}: RouteOptimizationBarProps) {
  const [isOptimizing, setIsOptimizing] = useState(false);
  const { toast } = useToast();

  const handleOptimizeNow = async () => {
    if (itemCount <= 1 || isLocked || isOptimizing) return;

    setIsOptimizing(true);
    try {
      const res = await fetch(`/api/trips/${tripId}/itinerary/optimize`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dayDate }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(extractOptimizeErrorMessage(json));
      }

      await onOptimized();
      toast(
        `Đã tự động tối ưu tuyến đường cho ${itemCount} địa điểm theo khoảng cách ngắn nhất!`,
        'success'
      );
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Lỗi khi tối ưu lộ trình, vui lòng thử lại sau';
      toast(msg, 'error');
    } finally {
      setIsOptimizing(false);
    }
  };

  // Thiết kế tinh giản: Chỉ có nút "Tối ưu ngay" kèm trạng thái ngắn gọn, không rườm rà
  return (
    <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-2xl bg-white dark:bg-[#141C2E] border border-border-hairline dark:border-[#1E2A42] shadow-2xs">
      <div className="flex items-center gap-2 text-xs text-text-muted dark:text-slate-300 min-w-0">
        <Sparkles className="w-4 h-4 text-ocean-mist shrink-0" />
        <span className="truncate">
          {itemCount > 1
            ? `Tối ưu lộ trình: sắp xếp ${itemCount} địa điểm theo đường ngắn nhất`
            : 'Thêm từ 2 địa điểm trở lên để tối ưu thứ tự di chuyển'}
        </span>
      </div>

      <button
        type="button"
        disabled={itemCount <= 1 || isLocked || isOptimizing}
        onClick={handleOptimizeNow}
        className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0 ${
          itemCount <= 1 || isLocked
            ? 'bg-hover-row text-text-muted/60 cursor-not-allowed opacity-60'
            : 'bg-cerulean hover:bg-baltic-blue text-white shadow-2xs active:scale-95'
        }`}
        title={itemCount <= 1 ? 'Cần thêm từ 2 địa điểm trở lên' : 'Bấm để tối ưu tuyến đường ngay'}
      >
        {isOptimizing ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : (
          <Sparkles className="w-3.5 h-3.5 text-lime-cream" />
        )}
        <span>{isOptimizing ? 'Đang tối ưu...' : 'Tối ưu ngay'}</span>
      </button>
    </div>
  );
}
