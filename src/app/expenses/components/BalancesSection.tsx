import { isSettledBalance } from "@/lib/settlement";
import { formatHKD } from "@/lib/formatHKD";
import { ChevronDown } from "lucide-react";
import { useTranslation } from "@/contexts/LanguageContext";
import { avatarStyle, getAvatarText } from "../constants";
import type { summarizeSpending } from "@/lib/settlement-records";
import type { Member } from "../types";

interface BalancesSectionProps {
  byMember: ReturnType<typeof summarizeSpending>["byMember"];
  meId: string | null;
  members: Member[];
  balances: Record<string, number>;
  expanded: boolean;
  onToggle: () => void;
}

// 結餘狀況：每位成員嘅淨結餘 + 墊支/消費比例條
export function BalancesSection({ meId, byMember, members, balances, expanded, onToggle }: BalancesSectionProps) {
  const { t } = useTranslation();

  const panelId = "balances-section-panel";

  return (
    <div className="mb-4 overflow-hidden rounded-2xl border border-white/10 bg-midnight-platform">
      <button
        onClick={onToggle}
        aria-expanded={expanded}
        aria-controls={panelId}
        className="flex w-full items-center justify-between p-4 transition-colors hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-route-cyan focus-visible:ring-inset"
      >
        <h3 className="font-bold text-cloud-white">{t.balances}</h3>
        <ChevronDown
          className={`w-5 h-5 text-mist-blue transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`}
        />
      </button>

      {expanded && (
        <div id={panelId} className="px-4 pb-4 space-y-2">
          <p className="text-xs text-mist-blue">{t.balanceNote}</p>
          {Object.entries(balances).map(([id, bal]) => {
            const member = members.find((m) => m.id === id);
            if (!member) return null;
            const settled = isSettledBalance(bal);
            const memberIdx = members.findIndex(m => m.id === id);

            const { totalPaid, totalConsumed, paidPercent, consumedPercent } = byMember[id];

            return (
              <div key={id} className="rounded-xl border border-white/5 bg-elevated-ink p-3">
                <div className="flex items-center gap-3 mb-2">
                  {/* Avatar */}
                  <div
                    className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full text-xs font-bold text-cloud-white"
                    style={avatarStyle(memberIdx)}
                  >
                    {getAvatarText(member.name)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap justify-between items-center gap-x-2">
                      <span className="min-w-0 break-all font-medium text-cloud-white">{member.name}{member.id === meId && t.youSuffix}</span>
                      <span className={`font-mono text-sm font-bold ${settled ? "text-mist-blue" : bal > 0 ? "text-route-cyan" : "text-route-magenta"}`}>
                        {settled ? t.even : `${bal > 0 ? t.status_get : t.status_pay} ${formatHKD(Math.abs(bal))}`}
                      </span>
                    </div>
                  </div>
                </div>
                {/* Visual bars */}
                <div className="grid grid-cols-[auto_1fr_auto] items-center gap-x-2 gap-y-1 sm:pl-12">
                  <div className="contents">
                    <span className="text-xs text-mist-blue">{t.totalAdvanced}</span>
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
                      <div className="h-full rounded-full bg-route-cyan/70 transition-all duration-500" style={{ width: `${paidPercent}%` }} />
                    </div>
                    <span className="text-right font-mono text-xs text-mist-blue">{formatHKD(totalPaid)}</span>
                  </div>
                  <div className="contents">
                    <span className="text-xs text-mist-blue">{t.totalSpent}</span>
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
                      <div className="h-full rounded-full bg-route-magenta/70 transition-all duration-500" style={{ width: `${consumedPercent}%` }} />
                    </div>
                    <span className="text-right font-mono text-xs text-mist-blue">{formatHKD(totalConsumed)}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
