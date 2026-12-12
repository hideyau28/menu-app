import { formatHKD } from "@/lib/formatHKD";
import type { Dispatch, SetStateAction } from "react";
import { ChevronDown, Calendar, Trash2 } from "lucide-react";
import { useTranslation } from "@/contexts/LanguageContext";
import { isSettlementRecord } from "@/lib/settlement-records";
import { findCategory, formatOriginalAmount, CATEGORY_COLORS } from "../constants";
import type { ExpenseItem, Member } from "../types";

export type DateGroup = { date: string; expenses: ExpenseItem[]; total: number };

interface RecordsListProps {
  dateGroups: DateGroup[];
  members: Member[];
  categoryFilter: string | null;
  setCategoryFilter: Dispatch<SetStateAction<string | null>>;
  expandedDates: string[];
  setExpandedDates: Dispatch<SetStateAction<string[]>>;
  onEdit: (expense: ExpenseItem) => void;
  onDelete: (id: string) => void;
  formatDate: (date: string) => string;
  expanded: boolean;
  onToggle: () => void;
}

// 記錄列表：按日期分組 + 類別篩選
export function RecordsList({
  dateGroups,
  members,
  categoryFilter,
  setCategoryFilter,
  expandedDates,
  setExpandedDates,
  onEdit,
  onDelete,
  formatDate,
  expanded,
  onToggle,
}: RecordsListProps) {
  const { t } = useTranslation();

  const panelId = "records-list-panel";

  return (
    <div className="mb-4 overflow-hidden rounded-2xl border border-white/10 bg-midnight-platform">
      <button
        onClick={onToggle}
        aria-expanded={expanded}
        aria-controls={panelId}
        className="flex w-full items-center justify-between p-4 transition-colors hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-route-cyan focus-visible:ring-inset"
      >
        <h3 className="font-bold text-cloud-white">{t.recordList}</h3>
        <ChevronDown
          className={`w-5 h-5 text-mist-blue transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`}
        />
      </button>

      {expanded && (
        <div id={panelId} className="px-4 pb-4">
          {/* Active category filter indicator */}
          {categoryFilter && (() => {
            const cat = findCategory(categoryFilter);
            return cat ? (
              <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-white/5 pl-3 pr-1 py-1 text-xs text-cloud-white">
                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: CATEGORY_COLORS[cat.id] }} />
                <span>{t.onlyCategory(`${cat.icon} ${cat.id === "settlement" ? t.repayment : t[cat.id]}`)}</span>
                <button
                  onClick={() => setCategoryFilter(null)}
                  className="flex min-h-11 min-w-11 items-center justify-center rounded-full text-mist-blue hover:bg-white/10 hover:text-cloud-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-route-cyan"
                  aria-label={t.clearFilter}
                >
                  ✕
                </button>
              </div>
            ) : null;
          })()}
          {dateGroups.length === 0 && (
            <div className="text-center py-10">
              <div className="text-5xl mb-3">📭</div>
              <div className="mb-1 text-mist-blue">{categoryFilter ? t.emptyFiltered : t.emptyRecords}</div>
              <div className="text-xs text-mist-blue/70">{categoryFilter ? t.emptyFilteredHint : t.emptyRecordsHint}</div>
            </div>
          )}

          {/* Date Cards */}
          <div className="space-y-3">
            {dateGroups.map((dateGroup) => {
              const isExpanded = expandedDates.includes(dateGroup.date);
              const datePanelId = `records-date-panel-${dateGroup.date.replace(/[^a-zA-Z0-9_-]/g, '-')}`;

              // Toggle handler for this specific date - Multi-expand mode
              const handleToggle = () => {
                setExpandedDates(prev =>
                  prev.includes(dateGroup.date)
                    ? prev.filter(d => d !== dateGroup.date)  // Remove if already expanded
                    : [...prev, dateGroup.date]               // Add if not expanded
                );
              };

            return (
              <div key={dateGroup.date} className="border border-gray-800 rounded-2xl overflow-hidden">
                {/* Date Header Card */}
                <button
                  type="button"
                  onClick={handleToggle}
                  aria-expanded={isExpanded}
                  aria-controls={datePanelId}
                  className="w-full flex-wrap gap-y-2 p-4 bg-black hover:bg-gray-900/80 transition-colors flex justify-between items-center"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-route-cyan/20 bg-route-cyan/10 text-route-cyan">
                      <Calendar className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <div className="text-left">
                      <div className="font-bold text-white">{formatDate(dateGroup.date)}</div>
                      <div className="mt-0.5">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-gray-800 text-xs text-gray-300 font-medium">
                          {dateGroup.expenses.length} {dateGroup.expenses.length === 1 ? t.singleRecord : t.recordsSuffix}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right flex items-center gap-3">
                    <div>
                      <div className="font-bold text-white text-sm">
                        {formatHKD(dateGroup.total)}
                      </div>
                    </div>
                    <ChevronDown
                      className={`w-5 h-5 text-mist-blue transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`}
                    />
                  </div>
                </button>

                {/* Expanded Records */}
                {isExpanded && (
                  <div id={datePanelId} className="px-4 pb-4 space-y-2 bg-black/30">
                    {dateGroup.expenses.map((e) => {
                      const payment = isSettlementRecord(e);
                      const allParticipants = e.participants.length === members.length;
                      const beneficiariesText = !payment && allParticipants
                        ? t.allMembers
                        : e.participants.map(p => {
                            const memberId = typeof p === 'string' ? p : p.id;
                            return members.find(m => m.id === memberId)?.name;
                          }).filter(Boolean).join(", ");

                      return (
                        <div key={e.id} className="flex items-stretch bg-[#1c1c1e] rounded-xl border border-gray-800 overflow-hidden">
                          {/* Category color indicator */}
                          <div className="w-1 flex-shrink-0" style={{ backgroundColor: CATEGORY_COLORS[e.category || 'other'] || '#6b7280' }} />
                          <div className={`flex justify-between flex-1 p-3 min-w-0 ${payment ? "items-center" : "flex-col sm:flex-row sm:items-center"}`}>
                          {payment ? (
                            <div className="min-w-0 flex-1 break-words pr-3 text-sm text-mist-blue">
                              {findCategory(e.category)?.icon} {t.paymentRecord(e.payerName, formatHKD(e.amountHKD), beneficiariesText)}
                            </div>
                          ) : (
                          <div className="flex-1 min-w-0 break-words pr-3">
                            <div className="font-bold text-sm">
                              {findCategory(e.category)?.icon || "📝"} {(() => { const v = t[e.category as keyof typeof t]; return typeof v === 'string' ? v : e.title; })()}
                            </div>
                            <div className="text-xs text-mist-blue mt-0.5">
                              {members.find(m => m.id === e.payerId)?.name} {t.paidSuffix} • {beneficiariesText}
                              {e.originalCurrency && e.originalCurrency !== 'HKD' && e.originalAmount && (
                                <span className="ml-1 text-mist-blue">({t.origPrefix} {e.originalCurrency} {formatOriginalAmount(e.originalAmount, e.originalCurrency)})</span>
                              )}
                            </div>
                            {e.note && (
                              <div className="text-xs text-mist-blue mt-1">
                                <span className="opacity-70">📝</span> {e.note}
                              </div>
                            )}
                          </div>
                          )}
                          <div className="text-right flex flex-wrap justify-end items-center gap-0.5 flex-shrink-0">
                            {!payment && <>
                            <div className="font-bold text-sm mr-1">{formatHKD(e.amountHKD)}</div>
                            <button
                              disabled={e.id.startsWith("temp-")}
                              onClick={() => onEdit(e)}
                              className="flex min-h-11 min-w-11 items-center justify-center rounded-lg text-lg text-mist-blue transition-colors hover:bg-signal-amber/15 hover:text-signal-amber focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal-amber"
                              aria-label={t.editRecord}
                              title={t.editRecord}
                            >
                              ✏️
                            </button>
                            </>}
                            <button
                              disabled={e.id.startsWith("temp-")}
                              onClick={() => onDelete(e.id)}
                              className="min-w-11 min-h-11 flex items-center justify-center hover:bg-red-500/20 rounded-lg transition-colors text-mist-blue hover:text-red-400"
                              aria-label={t.deleteRecord}
                              title={t.delete}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
      )}
    </div>
  );
}
