'use client';

// Modal built on the native <dialog> element. showModal() gives us the focus
// trap, Escape-to-close, focus restoration, backdrop, and inertness of the page
// behind — all the things the previous hand-rolled div got wrong (plan finding
// C7) — with no Radix dependency.
import { useEffect, useRef } from 'react';
import { Button, type ButtonVariant } from '@/components/ui/button';

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  confirmingLabel,
  cancelLabel = 'Cancel',
  tone = 'danger',
  busy = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description?: React.ReactNode;
  confirmLabel: string;
  confirmingLabel?: string;
  cancelLabel?: string;
  tone?: ButtonVariant;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      // Escape and backdrop clicks both route through onCancel so the parent
      // stays the single source of truth for whether the dialog is open.
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onCancel();
      }}
      onClick={(e) => {
        if (e.target === ref.current && !busy) onCancel();
      }}
      className="m-auto w-[min(24rem,calc(100vw-3rem))] rounded-2xl bg-surface p-5 text-foreground shadow-xl backdrop:bg-black/40"
    >
      <h2 className="font-semibold">{title}</h2>
      {description && <div className="mt-1 text-sm text-muted">{description}</div>}
      <div className="mt-4 flex gap-2">
        <Button variant="outline" fullWidth disabled={busy} onClick={onCancel}>
          {cancelLabel}
        </Button>
        <Button variant={tone} fullWidth loading={busy} onClick={onConfirm}>
          {busy ? (confirmingLabel ?? confirmLabel) : confirmLabel}
        </Button>
      </div>
    </dialog>
  );
}
