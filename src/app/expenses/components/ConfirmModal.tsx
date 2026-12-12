import { useEffect, useRef } from "react";
import { useTranslation } from "@/contexts/LanguageContext";
import { Trash2 } from "lucide-react";

interface ConfirmModalProps {
  danger?: boolean;
  title?: string;
  confirmLabel?: string;
  message: string;
  children?: React.ReactNode;
  confirmDisabled?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

const TITLE_ID = "confirm-modal-title";

export function ConfirmModal({ danger, title, confirmLabel, children, confirmDisabled, message, onConfirm, onClose }: ConfirmModalProps) {
  const { t } = useTranslation();
  const dialogRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    cancelRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        onClose();
        return;
      }
      if (e.key === "Tab") {
        const container = dialogRef.current;
        if (!container) return;
        const focusable = container.querySelectorAll<HTMLElement>(
          'button:not(:disabled), [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      previouslyFocused?.focus();
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 bg-night-asphalt/70 z-50 flex items-center justify-center p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby={TITLE_ID}
    >
      <div
        ref={dialogRef}
        className="bg-midnight-platform text-cloud-white border border-white/15 rounded-2xl w-full max-w-sm max-h-[90dvh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-5 flex flex-col items-center text-center">
          {!title && <div className="w-12 h-12 rounded-full bg-red-500/15 flex items-center justify-center mb-3">
            <Trash2 className="w-6 h-6 text-red-400" aria-hidden="true" />
          </div>}
          <h2 id={TITLE_ID} className="max-w-full break-words text-base font-semibold">
            {title ?? message}
          </h2>
          <div className="max-w-full text-sm text-mist-blue mt-2 break-words">{title ? message : t.irreversible}</div>
          {children}
        </div>
        <div className="flex border-t border-white/15">
          <button
            ref={cancelRef}
            onClick={onClose}
            className="flex-1 py-3 text-route-cyan font-medium border-r border-white/15 active:bg-white/10"
          >
            {t.cancel}
          </button>
          <button
            disabled={confirmDisabled}
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className={`flex-1 py-3 font-bold disabled:opacity-50 active:bg-white/10 ${title && !danger ? "bg-route-cyan text-night-asphalt" : "text-red-400"}`}
          >
            {confirmLabel ?? t.deleteConfirm}
          </button>
        </div>
      </div>
    </div>
  );
}
