import { formatHKD } from "@/lib/formatHKD";
import { useState } from "react";
import { ChevronDown, ArrowRight, ArrowLeftRight } from "lucide-react";
import { useTranslation } from "@/contexts/LanguageContext";
import { avatarStyle, getAvatarText } from "../constants";
import { ConfirmModal } from "./ConfirmModal";
import type { Member } from "../types";

export type Settlement = { from: string; to: string; fromId: string; toId: string; amount: number; amountHKD: number };

interface SettlementSectionProps {
  settlements: Settlement[];
  meId: string | null;
  members: Member[];
  onRecordPayment: (settlement: Settlement) => void;
  onRefresh?: () => Promise<boolean | undefined>;
  disabled: boolean;
  expanded: boolean;
  onToggle: () => void;
}

// 建議還款方案：最少交易結算 + 記錄還款
export function SettlementSection({
  meId,
  settlements,
  members,
  onRecordPayment,
  onRefresh,
  disabled,
  expanded,
  onToggle,
}: SettlementSectionProps) {
  const { t } = useTranslation();

  const [refreshing, setRefreshing] = useState(false);
  const panelId = "settlement-section-panel";

  const [selected, setSelected] = useState<Settlement | null>(null);
  const payment = settlements.find(s => s.fromId === selected?.fromId &&
    s.toId === selected.toId && s.amount === selected.amount);
  const statusText = settlements.length ? t.pendingPayments(settlements.length) : t.allSettled;

  return (
    <div className="mb-4 overflow-hidden rounded-2xl border border-route-magenta/25 bg-midnight-platform">
      <h3>
        <button
          onClick={onToggle}
          aria-expanded={expanded}
          aria-controls={panelId}
          className="flex w-full min-h-11 items-center justify-between p-4 transition-colors hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-route-magenta focus-visible:ring-inset"
        >
          <span className="flex flex-wrap items-center gap-2">
            <ArrowLeftRight className="h-4 w-4 text-route-magenta" aria-hidden="true" />
            <span className="font-bold text-cloud-white">{t.settlements}</span>
            {statusText && (
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                  settlements.length === 0
                    ? 'bg-route-cyan/15 text-route-cyan'
                    : 'bg-signal-amber/15 text-signal-amber'
                }`}
              >
                {statusText}
              </span>
            )}
          </span>
          <ChevronDown
            className={`w-5 h-5 text-mist-blue transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`}
          />
        </button>
      </h3>
      {onRefresh && (
        <div role="status" className="mx-4 mb-3 rounded-xl bg-signal-amber/10 p-3 text-sm text-signal-amber">
          <p>{t.paymentRefreshFailed}</p>
          <button className="min-h-11 font-bold text-route-cyan" disabled={refreshing}
            onClick={async () => {
              setRefreshing(true);
              try { await onRefresh(); } finally { setRefreshing(false); }
            }}>
            {refreshing ? t.loading : t.reload}
          </button>
        </div>
      )}

      {payment && !disabled && (
        <ConfirmModal
          title={t.recordPayment}
          message={t.paymentPrompt(payment.from, formatHKD(payment.amountHKD), payment.to)}
          confirmLabel={t.confirmPayment}
          onConfirm={() => onRecordPayment(payment)}
          onClose={() => setSelected(null)}
        />
      )}
      {expanded && (
        <div id={panelId} className="px-4 pb-4">
          {settlements.length === 0 ? (
            <div className="text-center py-6">
              <div className="text-3xl mb-2">🎉</div>
              <div className="text-sm text-mist-blue">{t.emptySettlements}</div>
            </div>
          ) : (
            <div className="space-y-2">
              {settlements.map((s) => {
                // 用 id 配對（修正：之前靠同名配對，兩個同名成員會顯示錯誤頭像）
                const fromIdx = Math.max(0, members.findIndex(m => m.id === s.fromId));
                const toIdx = Math.max(0, members.findIndex(m => m.id === s.toId));
                return (
                <div
                  key={`${s.fromId}-${s.toId}`}
                  className="space-y-2 rounded-xl border border-white/5 bg-elevated-ink p-3"
                >
                  <div className="flex items-center gap-2">
                    <div
                      className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full text-xs font-bold text-cloud-white ring-2 ring-route-magenta/50"
                      style={avatarStyle(fromIdx)}
                    >
                      {getAvatarText(s.from)}
                    </div>
                    <span className="min-w-0 flex-1 break-all text-sm font-medium text-route-magenta">{s.from}{s.fromId === meId && t.youSuffix}</span>
                    <ArrowRight className="h-4 w-4 flex-shrink-0 text-route-magenta" aria-hidden="true" />
                    <span className="min-w-0 flex-1 break-all text-right text-sm font-medium text-route-cyan">{s.to}{s.toId === meId && t.youSuffix}</span>
                    <div
                      className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full text-xs font-bold text-cloud-white ring-2 ring-route-cyan/50"
                      style={avatarStyle(toIdx)}
                    >
                      {getAvatarText(s.to)}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex-1 text-center font-mono text-base font-bold tracking-tight text-route-magenta">
                      {formatHKD(s.amountHKD)}
                    </div>
                    <button
                      aria-label={t.recordPaymentLabel(s.from, formatHKD(s.amountHKD), s.to)}
                      disabled={disabled}
                      onClick={() => setSelected(s)}
                      className="min-h-11 rounded-full bg-route-cyan/15 px-3 text-xs font-medium text-route-cyan hover:bg-route-cyan/25 disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-route-cyan"
                    >
                      {t.recordPayment}
                    </button>
                  </div>
                </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
