"use client";

import React, { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";

interface ModalDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidthClass?: string;
  closeOnBackdropClick?: boolean;
}

/**
 * Accessible native <dialog> modal following Modern Web Guidance:
 * - Uses showModal() for top-layer, inert background, focus containment, and Esc dismissal.
 * - Uses closedby="any" + pointer-bounds fallback when closeOnBackdropClick is true.
 * - Never duplicates role="dialog" or aria-modal.
 */
export function ModalDialog({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidthClass = "w-[min(94vw,660px)]",
  closeOnBackdropClick = true,
}: ModalDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !closeOnBackdropClick) return;
    if ("closedBy" in HTMLDialogElement.prototype) return;

    // Fallback light dismiss when closedby isn't supported
    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };

    const handleDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const handleUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener("pointerdown", handleDown);
    dialog.addEventListener("pointerup", handleUp);
    return () => {
      dialog.removeEventListener("pointerdown", handleDown);
      dialog.removeEventListener("pointerup", handleUp);
    };
  }, [closeOnBackdropClick]);

  const handleClose = () => {
    const dialog = dialogRef.current;
    if (dialog) {
      dialog.returnValue = "";
    }
    onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: closeOnBackdropClick ? "any" : "closerequest" } as Record<
        string,
        string
      >)}
      onClose={handleClose}
      className={`${maxWidthClass} rounded-2xl border border-[#EADFCB] bg-white p-0 text-[#1E1B18] shadow-2xl`}
    >
      <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-[#EADFCB] bg-[#FFFDF7] px-5 py-4">
        <div>
          <h1
            id={titleId}
            className="font-devotional text-xl font-bold text-[#6B1616]"
          >
            {title}
          </h1>
          {subtitle ? (
            <p className="mt-0.5 text-sm text-[#57534E]">{subtitle}</p>
          ) : null}
        </div>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label="Close dialog"
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#EADFCB] bg-white text-[#57534E] hover:bg-[#FDF7EC] hover:text-[#6B1616]"
        >
          <X className="h-5 w-5" />
        </button>
      </div>
      <div className="p-5">{children}</div>
    </dialog>
  );
}
