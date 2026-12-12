import { useTranslation } from "@/contexts/LanguageContext";
import { useEffect, useRef } from "react";

interface FavoritesModalProps {
  onClose: () => void;
}

const TITLE_ID = "favorites-modal-title";

// 「如何收藏此 App」教學 modal
export function FavoritesModal({ onClose }: FavoritesModalProps) {
  const { t } = useTranslation();
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    closeButtonRef.current?.focus();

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
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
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
      className="fixed inset-0 bg-night-asphalt/80 flex items-center justify-center z-50 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby={TITLE_ID}
    >
      <div
        ref={dialogRef}
        className="bg-midnight-platform text-cloud-white rounded-2xl p-6 max-w-md w-full border border-white/15"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id={TITLE_ID} className="text-xl font-bold mb-4">{t.homeTitle}</h2>
        <div className="space-y-4 text-sm text-mist-blue">
          <div>
            <div className="font-semibold text-cloud-white mb-2">iOS</div>
            <ol className="list-decimal list-inside space-y-1 ml-2">
              <li>{t.tapShare} <span className="text-route-cyan">(↑)</span></li>
              <li>{t.choose} <strong>{t.homeAction}</strong></li>
            </ol>
          </div>
          <div>
            <div className="font-semibold text-cloud-white mb-2">Android</div>
            <ol className="list-decimal list-inside space-y-1 ml-2">
              <li>{t.androidMenu} <span className="text-route-cyan">(⋮)</span></li>
              <li>{t.choose} <strong>{t.installApp}</strong> {t.or} <strong>{t.homeAction}</strong></li>
            </ol>
          </div>
        </div>
        <button
          ref={closeButtonRef}
          onClick={onClose}
          className="w-full mt-6 py-3 bg-route-cyan text-night-asphalt rounded-xl font-bold hover:bg-route-cyan/90 transition-colors"
        >
          {t.understood}
        </button>
      </div>
    </div>
  );
}
