import { SlowNotice } from "./SlowNotice";
import { ThemeToggle } from "./ThemeToggle";
import { useTranslation } from "@/contexts/LanguageContext";
import type { Dispatch, SetStateAction } from "react";
import { Loader2 } from "lucide-react";
import { avatarStyle, getAvatarText, MEMBER_NAME_EXAMPLES } from "../constants";

type RecentTrip = { code: string; name: string; date: string };

interface CreateTripScreenProps {
  joinCode: string;
  setJoinCode: Dispatch<SetStateAction<string>>;
  onJoin: () => void;
  recentTrips: RecentTrip[];
  setRecentTrips: Dispatch<SetStateAction<RecentTrip[]>>;
  onOpenTrip: (code: string) => void;
  tripName: string;
  setTripName: Dispatch<SetStateAction<string>>;
  memberNames: string[];
  setMemberNames: Dispatch<SetStateAction<string[]>>;
  onCreate: () => void;
  submitting: boolean;
}

export function CreateTripScreen({
  joinCode,
  setJoinCode,
  onJoin,
  recentTrips,
  setRecentTrips,
  onOpenTrip,
  tripName,
  setTripName,
  memberNames,
  setMemberNames,
  onCreate,
  submitting,
}: CreateTripScreenProps) {
  const { t, language, setLanguage } = useTranslation();
  return (
    <div className="min-h-dvh bg-night-asphalt px-4 pt-safe pb-20 text-cloud-white">
      <div className="mx-auto max-w-md pt-4 md:max-w-4xl">
        <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2 md:gap-x-10">
          <header className="flex items-start justify-between gap-2 md:row-span-2 md:pt-6">
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight">{t.appTitle}</h1>
              <p className="mt-2 text-sm text-mist-blue">{t.tagline}</p>
            </div>
            <div className="flex shrink-0 gap-2">
              <ThemeToggle />
              <button aria-label={t.switchLanguage} onClick={() => setLanguage(language === "zh" ? "en" : "zh")}
                className="size-11 shrink-0 rounded-full border border-white/20 text-sm font-bold text-route-cyan">
                {t.languageName}
              </button>
            </div>
          </header>
          <fieldset
            disabled={submitting}
            aria-labelledby="join-heading"
            className="min-w-0 rounded-tl-3xl rounded-br-3xl border-t-2 border-signal-amber bg-midnight-platform px-4 py-3"
          >
            <h2 id="join-heading" className="text-lg font-bold text-signal-amber">{t.haveCode}</h2>
            <p id="join-hint" className="mb-2 text-[13px] leading-5 text-mist-blue">{t.joinHint}</p>
            <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
              <input
                className="min-h-11 w-full min-w-0 rounded-xl border border-white/15 bg-night-asphalt px-3 py-2 text-center font-mono text-base uppercase tracking-widest placeholder:text-mist-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-route-cyan"
                placeholder={t.enterCode}
                aria-label={t.tripCode}
                aria-describedby="join-hint"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                maxLength={8}
                onKeyDown={(e) => e.key === "Enter" && onJoin()}
              />
              <button
                type="button"
                onClick={onJoin}
                className="min-h-11 rounded-xl bg-signal-amber px-5 font-bold text-night-asphalt transition-colors hover:bg-signal-amber/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-route-cyan"
              >
                {t.join}
              </button>
            </div>
          </fieldset>
          <fieldset disabled={submitting} className="min-w-0 rounded-tl-3xl rounded-br-3xl border-t-2 border-route-cyan bg-midnight-platform p-4">
            {/* #9: Recent trips */}
            {recentTrips.length > 0 && (
              <div className="mb-6">
                <div className="text-sm text-mist-blue mb-2">📋 {t.recent}</div>
                <div className="space-y-2">
                  {recentTrips.map(trip => (
                    <div
                      key={trip.code}
                      className="flex items-center bg-elevated-ink rounded-xl border border-white/15 hover:bg-white/5 transition-colors overflow-hidden"
                    >
                      <button
                        onClick={() => onOpenTrip(trip.code)}
                        className="flex-1 min-w-0 flex items-center justify-between p-3 text-left"
                        aria-label={t.openRecent(trip.name)}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="font-medium truncate">{trip.name}</div>
                          <div className="text-xs text-mist-blue font-mono">{trip.code}</div>
                        </div>
                        <div className="text-xs text-mist-blue flex-shrink-0 ml-2">{trip.date}</div>
                      </button>
                      <button
                        onClick={() => {
                          setRecentTrips(prev => {
                            const updated = prev.filter(t => t.code !== trip.code);
                            if (typeof window !== 'undefined') {
                              try {
                                localStorage.setItem('tripUtility_recentTrips', JSON.stringify(updated));
                              } catch {
                                // ignore (private mode / quota)
                              }
                            }
                            return updated;
                          });
                        }}
                        className="min-w-11 min-h-11 flex items-center justify-center text-mist-blue hover:text-red-400 hover:bg-red-500/10 transition-colors flex-shrink-0"
                        aria-label={t.removeRecent(trip.name)}
                        title={t.remove}
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <h2 className="mb-2 text-lg font-bold">{recentTrips.length ? t.orCreate : t.createTrip}</h2>
            <p className="mb-4 text-sm text-mist-blue">{t.firstStep}</p>

            <input
            className="text-base placeholder:text-mist-blue w-full p-4 bg-elevated-ink rounded-xl mb-4 border border-white/15"
            placeholder={t.tripNamePlaceholder}
            aria-label={t.tripName}
            value={tripName}
            onChange={(e) => setTripName(e.target.value)}
            />

            {/* #5: Member avatar preview */}
            {memberNames.some(n => n.trim()) && (
              <div className="flex flex-wrap gap-2 mb-3 px-1">
                {memberNames.filter(n => n.trim()).map((n, i) => (
                  <div
                    key={i}
                    className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold"
                    style={avatarStyle(i)}
                  >
                    {getAvatarText(n.trim())}
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-2 mb-6">
                {memberNames.map((n, i) => (
                <div key={i} className="flex gap-2">
                    <input
                        className="text-base placeholder:text-mist-blue min-w-0 flex-1 p-4 bg-elevated-ink rounded-xl border border-white/15"
                        placeholder={t.friendPlaceholder(i + 1, MEMBER_NAME_EXAMPLES[i % MEMBER_NAME_EXAMPLES.length])}
                        aria-label={t.friendName(i + 1)}
                        value={n}
                        onChange={(e) => {
                        const next = [...memberNames];
                        next[i] = e.target.value;
                        setMemberNames(next);
                        }}
                    />
                    {memberNames.length > 2 && (
                        <button
                          onClick={() => setMemberNames(memberNames.filter((_, idx) => idx !== i))}
                          className="min-w-11 px-4 py-3 bg-elevated-ink rounded-xl border border-white/15 text-red-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-route-cyan"
                          aria-label={t.removeFriend(i + 1)}
                        >
                          ✕
                        </button>
                    )}
                </div>
                ))}
            </div>

            <div className="flex gap-2">
                <button
                  onClick={() => setMemberNames([...memberNames, ""])}
                  className="min-w-11 min-h-11 px-4 py-3 bg-elevated-ink rounded-xl border border-white/15 text-mist-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-route-cyan"
                  aria-label={t.addMember}
                >
                    +
                </button>
                <button
                  onClick={onCreate}
                  disabled={submitting}
                  className="flex-1 min-h-11 py-3 bg-route-cyan text-night-asphalt rounded-xl font-bold hover:bg-route-cyan/90 transition-colors disabled:opacity-50 flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-route-cyan"
                >
                    {submitting ? <><Loader2 className="w-4 h-4 animate-spin" /> {t.creating}</> : t.startTrip}
                </button>
            </div>

            {submitting && <SlowNotice />}
            {/* 預告下一步：令建立完嗰版「記低旅程碼」唔會突兀，減少反射性撳走 */}
            <p className="mt-3 text-center text-xs text-mist-blue">
              {t.afterCreate}
            </p>
          </fieldset>
        </div>

          {/* Footer Branding */}
          <div className="mt-4 text-center">
            <a
              href="https://www.instagram.com/midlife_ai_hk"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-1.5 text-xs text-mist-blue hover:text-cloud-white transition-colors"
            >
              <span>{t.madeBy}</span>
              <span className="font-medium">@midlife_ai_hk</span>
            </a>
          </div>
      </div>
    </div>
  );
}
