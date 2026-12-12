import { formatHKD } from "@/lib/formatHKD";
import type { Dispatch, SetStateAction } from "react";
import { useTranslation } from "@/contexts/LanguageContext";
import { type CATEGORIES, CATEGORY_COLORS } from "../constants";
import type { summarizeSpending } from "@/lib/settlement-records";

interface TotalCardProps {
  summary: ReturnType<typeof summarizeSpending<typeof CATEGORIES[number]>>;
  categoryFilter: string | null;
  setCategoryFilter: Dispatch<SetStateAction<string | null>>;
}

// 總開支卡 + 人均 + 類別比例條（可點擊篩選）
export function TotalCard({ summary, categoryFilter, setCategoryFilter }: TotalCardProps) {
  const { total, average, count, categoryTotals } = summary;
  const { t } = useTranslation();

  return (
    <div className="relative mb-6 overflow-hidden rounded-tl-3xl rounded-br-3xl rounded-tr-lg rounded-bl-lg border border-white/10 bg-midnight-platform p-6">
      {/* 頂部 cyan 航線髮絲線（安靜，唔係整塊發光） */}
      <div aria-hidden="true" className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-route-cyan/60 via-route-cyan/20 to-transparent" />
      <div className="relative">
        <div className="mb-1 font-mono text-[11px] uppercase tracking-[0.2em] text-mist-blue">{t.totalExpense}</div>
        <div className="font-mono text-[clamp(1.25rem,6vw,2.25rem)] break-all font-extrabold tracking-tight text-cloud-white">
            {formatHKD(total)}
        </div>
        {/* Per-person average + record count, or empty hint */}
        {count > 0 ? (
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-mist-blue">
            <span>{t.perPerson} {formatHKD(average)}</span>
            <span className="text-mist-blue/40">·</span>
            <span>{count} {count === 1 ? t.singleRecord : t.recordsSuffix}</span>
          </div>
        ) : (
          <div className="mt-2 text-sm text-mist-blue">
            {t.emptyTotal}
          </div>
        )}

        {/* Rainbow Proportion Bar + Category Legend */}
        {categoryTotals.length > 0 && (
            <div className="mt-4">
              <div aria-hidden="true" className="flex h-2.5 rounded-full overflow-hidden mb-3">
                {categoryTotals.map(cat => (
                  <span
                    key={cat.id}
                    style={{
                      width: `${cat.percent}%`,
                      backgroundColor: CATEGORY_COLORS[cat.id] || '#6b7280',
                      opacity: categoryFilter && categoryFilter !== cat.id ? 0.3 : 1,
                    }}
                  />
                ))}
              </div>
              {/* Category Legend - clickable filter chips */}
              <div className="flex flex-wrap gap-x-2 gap-y-1">
                {categoryTotals.map(cat => {
                  const isActive = categoryFilter === cat.id;
                  return (
                    <button
                      key={cat.id}
                      onClick={() => setCategoryFilter(prev => prev === cat.id ? null : cat.id)}
                      aria-pressed={isActive}
                      className={`inline-flex min-h-11 min-w-11 items-center gap-1 px-2 py-0.5 rounded-full text-xs transition-colors ${
                        isActive
                          ? 'bg-route-cyan/15 text-cloud-white'
                          : categoryFilter
                            ? 'text-mist-blue/60 hover:text-mist-blue'
                            : 'text-mist-blue hover:bg-white/5'
                      }`}
                    >
                      <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: CATEGORY_COLORS[cat.id] }} />
                      <span>{cat.icon} {t[cat.id]}</span>
                      <span className={isActive ? 'text-cloud-white/80' : 'text-mist-blue/70'}>{cat.percent.toFixed(0)}%</span>
                    </button>
                  );
                })}
              </div>
            </div>
        )}
      </div>
    </div>
  );
}
