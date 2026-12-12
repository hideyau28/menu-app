import { useEffect, useRef } from "react";
import { useTranslation } from "@/contexts/LanguageContext";
import type { Member } from "../types";

export function IdentitySheet({ members, onChoose, onSkip }: {
  members: Member[];
  onChoose: (id: string) => void;
  onSkip: () => void;
}) {
  const { t } = useTranslation();
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const panel = dialog.current!;
    panel.showModal();
    return () => panel.close();
  }, []);

  return (
    <dialog ref={dialog} aria-labelledby="identity-title" onCancel={onSkip}
      className="fixed inset-x-0 top-auto bottom-0 mx-auto max-h-[85dvh] w-full max-w-md overflow-y-auto overscroll-contain rounded-t-3xl bg-midnight-platform px-4 pb-8 text-cloud-white backdrop:bg-night-asphalt/70">
      <h2 id="identity-title" className="sticky top-0 bg-midnight-platform py-4 text-lg font-bold">{t.whoAmI}</h2>
      <div className="grid grid-cols-2 gap-2">
        {members.map(member => (
          <button key={member.id} className="min-h-11 break-all rounded-xl bg-elevated-ink p-2 text-base"
            onClick={() => onChoose(member.id)}>{member.name}</button>
        ))}
      </div>
      <button className="mt-2 min-h-11 w-full text-route-cyan" onClick={onSkip}>{t.chooseLater}</button>
    </dialog>
  );
}
