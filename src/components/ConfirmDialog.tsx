"use client";

/** A clear yes or no before anything is destroyed. Uses the browser's own modal dialog. */
import { useEffect, useId, useRef } from "react";
import { keyButton, quietButton } from "@/lib/ui/styles";

type Props = {
  open: boolean;
  title: string;
  children: React.ReactNode;
  confirmLabel: string;
  cancelLabel: string;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

export function ConfirmDialog({ open, title, children, confirmLabel, cancelLabel, busy, onConfirm, onCancel }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) element.showModal();
    if (!open && element.open) element.close();
  }, [open]);

  return (
    <dialog
      ref={dialog}
      aria-labelledby={id}
      onCancel={(event) => {
        event.preventDefault();
        onCancel();
      }}
      className="m-auto w-[min(28rem,calc(100%-2rem))] rounded-[2rem] p-6 text-center text-ink backdrop:bg-ink/75"
    >
      <h2 id={id}>{title}</h2>
      <div className="mt-2">{children}</div>
      <div className="mt-6 flex flex-col gap-3">
        <button type="button" autoFocus className={keyButton} onClick={onCancel}>
          {cancelLabel}
        </button>
        <button type="button" disabled={busy} className={`${quietButton} border-problem! text-problem!`} onClick={onConfirm}>
          {confirmLabel}
        </button>
      </div>
    </dialog>
  );
}
