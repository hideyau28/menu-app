import { useEffect, useRef, useState } from "react";
import { useTranslation } from "@/contexts/LanguageContext";

// 揀完類別彈出嚟：入記錄名（例如「一蘭拉麵」）或者跳過。
// 放喺畫面上半部，等 iPhone 鍵盤彈出嚟都唔會遮住。
export function NameSheet({ icon, categoryLabel, initialName, onSave, onSkip }: {
  icon: string;
  categoryLabel: string;
  initialName: string;
  onSave: (name: string) => void;
  onSkip: () => void;
}) {
  const { t } = useTranslation();
  const dialog = useRef<HTMLDialogElement>(null);
  const [value, setValue] = useState(initialName);
  useEffect(() => {
    const panel = dialog.current!;
    panel.showModal();
    return () => panel.close();
  }, []);

  return (
    <dialog ref={dialog} aria-labelledby="name-sheet-title" onCancel={onSkip}
      className="fixed inset-x-0 top-[12dvh] mx-auto w-[calc(100%-2rem)] max-w-md rounded-2xl bg-midnight-platform p-4 text-cloud-white backdrop:bg-night-asphalt/70">
      <form onSubmit={(e) => { e.preventDefault(); onSave(value.trim()); }}>
        <h2 id="name-sheet-title" className="mb-3 text-lg font-bold">
          <span aria-hidden="true">{icon}</span> {categoryLabel} · {t.nameSheetTitle}
        </h2>
        <label className="block">
          <span className="sr-only">{t.expenseName}</span>
          <input
            type="text"
            autoFocus
            enterKeyHint="done"
            maxLength={50}
            placeholder={t.expenseNamePh}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className="h-[48px] w-full rounded-xl border border-white/10 bg-elevated-ink px-3 text-base font-medium text-cloud-white placeholder:text-mist-blue focus:border-route-cyan focus:outline-none focus-visible:ring-2 focus-visible:ring-route-cyan"
          />
        </label>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button type="button" onClick={onSkip}
            className="min-h-11 rounded-xl border border-white/10 text-mist-blue hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-route-cyan">
            {t.skip}
          </button>
          <button type="submit"
            className="min-h-11 rounded-xl bg-route-cyan font-bold text-night-asphalt focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-route-cyan focus-visible:ring-offset-2 focus-visible:ring-offset-midnight-platform">
            {t.confirm}
          </button>
        </div>
      </form>
    </dialog>
  );
}
