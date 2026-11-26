"use client";

import * as React from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
  maxWidth?: "sm" | "md" | "lg" | "xl";
  zIndexClassName?: string;
}

export function Modal({
  isOpen,
  onClose,
  title,
  description,
  children,
  className,
  maxWidth = "md",
  zIndexClassName = "z-[100]",
}: ModalProps) {
  // Close topmost modal only when pressing ESC (stops propagation for nested modals)
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        e.stopPropagation();
        onClose();
      }
    };
    if (isOpen) {
      document.body.style.overflow = "hidden";
      window.addEventListener("keydown", handleKeyDown, true);
    }
    return () => {
      document.body.style.overflow = "unset";
      window.removeEventListener("keydown", handleKeyDown, true);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const maxWidths = {
    sm: "max-w-md",
    md: "max-w-[560px]", // 560px standard Stitch modal width
    lg: "max-w-2xl",
    xl: "max-w-4xl",
  };

  return (
    <div
      className={cn(
        "fixed inset-0 flex items-center justify-center p-4 sm:p-6 overflow-y-auto",
        zIndexClassName
      )}
      role="dialog"
      aria-modal="true"
    >
      {/* Scrim Overlay */}
      <div
        className="fixed inset-0 bg-[#070C18]/60 dark:bg-black/75 backdrop-blur-sm transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal Dialog Content */}
      <div
        className={cn(
          "relative w-full rounded-[24px] bg-white dark:bg-[#141C2E] p-6 sm:p-8 shadow-[0_20px_48px_rgba(24,78,119,0.22)] dark:shadow-[0_20px_48px_rgba(0,0,0,0.6)] border border-border-hairline dark:border-[#1E2A42] z-10 animate-in fade-in zoom-in-95 duration-200",
          maxWidths[maxWidth],
          className
        )}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            {title && (
              <h3 className="text-xl sm:text-2xl font-bold text-yale-blue dark:text-white tracking-tight">
                {title}
              </h3>
            )}
            {description && (
              <p className="text-sm text-text-muted dark:text-slate-400 mt-1">{description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-text-muted hover:bg-hover-row dark:hover:bg-[#1E293B] hover:text-yale-blue dark:hover:text-white transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-ocean-mist"
            aria-label="Đóng"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div>{children}</div>
      </div>
    </div>
  );
}
