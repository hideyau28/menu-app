"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslation } from "@/contexts/LanguageContext";
import { unwrap } from "@/lib/action-result";
import { addMember, deleteMember, deleteTrip, regenerateTripCode, renameMember } from "../actions";
import type { Member, TripData } from "../types";
import { ConfirmModal } from "./ConfirmModal";

type Props = {
  meId: string | null;
  onChangeIdentity: () => void;
  trip: Pick<NonNullable<TripData>, "name" | "code" | "members">;
  reloadTrip: (deletedMemberId?: string) => Promise<boolean | undefined>;
  showToast: (message: string, type?: "success" | "error") => void;
  onClose: () => void;
  onRename: () => void;
  onCopy: () => void;
  onRotated: (code: string) => void;
};

function updateRecentTrips(code: string, replacement?: string) {
  const key = "tripUtility_recentTrips";
  try {
    const recent: { code: string; name: string; date: string }[] = JSON.parse(localStorage.getItem(key) ?? "[]");
    const updated = replacement
      ? recent.map(entry => entry.code === code ? { ...entry, code: replacement } : entry)
      : recent.filter(entry => entry.code !== code);
    localStorage.setItem(key, JSON.stringify(updated));
  } catch {
    // Storage may be unavailable. Still navigate after a committed change.
  }
  if (replacement || document.cookie.split(";").some(pair => pair.trim() === `last_trip_code=${code}`)) {
    document.cookie = `last_trip_code=${replacement ?? ""}; path=/; max-age=${replacement ? 2592000 : 0}; samesite=lax${location.protocol === "https:" ? "; secure" : ""}`;
  }
}

const field = "min-w-0 w-full rounded-xl border border-white/20 bg-night-asphalt p-3 text-base focus:border-route-cyan";
const action = "min-h-11 shrink-0 px-2 text-route-cyan disabled:opacity-40";
const danger = "min-h-11 w-full rounded-xl border border-red-400/40 text-red-400 disabled:opacity-40";

export function TripSettingsSheet({ meId, onChangeIdentity, trip, reloadTrip, showToast, onClose, onCopy, onRename, onRotated }: Props) {
  const { t } = useTranslation();
  const router = useRouter();
  const { code, members } = trip;
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<Member | null>(null);
  const [name, setName] = useState("");
  const [confirm, setConfirm] = useState<Member | "rotate" | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [typed, setTyped] = useState("");
  const panel = useRef<HTMLDivElement>(null);
  const closeConfirm = useCallback(() => setConfirm(null), []);

  useEffect(() => {
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panel.current?.focus();
    return () => {
      document.body.style.overflow = overflow;
    };
  }, []);

  useEffect(() => {
    if (confirm) return; // ConfirmModal owns focus and Escape until dismissed.
    if (!panel.current?.contains(document.activeElement)) panel.current?.focus();
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        if (!busy) onClose();
      }
      if (event.key !== "Tab") return;
      const items = panel.current?.querySelectorAll<HTMLElement>("button:enabled, input:enabled");
      if (!items?.length) return;
      const target = event.shiftKey ? items[items.length - 1] : items[0];
      const edge = event.shiftKey ? items[0] : items[items.length - 1];
      if (document.activeElement === edge || document.activeElement === panel.current ||
          !panel.current?.contains(document.activeElement)) {
        event.preventDefault();
        target.focus();
      }
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [busy, confirm, onClose]);

  async function run(change: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    try {
      await change();
    } catch (error) {
      const message = error instanceof Error ? t.settingsErrors[error.message] : undefined;
      showToast(message ?? t.settingsFailed, "error");
    } finally {
      setBusy(false);
    }
  }

  function changeMember(change: () => Promise<unknown>, reset: () => void, deletedMemberId?: string) {
    return run(async () => {
      await change();
      reset();
      if (await reloadTrip(deletedMemberId)) showToast(t.membersUpdated);
      else showToast(t.membersRefreshFailed, "error");
    });
  }

  function finishTrip(next?: string) {
    updateRecentTrips(code, next);
    if (next) onRotated(next);
    router.replace(next ? `/expenses?code=${next}` : "/expenses");
    showToast(next ? t.codeChanged : t.tripDeleted);
    onClose();
  }

  return (
    <div onClick={event => {
      if (event.target === event.currentTarget && !busy && !confirm) onClose();
    }} className="fixed inset-0 z-50 flex items-end justify-center bg-night-asphalt/70 sm:items-center">
      <div ref={panel} role="dialog" aria-modal="true" aria-labelledby="settings-title" tabIndex={-1}
        inert={!!confirm}
        className="max-h-[92dvh] w-full max-w-md overflow-y-auto overscroll-contain rounded-t-3xl bg-midnight-platform px-4 pb-10 outline-none sm:rounded-3xl">
        <header className="sticky top-0 flex items-center justify-between bg-midnight-platform py-2">
          <h2 id="settings-title" className="text-lg font-bold">{t.tripSettings}</h2>
          <button className={action} disabled={busy} onClick={onClose}>{t.closeSettings}</button>
        </header>
        <button disabled={busy} onClick={onChangeIdentity}
          className="mb-3 min-h-11 w-full break-all rounded-xl bg-elevated-ink px-3 text-left font-semibold text-route-cyan">
          {t.identity(members.find(member => member.id === meId)?.name)}
        </button>
        <div className="mb-4 rounded-xl bg-elevated-ink p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate font-semibold">{trip.name}</span>
            <button disabled={busy} className={action} onClick={onRename}>{t.renameTrip}</button>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono tracking-widest">{code}</span>
            <button disabled={busy} className={action} onClick={onCopy}>{t.copyCode}</button>
          </div>
          <p className="text-sm text-mist-blue">{t.shareWarning}</p>
        </div>
        <fieldset disabled={busy} className="min-w-0 space-y-3">
          <legend className="mb-2 font-semibold text-mist-blue">{t.membersTitle}</legend>
          <ul className="divide-y divide-white/10">
            {members.map(member => (
              <li key={member.id} className="py-1">
                {editing?.id === member.id ? (
                  <form className="flex items-center gap-1" onSubmit={event => {
                    event.preventDefault();
                    void changeMember(async () => unwrap(await renameMember(code, member.id, editing.name)), () => setEditing(null));
                  }}>
                    <input autoFocus aria-label={t.memberName} className={field} maxLength={20}
                      value={editing.name} onChange={event => setEditing({ ...member, name: event.target.value })} />
                    <button className={action} disabled={!editing.name.trim()}>{t.saveName}</button>
                    <button className={action} type="button" onClick={() => setEditing(null)}>{t.cancel}</button>
                  </form>
                ) : (
                  <div className="flex items-center gap-2">
                    <span className="min-w-0 flex-1 break-all">{member.name}</span>
                    <button className={action} onClick={() => setEditing(member)}>{t.renameMember}</button>
                    <button className="min-h-11 px-2 text-red-400" onClick={() => setConfirm(member)}>{t.delete}</button>
                  </div>
                )}
              </li>
            ))}
          </ul>
          <form className="flex gap-2" onSubmit={event => {
            event.preventDefault();
            void changeMember(async () => unwrap(await addMember(code, name)), () => setName(""));
          }}>
            <input className={field} maxLength={20} value={name} placeholder={t.memberName}
              aria-label={t.memberName} onChange={event => setName(event.target.value)} />
            <button className={action} disabled={!name.trim()}>{t.addMember}</button>
          </form>
          <hr className="my-5 border-white/10" />
          <button className="mb-6 block min-h-11 w-full rounded-xl border border-white/20 bg-elevated-ink text-cloud-white" onClick={() => setConfirm("rotate")}>{t.changeCode}</button>
          {deleting ? (
            <div className="space-y-3">
              <label className="block text-sm" htmlFor="confirm-trip">{t.deleteTripBody}
                <strong className="block break-all py-1 text-base">{trip.name}</strong>
              </label>
              <input id="confirm-trip" className={field} autoFocus autoComplete="off" value={typed}
                onChange={event => setTyped(event.target.value)} />
              <div className="flex gap-2">
                <button className={action} onClick={() => { setDeleting(false); setTyped(""); }}>{t.cancel}</button>
                <button disabled={typed !== trip.name} className={danger} onClick={() => run(async () => {
                  unwrap(await deleteTrip(code, typed));
                  finishTrip();
                })}>{t.deleteTrip}</button>
              </div>
            </div>
          ) : <button className={danger} onClick={() => setDeleting(true)}>{t.deleteTrip}</button>}
        </fieldset>
      </div>
      {confirm && (
        <ConfirmModal
          danger={confirm !== "rotate"}
          title={confirm === "rotate" ? t.changeCode : t.deleteMember}
          message={confirm === "rotate" ? t.changeCodeBody : t.deleteMemberPrompt(confirm.name)}
          confirmLabel={confirm === "rotate" ? t.confirmCode : t.delete}
          onClose={closeConfirm}
          onConfirm={() => confirm === "rotate"
            ? run(async () => finishTrip(unwrap(await regenerateTripCode(code))))
            : changeMember(async () => unwrap(await deleteMember(code, confirm.id)), () => setEditing(null), confirm.id)}
        />
      )}
    </div>
  );
}
