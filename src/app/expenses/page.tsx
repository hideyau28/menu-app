"use client";

import { Suspense, useEffect, useEffectEvent, useMemo, useState, useRef, useOptimistic, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { actionMessage, hasDuplicateNames, rolloverDate, unwrapForDisplay as unwrap } from "./components/presentation";
import { SlowNotice } from "./components/SlowNotice";
import { createTrip, getTripByCode, addExpense, deleteExpense, updateExpense, renameTrip } from "./actions";
import { toast, Toaster } from 'sonner';
import { Star, FileSpreadsheet, Share2, FolderPlus, RotateCw, ChevronDown, Check, Copy, Loader2, Pencil, Settings, ArrowRight } from 'lucide-react';
import { useTranslation } from '@/contexts/LanguageContext';
import { useTheme } from "@/contexts/ThemeContext";
import { formatExpenseDate, todayLocalISODate } from '@/lib/dates';
import { tripRateFor, selectRate } from "@/lib/tripRate";
import { canReuseSplits, convertForeignSplits, displayForeignSplits } from "@/lib/foreignSplits";
import { getEditRate, resolveEditedAmountHKD, type EditRate } from '@/lib/editedAmount';
import { defaultCurrency, pickFillTarget, reconcileParticipants, resolveDefaultPayer } from "@/lib/expenseDefaults";
import { customTitleOf, resolveTitle } from "@/lib/expenseTitle";
import { IdentitySheet } from "./components/IdentitySheet";
import { NameSheet } from "./components/NameSheet";
import { formatHKD } from "@/lib/formatHKD";
import { isSettlementRecord, excludeSettlements, summarizeSpending } from "@/lib/settlement-records";
import { computeBalances, computeSettlements } from '@/lib/settlement';
import { normalizeSplits, parseMoneyInput } from '@/lib/amountInput';
import { fillRemainder, splitDifferenceCents, splitTotalCents, toCents } from '@/lib/splits';
import { logger } from '@/lib/logger';
import { applyExpenseOptimistic, type TripData, type ExpenseItem } from "./types";
import {
  CATEGORIES,
  findCategory,
  SETTLEMENT_CATEGORY,
  CATEGORY_COLORS,
  CURRENCIES,
  avatarStyle,
  TOAST_STYLE,
  TOAST_DURATION,
  getAvatarText,
} from "./constants";
import { buildTripShareData, copyTextToClipboard } from "./shareUtils";
import { TripLoader } from "./components/TripLoader";
import { CreateTripScreen } from "./components/CreateTripScreen";
import { ThemeToggle } from "./components/ThemeToggle";
import { BalancesSection } from "./components/BalancesSection";
import { settlementSummary } from "./settlementSummary";
import { SettlementSection, type Settlement } from "./components/SettlementSection";
import { RecordsList } from "./components/RecordsList";
import { TotalCard } from "./components/TotalCard";
import { NeonRouteRibbon } from "./components/NeonRouteRibbon";
import { TripSettingsSheet } from "./components/TripSettingsSheet";
import { ConfirmModal } from "./components/ConfirmModal";
import { FavoritesModal } from "./components/FavoritesModal";
import { TripCreatedScreen } from "./components/TripCreatedScreen";

function ExpensesPageContent() {
  const code = useSearchParams().get("code");
  // 旅程切換時重設表單，建立成功提示就要保留到跳轉後。
  const [createdCode, setCreatedCode] = useState<string | null>(null);
  const [rotatedCode, setRotatedCode] = useState<string | null>(null);
  return (
    <TripExpenses rotated={!!code && rotatedCode === code} setRotatedCode={setRotatedCode} key={code} code={code} justCreated={!!code && createdCode === code}
      setCreatedCode={setCreatedCode} />
  );
}

function readPreference(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function savePreference(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Private browsing or quota limits leave the current session usable.
  }
}

function TripExpenses({ code, justCreated, setCreatedCode, rotated, setRotatedCode }: {
  rotated: boolean;
  setRotatedCode: (code: string | null) => void;
  code: string | null;
  justCreated: boolean;
  setCreatedCode: (code: string | null) => void;
}) {
  const router = useRouter();
  const { language, setLanguage, t } = useTranslation();

  // State
  const settingsButton = useRef<HTMLButtonElement>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [data, setData] = useState<TripData | null>(null);
  // Optimistic 層：渲染由 optimisticExpenses 出發，即時反映新增/改/刪
  const [isPending, startTransition] = useTransition();
  const [optimisticExpenses, applyOptimistic] = useOptimistic(
    data?.expenses ?? [],
    applyExpenseOptimistic,
  );
  // 如果網址有 code，預設就是 loading 狀態，避免閃爍出現在「建立新旅程」畫面
  const [loading, setLoading] = useState(!!code);

  // Create Trip State
  const [tripName, setTripName] = useState("");
  const [memberNames, setMemberNames] = useState<string[]>(["", ""]);

  // Expense Input State
  const [category, setCategory] = useState("dining");
  const [date, setDate] = useState(todayLocalISODate);
  const [note, setNote] = useState("");
  const [name, setName] = useState("");
  const [namingCategory, setNamingCategory] = useState<string | null>(null);
  const [amount, setAmount] = useState("");
  const [meId, setMeId] = useState<string | null>(null);
  const [choosingIdentity, setChoosingIdentity] = useState(false);
  const lastCurrency = useRef("HKD");
  const [updatedAt, setUpdatedAt] = useState<Record<string, number>>({});
  const pendingRates = useRef(new Map<string, symbol>());
  const [payerId, setPayerId] = useState("");
  const [participantIds, setParticipantIds] = useState<string[]>([]);
  const [currency, setCurrency] = useState<string>('HKD');
  const [customCurrency, setCustomCurrency] = useState('');
  const [sessionRates, setSessionRates] = useState<Record<string, string>>({});
  const [storedSplits, setStoredSplits] = useState<Record<string, string> | null>(null);
  const [exchangeRates, setExchangeRates] = useState<Record<string, string>>({});
  const [splitMode, setSplitMode] = useState<'equal' | 'custom'>('equal');
  const [customSplits, setCustomSplits] = useState<Record<string, string>>({});

  // Editing State
  const [editRate, setEditRate] = useState<EditRate>(null);
  const [editingExpenseId, setEditingExpenseId] = useState<string | null>(null);

  // UI States
  const inFlight = useRef<boolean>(false);
  const [submitting, setSubmitting] = useState(false);
  const [joinCode, setJoinCode] = useState("");
  const [recentTrips, setRecentTrips] = useState<Array<{ code: string; name: string; date: string }>>([]);
  const [fetchingRate, setFetchingRate] = useState(false);
  const formHeading = useRef<HTMLHeadingElement>(null);
  const formRef = useRef<HTMLDivElement>(null);

  // Accordion States
  const [balancesExpanded, setBalancesExpanded] = useState(false);
  const [settlementsExpanded, setSettlementsExpanded] = useState(false);
  const [recordsExpanded, setRecordsExpanded] = useState(true);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [codeCopied, setCodeCopied] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [notFound, setNotFound] = useState(false);
  const moreMenu = useRef<HTMLDetailsElement>(null);
  const [todayISO, setTodayISO] = useState(date);

  useEffect(() => {
    const syncDate = () => {
      if (document.visibilityState !== "visible") return;
      const today = todayLocalISODate();
      if (today === todayISO) return;
      setDate(current => rolloverDate(current, todayISO, today, editingExpenseId !== null));
      setTodayISO(today);
    };
    document.addEventListener("visibilitychange", syncDate);
    return () => document.removeEventListener("visibilitychange", syncDate);
  }, [todayISO, editingExpenseId]);

  useEffect(() => {
    const outside = (event: PointerEvent) => {
      const menu = moreMenu.current;
      if (menu?.open && !menu.contains(event.target as Node)) menu.open = false;
    };
    const escape = (event: KeyboardEvent) => {
      const menu = moreMenu.current;
      if (event.key !== "Escape" || !menu?.open) return;
      event.stopPropagation();
      menu.open = false;
      menu.querySelector("summary")?.focus();
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, []);
  const [editFlash, setEditFlash] = useState(false);
  const [paymentNeedsRefresh, setPaymentNeedsRefresh] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);
  const [nameEditing, setNameEditing] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  const [nameSaving, setNameSaving] = useState(false);

  // Modal States
  const [showFavoritesModal, setShowFavoritesModal] = useState(false);
  const [confirmModal, setConfirmModal] = useState<{
    title?: string;
    message: string;
    onConfirm: () => void;
  } | null>(null);

  // Date Grouping State - Multiple dates can be expanded at the same time
  const [expandedDates, setExpandedDates] = useState<string[]>([]);

  // Toast Helper using Sonner
  const showToast = (msg: string, type: "success" | "error" = "success") => {
    const fn = type === "success" ? toast.success : toast.error;
    fn(msg, { duration: TOAST_DURATION[type], style: TOAST_STYLE[type] });
  };

  // Share Link Handler
  const handleShareLink = async () => {
    if (typeof window === "undefined") return false;
    const shareData = buildTripShareData(data?.name, window.location.href, language);

    // Try Web Share API first (mobile)
    if (navigator.share) {
      try {
        await navigator.share(shareData);
        showToast(t.shared);
        return true;
      } catch (err) {
        // 用戶取消分享 -> 靜默處理，唔使 fallback 都唔使提示
        if ((err as Error)?.name === 'AbortError') return false;
        // 其他分享失敗（例如權限被拒）-> 跌落去用複製連結 fallback
      }
    }

    // Fallback to clipboard (永遠唔會 throw / unhandled rejection)
    const copied = await copyTextToClipboard(shareData.url);
    if (copied) {
      showToast(t.linkCopied);
    } else {
      showToast(t.linkFailed, "error");
    }
    return copied;
  };

  // --- 核心邏輯修改：移除 localStorage，改為 Server Action 直連檢查 ---

  // 1. 載入旅程 (Load Trip)
  // 當 URL 有 code 時，強制向 Server 查詢最新狀態
  useEffect(() => {
    if (!code) {
      setLoading(false);
      return;
    }

    setLoading(true);
    let cancelled = false;

    // 呼叫 Server Action (直接查 DB)
    getTripByCode(code)
      .then((res) => {
        if (cancelled) return;

        if (res) {
          // DB 有資料 -> 設定資料並顯示主畫面
          setData(res);
          // 記住呢個旅程，俾首頁 `/` 下次直接 resume
          // （修正：之前 BottomNav 係死碼，冇人寫呢個 cookie，所以 resume 從來唔 work）
          document.cookie = `last_trip_code=${res.code}; path=/; max-age=2592000; samesite=lax${location.protocol === 'https:' ? '; secure' : ''}`;
        } else {
          // DB 沒資料 (Code 錯誤或被刪除) -> 清空，顯示建立畫面
          setData(null);
          setNotFound(true);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setData(null);
          setNotFound(false);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
          setSubmitting(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [code, loadAttempt]);

  // Load exchange rates from localStorage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedRates = readPreference('tripUtility_exchangeRates');
      const timestamps = readPreference("tripUtility_exchangeRatesUpdatedAt");
      if (timestamps) {
        try {
          const parsed = JSON.parse(timestamps);
          if (parsed && typeof parsed === "object") setUpdatedAt(parsed);
        } catch (error) {
          logger.error("Invalid rate timestamps", error);
        }
      }
      if (savedRates) {
        try {
          setExchangeRates(JSON.parse(savedRates));
        } catch (e) {
          logger.error('Failed to parse exchange rates:', e);
        }
      }
      // #9: Load recent trips
      const saved = readPreference('tripUtility_recentTrips');
      if (saved) {
        try { setRecentTrips(JSON.parse(saved)); } catch {}
      }
    }
  }, []);

  // #9: Save current trip to recent trips list (also re-syncs on rename via data.name dep)
  useEffect(() => {
    if (data && typeof window !== 'undefined') {
      const entry = { code: data.code, name: data.name, date: todayLocalISODate() };
      setRecentTrips(prev => {
        const filtered = prev.filter(t => t.code !== data.code);
        const updated = [entry, ...filtered].slice(0, 10);
        try {
          localStorage.setItem('tripUtility_recentTrips', JSON.stringify(updated));
        } catch {
          // ignore (private mode / quota)
        }
        return updated;
      });
    }
    // 刻意只依賴 code + name（rename 時先 re-sync），唔依賴成個 data 物件，
    // 以免每次支出變動都重新寫入 recent trips
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data?.code, data?.name]);

  // Save exchange rates to localStorage whenever it changes
  useEffect(() => {
    if (typeof window !== 'undefined' && Object.keys(exchangeRates).length > 0) {
      try {
        localStorage.setItem('tripUtility_exchangeRates', JSON.stringify(exchangeRates));
      } catch {
        // ignore (private mode / quota)
      }
    }
  }, [exchangeRates]);

  useEffect(() => {
    if (Object.keys(updatedAt).length) {
      savePreference("tripUtility_exchangeRatesUpdatedAt", JSON.stringify(updatedAt));
    }
  }, [updatedAt]);

  // Reset custom splits when participants change or split mode changes
  // Fix #2: Use functional update to avoid stale closure
  useEffect(() => {
    if (splitMode === 'custom' && participantIds.length > 0) {
      setCustomSplits(prev => {
        const newSplits: Record<string, string> = {};
        participantIds.forEach(id => {
          newSplits[id] = prev[id] || '';
        });
        return newSplits;
      });
    }
  }, [participantIds, splitMode]);

  // Esc cancels edit mode
  useEffect(() => {
    if (editingExpenseId === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.querySelector('dialog[open]')) handleCancelEdit();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // handleCancelEdit reads latest state via closure recreated each render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editingExpenseId, meId, data?.members]);

  // Auto-open the split adjustment disclosure + flash form ring when entering edit mode
  useEffect(() => {
    if (editingExpenseId !== null) {
      setAdvancedOpen(true);
      setEditFlash(true);
      const t = setTimeout(() => setEditFlash(false), 800);
      return () => clearTimeout(t);
    }
  }, [editingExpenseId]);

  // 2. 刷新數據 (Reload)
  const reloadVersion = useRef(0);
  const reloadTrip = async (deletedMemberId?: string) => {
    if (!code) return;
    // A committed deletion must survive even if the following refetch fails.
    if (deletedMemberId && data) {
      reloadVersion.current++;
      setData(current => current && {
        ...current, members: current.members.filter(member => member.id !== deletedMemberId),
      });
    }
    const version = reloadVersion.current;
    try {
      const res = await getTripByCode(code);
      if (res && version === reloadVersion.current) {
        setData(res);
        setPaymentNeedsRefresh(false);
        return true;
      }
    } catch (error) {
      logger.error("Reload failed", error);
    }
  };

  // 多人即時更新（infra-free）：當 tab 重新可見時靜默 refetch，
  // 令同一旅程嘅其他人加咗支出後，切返個 app 就見到最新數（毋須 websocket）。
  useEffect(() => {
    if (!code) return;
    const onVisible = () => {
      if (document.visibilityState === "visible") reloadTrip();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
    };
    // reloadTrip 由 code 決定；只需喺 code 變化時重新訂閱
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);

  // 3. 建立旅程 (Create Trip)
  // Fix #10: Added input sanitization
  const handleCreateTrip = async () => {
    const trimmedName = tripName.trim();
    const members = memberNames.map((n) => n.trim()).filter(Boolean);

    if (!trimmedName || members.length < 2) {
      showToast(t.tripMinimum, "error");
      return;
    }

    if (hasDuplicateNames(members)) {
      showToast(t.duplicate, "error");
      return;
    }

    if (trimmedName.length > 50) {
      showToast(t.tripLong, "error");
      return;
    }

    if (members.some(m => m.length > 20)) {
      showToast(t.settingsErrors["成員名稱最多 20 字"], "error");
      return;
    }

    setSubmitting(true);

    try {
      const res = unwrap(await createTrip(trimmedName, members));
      // 成功後直接跳轉，不需要存 localStorage，因為跳轉後的 URL 包含 code，會觸發上面的 useEffect
      setCreatedCode(res.code);
      router.replace(`/expenses?code=${res.code}`);
    } catch (e) {
      logger.error("[createTrip] failed:", e);
      const msg = e instanceof Error && e.name === "TimeoutError"
        ? t.timeout
        : actionMessage(e, t.offline, t.settingsFailed);
      showToast(msg, "error");
      setLoading(false);
      setSubmitting(false);
    }
  };

  // 輔助函數：獲取最終幣種代碼
  const getFinalCurrency = () => {
    if (currency === 'OTHER') {
      return customCurrency.trim() || 'OTHER';
    }
    return currency;
  };

  const currentCurrency = getFinalCurrency();
  const activeEditRate = editRate?.originalCurrency === currentCurrency ? editRate : null;
  const tripRate = useMemo(() => currentCurrency === "HKD" ? null :
    tripRateFor(data?.expenses ?? [], currentCurrency), [data, currentCurrency]);
  const sessionRate = sessionRates[currentCurrency];
  const rateInput = selectRate(sessionRate, tripRate, exchangeRates[currentCurrency]);
  const effectiveRate = activeEditRate?.rate ?? Number(rateInput);
  const foreign = currentCurrency !== "HKD";
  const parsedAmount = parseMoneyInput(amount);
  const amountValue = parsedAmount.ok ? parsedAmount.value : 0;
  const reuseStored = activeEditRate && canReuseSplits(
    storedSplits, participantIds, amountValue, activeEditRate.originalAmount, customSplits,
  );
  const splitFormat = (value: number) => foreign
    ? `${currentCurrency} ${value.toFixed(2)}` : formatHKD(value);

  // 輔助函數：計算 HKD 金額
  const calculateHKD = () => {
    if (!amountValue) return 0;
    const finalCurrency = getFinalCurrency();

    return resolveEditedAmountHKD({
      editRate,
      newCurrency: finalCurrency,
      newAmount: amountValue,
      currentRate: effectiveRate,
    });
  };

  const prepareSplits = (amountValue: number, amountHKD: number) => {
    if (splitMode !== "custom") return undefined;
    const reuse = reuseStored && storedSplits;
    const input = reuse || customSplits;
    if (participantIds.some(id => Number(input[id]) < 0)) {
      showToast(t.errSplitNegative, "error");
      return null;
    }
    const result = normalizeSplits(participantIds, input);
    if (!result.ok) {
      showToast(result.reason === "precision" ? t.splitPrecision :
        result.reason === "max" ? t.amountMax : t.errSplitEmpty, "error");
      return null;
    }
    if (reuse) return result.splits;
    const diff = splitDifferenceCents(amountValue, result.splits);
    if (diff !== 0) {
      showToast(t.errSplitMismatch(splitFormat(Math.abs(diff) / 100)), "error");
      return null;
    }
    if (!foreign) return result.splits;
    const converted = convertForeignSplits(participantIds, result.splits, amountValue, effectiveRate, amountHKD);
    if (!converted) showToast(t.foreignSplitError, "error");
    return converted;
  };

  // 4. 新增支出 (Add Expense)
  const handleAddExpense = async () => {
    if (inFlight.current) return;
    if (!data) return;
    if (!amount || !payerId || participantIds.length === 0) {
      showToast(t.errMissingFields, "error");
      return;
    }

    const finalCurrency = getFinalCurrency();
    if (!parsedAmount.ok || amountValue <= 0) {
      showToast(!parsedAmount.ok && parsedAmount.reason === "precision" ? t.amountPrecision :
        !parsedAmount.ok && parsedAmount.reason === "max" ? t.amountMax : t.errInvalidAmount, "error");
      return;
    }

    if (foreign && (!Number.isFinite(effectiveRate) || effectiveRate <= 0)) {
      showToast(t.errEnterRate(finalCurrency), "error");
      return;
    }

    const amountHKD = calculateHKD();
    const splitsHKD = prepareSplits(amountValue, amountHKD);
    if (splitsHKD === null) return;

    // Optimistic 暫存記錄：用表單現有值組成顯示用 shape（唔做新嘅金額運算）
    const payerName = data.members.find((m) => m.id === payerId)?.name ?? "";
    const optimisticParticipants = splitsHKD
      ? participantIds.map((id) => ({ id, customAmount: parseFloat(splitsHKD[id]) }))
      : participantIds;
    const tempExpense: ExpenseItem = {
      id: `temp-${Date.now()}`,
      title: resolveTitle(name, category),
      category,
      note: note || null,
      date,
      payerId,
      payerName,
      amountHKD,
      participants: optimisticParticipants,
      originalCurrency: finalCurrency,
      originalAmount: amountValue,
    };

    inFlight.current = true;
    startTransition(async () => {
      try {
        applyOptimistic({ type: 'add', expense: tempExpense }); // 即時顯示
        setSubmitting(true);
        unwrap(await addExpense({
          code: data.code,
          title: tempExpense.title,
          category,
          note: note || undefined,
          date,
          payerId,
          participantIds,
          amountHKD,
          originalCurrency: finalCurrency,
          originalAmount: amountValue,
          customSplits: splitsHKD,
        }));

        // #2: Auto-expand the date of the newly added expense
        setExpandedDates((prev) => (prev.includes(date) ? prev : [...prev, date]));

        setAmount("");
        setNote("");
        setName("");
        lastCurrency.current = finalCurrency;
        savePreference(`tripUtility_lastCurrency_${data.code}`, finalCurrency);
        setPayerId(resolveDefaultPayer(data.members, meId));
        setSplitMode('equal'); // Reset split mode
        setCustomSplits({}); // Clear custom splits
        // 重新全選所有參與者
        setParticipantIds(data.members.map((m) => m.id));
        await reloadTrip(); // server 真值回來，optimistic 自動退場
        showToast(t.added);
      } catch (e) {
        logger.error("[addExpense] failed:", e);
        const msg = actionMessage(e, t.offlineAdd, t.addFailed);
        showToast(msg, "error");
      } finally {
        inFlight.current = false;
        setSubmitting(false);
      }
    });
  };

  const handleRecordPayment = (s: Settlement, amountHKD: number) => {
    if (!data || inFlight.current || paymentNeedsRefresh) return;
    const payment = {
      title: SETTLEMENT_CATEGORY.label,
      category: SETTLEMENT_CATEGORY.id,
      date: todayLocalISODate(),
      payerId: s.fromId,
      amountHKD,
      originalCurrency: "HKD",
      originalAmount: amountHKD,
    };
    const participants = [s.toId];
    inFlight.current = true;
    startTransition(async () => {
      try {
        applyOptimistic({
          type: "add",
          expense: {
            ...payment, participants, id: `temp-${Date.now()}`, payerName: s.from, note: null,
          },
        });
        unwrap(await addExpense({ ...payment, code: data.code, participantIds: participants }));
        if (!await reloadTrip()) {
          setPaymentNeedsRefresh(true);
          showToast(t.paymentRefreshFailed, "error");
          return;
        }
        setExpandedDates(prev => prev.includes(payment.date) ? prev : [...prev, payment.date]);
        showToast(t.paymentRecorded);
      } catch (error) {
        logger.error("[recordPayment] failed:", error);
        showToast(actionMessage(error, t.offlineAdd, t.paymentFailed), "error");
      } finally {
        inFlight.current = false;
      }
    });
  };

  // 5. 刪除支出 (Delete Expense) - Fix #9: Use custom modal
  const handleDelete = (expenseId: string) => {
    if (!data) return;
    const record = data.expenses.find(e => e.id === expenseId);
    if (!record) return;
    const payment = isSettlementRecord(record);
    const recipient = record.participants[0];
    const recipientId = typeof recipient === "string" ? recipient : recipient?.id;
    const recipientName = data.members.find(m => m.id === recipientId)?.name;
    const cat = findCategory(record.category);
    setConfirmModal({
      title: payment ? t.deletePayment : undefined,
      message: payment
        ? t.deletePaymentPrompt(record.payerName, recipientName ?? t.member, formatHKD(record.amountHKD))
        : cat && cat.id !== "settlement"
          ? t.deleteNamed(t[cat.id], formatHKD(record.amountHKD), record.payerName)
          : t.deleteExpensePrompt,
      onConfirm: () => {
        startTransition(async () => {
          applyOptimistic({ type: 'delete', id: expenseId }); // 即時移除
          try {
            unwrap(await deleteExpense(data.code, expenseId));
            await reloadTrip();
            showToast(t.deleted);
          } catch (e) {
            logger.error("[deleteExpense] failed:", e);
            const msg = actionMessage(e, t.offlineChange, t.deleteFailed);
            showToast(msg, "error");
          }
        });
      },
    });
  };

  // 6. 編輯支出 (Edit Expense)
  const handleEdit = (expense: NonNullable<typeof data>['expenses'][0]) => {
    if (!data) return;
    setEditingExpenseId(expense.id);
    const recordRate = getEditRate(expense);
    setEditRate(recordRate);
    setStoredSplits(null);
    // Clear any active category filter so user sees the edited record after save
    setCategoryFilter(null);

    // 填入基本資訊
    setCategory(expense.category || 'dining');
    setDate(expense.date);
    setNote(expense.note || '');
    setName(customTitleOf(expense.title));

    // 填入金額和幣種
    const originalAmount = expense.originalAmount || expense.amountHKD;
    const originalCurrency = expense.originalCurrency || 'HKD';
    setAmount(originalAmount.toString());

    // Check if currency is in predefined list
    const isPredefinedCurrency = CURRENCIES.some(c => c.code === originalCurrency);
    if (isPredefinedCurrency) {
      setCurrency(originalCurrency);
      setCustomCurrency('');
    } else {
      setCurrency('OTHER');
      setCustomCurrency(originalCurrency);
    }

    // 填入付款人
    setPayerId(expense.payerId);

    // 解析參與者
    const participantIdList = expense.participants.map(p =>
      typeof p === 'string' ? p : p.id
    );
    setParticipantIds(participantIdList);

    // 檢查是否有自訂分擔
    const hasCustomSplits = expense.participants.some(p =>
      typeof p === 'object' && p.customAmount !== undefined
    );

    if (hasCustomSplits) {
      setSplitMode('custom');
      const splits: Record<string, string> = {};
      expense.participants.forEach(p => {
        if (typeof p === 'object' && p.customAmount !== undefined) {
          splits[p.id] = p.customAmount.toString();
        }
      });
      if (recordRate) setStoredSplits(splits);
      setCustomSplits(recordRate ? displayForeignSplits(splits, recordRate.rate) : splits);
    } else {
      setSplitMode('equal');
      setCustomSplits({});
    }

    // 滾動到表單頂部
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    formRef.current?.scrollIntoView({ block: "start", behavior: reducedMotion ? "auto" : "smooth" });
    formHeading.current?.focus({ preventScroll: true });
    showToast(t.editMode);
  };

  // 7. Reset after a successful edit or an explicit cancellation.
  const resetEditForm = () => {
    setEditingExpenseId(null);
    setStoredSplits(null);
    setEditRate(null);
    setDate(todayLocalISODate());
    setCategory("dining");
    setPayerId(resolveDefaultPayer(data?.members ?? [], meId));
    setAmount("");
    setNote("");
    setName("");
    restoreCurrency(lastCurrency.current);
    setSplitMode('equal');
    setCustomSplits({});
    if (data) {
      setParticipantIds(data.members.map(m => m.id));
    }
  };

  const handleCancelEdit = () => {
    resetEditForm();
    showToast(t.editCancelled);
  };

  // 8. 更新支出 (Update Expense)
  const handleUpdateExpense = async () => {
    if (inFlight.current) return;
    if (!data || !editingExpenseId) return;

    // 驗證必填欄位
    if (!amount || !payerId || participantIds.length === 0) {
      showToast(t.errMissingFields, "error");
      return;
    }

    const finalCurrency = getFinalCurrency();
    if (!parsedAmount.ok || amountValue <= 0) {
      showToast(!parsedAmount.ok && parsedAmount.reason === "precision" ? t.amountPrecision :
        !parsedAmount.ok && parsedAmount.reason === "max" ? t.amountMax : t.errInvalidAmount, "error");
      return;
    }

    if (foreign && (!Number.isFinite(effectiveRate) || effectiveRate <= 0)) {
      showToast(t.errEnterRate(finalCurrency), "error");
      return;
    }

    const amountHKD = calculateHKD();
    const splitsHKD = prepareSplits(amountValue, amountHKD);
    if (splitsHKD === null) return;

    // Optimistic 更新記錄：用表單現有值組成顯示用 shape（唔做新嘅金額運算）
    const payerName = data.members.find((m) => m.id === payerId)?.name ?? "";
    const optimisticParticipants = splitsHKD
      ? participantIds.map((id) => ({ id, customAmount: parseFloat(splitsHKD[id]) }))
      : participantIds;
    const updatedExpense: ExpenseItem = {
      id: editingExpenseId,
      title: resolveTitle(name, category),
      category,
      note: note || null,
      date,
      payerId,
      payerName,
      amountHKD,
      participants: optimisticParticipants,
      originalCurrency: finalCurrency,
      originalAmount: amountValue,
    };

    inFlight.current = true;
    startTransition(async () => {
      try {
        applyOptimistic({ type: 'update', expense: updatedExpense }); // 即時反映
        setSubmitting(true);
        unwrap(await updateExpense({
          code: data.code,
          expenseId: editingExpenseId,
          title: updatedExpense.title,
          category,
          note: note || undefined,
          date,
          payerId,
          participantIds,
          amountHKD,
          originalCurrency: finalCurrency,
          originalAmount: amountValue,
          customSplits: splitsHKD,
        }));

        resetEditForm();
        await reloadTrip(); // server 真值回來，optimistic 自動退場
        showToast(t.updated);
      } catch (e) {
        logger.error("[updateExpense] failed:", e);
        const msg = actionMessage(e, t.offlineChange, t.updateFailed);
        showToast(msg, "error");
      } finally {
        inFlight.current = false;
        setSubmitting(false);
      }
    });
  };

  const categoryName = (id?: string | null) => {
    const cat = findCategory(id);
    return cat?.id === "settlement" ? t.repayment : t[cat?.id ?? "other"];
  };

  // 10. 匯出 Excel (Export Excel with 3 Sheets)
  const handleExportExcel = async () => {
    if (!data || optimisticExpenses.length === 0) {
      showToast(t.noExport, "error");
      return;
    }

    try {
      // 只喺需要時先載入 exceljs，避免谷大首屏 bundle
      const ExcelJS = (await import('exceljs')).default;
      const wb = new ExcelJS.Workbook();

      // Sheet 1: 交易紀錄 (Transactions)
      const transactionHeaders = [
        t.date, t.category, t.expenseName, t.note, t.currency, t.original, t.converted, t.payer,
        ...data.members.map(m => m.name), // Dynamic member columns
      ];

      const transactionRows = optimisticExpenses.map(e => {
        const row: (string | number)[] = [
          e.date,
          categoryName(e.category),
          customTitleOf(e.title),
          e.note || '',
          e.originalCurrency || 'HKD',
          e.originalAmount || e.amountHKD,
          e.amountHKD,
          e.payerName,
        ];

        // Add split amounts for each member
        data.members.forEach(member => {
          const participant = e.participants.find(p => {
            const memberId = typeof p === 'string' ? p : p.id;
            return memberId === member.id;
          });

          if (participant) {
            // Check if custom split exists
            const customAmount = typeof participant === 'object' ? participant.customAmount : undefined;
            const share = customAmount !== undefined
              ? customAmount
              : e.amountHKD / e.participants.length;
            row.push(share);
          } else {
            row.push(0);
          }
        });

        return row;
      });

      const ws1 = wb.addWorksheet(t.recordList);
      ws1.addRow(transactionHeaders);
      transactionRows.forEach((r) => ws1.addRow(r));

      // Sheet 2: 結餘狀況 (Balances)
      const balanceHeaders = [t.person, t.totalAdvanced, t.totalSpent, t.balanceLabel];
      const balanceRows = data.members.map(member => {
        const { totalPaid, totalConsumed } = spending.byMember[member.id];
        return [member.name, totalPaid, totalConsumed, balances[member.id]];
      });

      const ws2 = wb.addWorksheet(t.balances);
      ws2.addRow(balanceHeaders);
      balanceRows.forEach((r) => ws2.addRow(r));

      // Sheet 3: 建議還款 (Repayments)
      const repaymentHeaders = [t.payer, t.recipient, `${t.amount} (HKD)`];
      const repaymentRows = settlements.map(s => [s.from, s.to, s.amount]);

      const ws3 = wb.addWorksheet(t.suggestions);
      ws3.addRow(repaymentHeaders);
      repaymentRows.forEach((r) => ws3.addRow(r));

      // Generate filename with timestamp (sanitize trip name for filesystem)
      const timestamp = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
      const safeName = (data.name || 'Trip').replace(/[\\/:*?"<>|]/g, '_');
      const filename = `${safeName}_Report_${timestamp}.xlsx`;

      // Write workbook to buffer and trigger download
      const buffer = await wb.xlsx.writeBuffer();
      const blob = new Blob([buffer as BlobPart], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);

      showToast(t.exported, "success");
    } catch (error) {
      logger.error('Export error:', error);
      showToast(t.exportFailed, "error");
    }
  };

  const spending = useMemo(
    () => summarizeSpending(optimisticExpenses, data?.members ?? [], CATEGORIES),
    [optimisticExpenses, data],
  );

  // 計算結餘 (Balances)
  const balances = useMemo(() => (data ? computeBalances(data.members, optimisticExpenses) : {}), [data, optimisticExpenses]);

  // 計算還款建議 (Settlement Plan)
  const settlements = useMemo(() => (data ? computeSettlements(data.members, balances) : []), [data, balances]);

  // 日期分組 (Group expenses by date, with optional category filter for display)
  const expensesByDate = useMemo(() => {
    if (!data) return [];

    const filtered = categoryFilter
      ? excludeSettlements(optimisticExpenses).filter(e => e.category === categoryFilter)
      : optimisticExpenses;

    // Group expenses by date
    const groups = filtered.reduce((acc, expense) => {
      const date = expense.date;
      if (!acc[date]) {
        acc[date] = [];
      }
      acc[date].push(expense);
      return acc;
    }, {} as Record<string, typeof optimisticExpenses>);

    // Convert to array and sort by date (newest first)
    const sortedGroups = Object.entries(groups)
      .map(([date, expenses]) => ({
        date,
        expenses,
        total: excludeSettlements(expenses).reduce((sum, e) => sum + e.amountHKD, 0),
      }))
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    return sortedGroups;
  }, [data, optimisticExpenses, categoryFilter]);

  // Multi-date expansion enabled - users can expand multiple dates simultaneously
  // No auto-expand logic to allow full collapse

  // Format date for display - Localized
  const formatDate = (dateString: string) => formatExpenseDate(dateString, language);

  const restoreCurrency = (saved: string) => {
    const predefined = CURRENCIES.some(c => c.code === saved);
    setCurrency(predefined ? saved : "OTHER");
    setCustomCurrency(predefined ? "" : saved);
  };

  const storeRate = (key: string, value: string, explicit = true) => {
    if (explicit) setSessionRates(prev => ({ ...prev, [key]: value }));
    if (!value) return;
    const timestamp = Date.now();
    setExchangeRates(prev => ({ ...prev, [key]: value }));
    setUpdatedAt(prev => ({ ...prev, [key]: timestamp }));
  };

  // #10: Auto-fetch exchange rate
  const fetchExchangeRate = async (currencyCode: string, explicit = true) => {
    if (!currencyCode || currencyCode === 'HKD' || currencyCode === 'OTHER') return;
    if (pendingRates.current.has(currencyCode)) return;
    const request = Symbol();
    pendingRates.current.set(currencyCode, request);
    setFetchingRate(true);
    try {
      const res = await fetch(`https://api.exchangerate-api.com/v4/latest/${currencyCode}`);
      if (!res.ok) throw new Error('API error');
      const data = await res.json();
      const rate = data.rates?.HKD;
      if (pendingRates.current.get(currencyCode) !== request) return;
      if (Number.isFinite(rate) && rate > 0) {
        storeRate(currencyCode, rate.toString(), explicit);
        showToast(t.rateLoaded(currencyCode));
      } else {
        showToast(t.rateFailed, "error");
      }
    } catch {
      if (pendingRates.current.get(currencyCode) === request) showToast(t.rateFailed, "error");
    } finally {
      if (pendingRates.current.get(currencyCode) === request) pendingRates.current.delete(currencyCode);
      setFetchingRate(pendingRates.current.size > 0);
    }
  };

  const requestMissingRate = (key: string) => {
    // A cleared field is a draft, not a rate to apply when selecting this currency again.
    if (sessionRates[key] === "") {
      setSessionRates(prev => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
    if (editRate?.originalCurrency !== key && /^[A-Z]{3}$/.test(key) && key !== "HKD" &&
        !sessionRates[key] && !tripRateFor(data?.expenses ?? [], key) && !exchangeRates[key]) {
      void fetchExchangeRate(key, false);
    }
  };

  // TripExpenses is keyed by code. Initial loads and focus/retry reloads share this path.
  const priorIds = useRef<string[] | null>(null);
  const syncMembers = useEffectEvent((trip: NonNullable<TripData>) => {
    const previous = priorIds.current;
    const ids = trip.members.map(member => member.id);
    priorIds.current = ids;
    if (!previous) {
      const saved = readPreference(`tripUtility_me_${trip.code}`);
      const me = saved && ids.includes(saved) ? saved : null;
      setMeId(me);
      setChoosingIdentity(!me && ids.length >= 2);
      setPayerId(resolveDefaultPayer(trip.members, me));
      setParticipantIds(ids);
      const currency = defaultCurrency(readPreference(`tripUtility_lastCurrency_${trip.code}`));
      lastCurrency.current = currency;
      restoreCurrency(currency);
      requestMissingRate(currency);
      return;
    }

    if (meId && !ids.includes(meId)) setMeId(null);
    if (!ids.includes(payerId)) setPayerId(resolveDefaultPayer(trip.members, meId));
    if (editingExpenseId) {
      // Never broaden an existing expense during a background refresh.
      setParticipantIds(participantIds.filter(id => ids.includes(id)));
      return;
    }
    const next = reconcileParticipants(participantIds, previous, ids);
    setParticipantIds(next);
    for (const member of trip.members) {
      if (!previous.includes(member.id) && !next.includes(member.id)) showToast(t.joinedSplit(member.name));
    }
  });
  useEffect(() => {
    if (data) syncMembers(data);
  }, [data]);

  // #1: Join trip by code
  const handleJoinTrip = () => {
    const trimmed = joinCode.trim().toUpperCase();
    if (!trimmed) {
      showToast(t.enterCode, "error");
      return;
    }
    router.push(`/expenses?code=${trimmed}`);
  };

  // --- 畫面渲染邏輯 ---

  // 情況 A: 正在跟 Server 拿資料
  if (loading) {
    return <TripLoader />;
  }

  // 情況 B: 有 code 但找不到資料 -> 顯示錯誤
  if (code && !data) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-night-asphalt px-4 text-cloud-white">
        <div className="w-full max-w-sm rounded-2xl bg-midnight-platform p-5 text-center">
          <h1 role="alert" className="text-lg font-semibold">
            {notFound ? t.missingTrip : loadAttempt ? t.retryFailed : t.offline}
          </h1>
          <p className="my-4 break-all font-mono text-sm text-mist-blue">{t.tripCode} · {code}</p>
          {!notFound && (
            <button onClick={() => setLoadAttempt(previous => previous + 1)}
              className="min-h-11 w-full rounded-xl bg-route-cyan font-bold text-night-asphalt">
              {t.retry}
            </button>
          )}
          <button onClick={() => router.push('/expenses')}
            className="mt-3 min-h-11 w-full rounded-xl border border-white/20 text-mist-blue">
            {t.anotherCode}
          </button>
        </div>
      </div>
    );
  }

  // 情況 C: 沒有 code -> 顯示「建立新旅程」
  if (!code) {
    return (
      <CreateTripScreen
        joinCode={joinCode}
        setJoinCode={setJoinCode}
        onJoin={handleJoinTrip}
        recentTrips={recentTrips}
        setRecentTrips={setRecentTrips}
        onOpenTrip={(c) => router.push(`/expenses?code=${c}`)}
        tripName={tripName}
        setTripName={setTripName}
        memberNames={memberNames}
        setMemberNames={setMemberNames}
        onCreate={handleCreateTrip}
        submitting={submitting}
      />
    );
  }

  // 情況 C2: 啱啱建立完 -> 先叫人記低旅程碼，之後先入記帳頁
  if (justCreated && data) {
    return (
      <TripCreatedScreen
        tripName={data.name}
        code={data.code}
        memberCount={data.members.length}
        onShare={handleShareLink}
        onCopyCode={async () => {
          const copied = await copyTextToClipboard(data.code);
          if (copied) {
            showToast(t.codeCopied);
          } else {
            showToast(t.codeFailed, "error");
          }
          return copied;
        }}
        onEnter={() => setCreatedCode(null)}
      />
    );
  }

  // 情況 D: 有 code 且有 data -> 顯示主畫面 (Dashboard)
  if (!data) {
    // 理論上不會到達這裡，但為了 TypeScript 類型安全
    return null;
  }

  const copyTripCode = async () => {
    const copied = await copyTextToClipboard(data.code);
    if (copied) {
      setCodeCopied(true);
      showToast(t.codeCopied);
      setTimeout(() => setCodeCopied(false), 1500);
    } else {
      showToast(t.codeFailed, "error");
    }
  };

  const mySummary = settlementSummary(settlements, meId, t);
  const rateDate = new Date(updatedAt[currentCurrency]);
  const rateHint = activeEditRate ? t.recordedRate(activeEditRate.originalCurrency, activeEditRate.rate.toFixed(4))
    : sessionRate === undefined && tripRate ? t.tripRate(formatDate(tripRate.date))
    : rateInput && Number.isFinite(rateDate.getTime()) ? t.rateUpdated(rateDate) : "";
  const addLabel = currentCurrency === "HKD" || currentCurrency === "OTHER"
    ? t.logExpense : `${t.logExpense} · ${currentCurrency}`;
  const dateLabel = date === todayISO ? t.today : formatDate(date);
  const dateChip = <span className={date === todayISO ? undefined : "text-signal-amber"}>{dateLabel}</span>;
  const splitLabel = splitMode === 'equal'
    ? (participantIds.length === data.members.length ? t.splitEveryone : t.splitCount(participantIds.length))
    : t.customSplit;

  return (
    <div
      className="min-h-[101vh] bg-night-asphalt px-4 pt-safe pb-40 text-cloud-white lg:pt-12"
      style={{
        backgroundImage:
          'radial-gradient(60rem 60rem at 0% 0%, rgba(94,235,255,0.06), transparent 60%), radial-gradient(52rem 52rem at 100% 100%, rgba(255,61,154,0.05), transparent 60%)',
        backgroundAttachment: 'fixed',
      }}
    >
      {namingCategory && (
        <NameSheet
          icon={findCategory(namingCategory)?.icon ?? ""}
          categoryLabel={t[(findCategory(namingCategory)?.id ?? "other") as "other"]}
          initialName={name}
          onSave={(value) => { setName(value); setNamingCategory(null); }}
          onSkip={() => setNamingCategory(null)}
        />
      )}
      {choosingIdentity && (
        <IdentitySheet members={data.members} onSkip={() => setChoosingIdentity(false)}
          onChoose={id => {
            savePreference(`tripUtility_me_${data.code}`, id);
            setMeId(id);
            if (!editingExpenseId) setPayerId(id);
            setChoosingIdentity(false);
          }} />
      )}
      {settingsOpen && (
        <TripSettingsSheet meId={meId} onChangeIdentity={() => {
          setSettingsOpen(false);
          setChoosingIdentity(true);
        }} trip={data} reloadTrip={reloadTrip} onRotated={setRotatedCode}
          onRename={() => {
            setSettingsOpen(false);
            setNameDraft(data.name);
            setNameEditing(true);
          }}
          onCopy={copyTripCode} showToast={showToast}
          onClose={() => {
            setSettingsOpen(false);
            requestAnimationFrame(() => settingsButton.current?.focus());
          }} />
      )}

      {/* Confirm Modal (#9) */}
      {confirmModal && (
        <ConfirmModal
          danger
          title={confirmModal.title}
          message={confirmModal.message}
          onConfirm={confirmModal.onConfirm}
          onClose={() => setConfirmModal(null)}
        />
      )}
      <div inert={settingsOpen} className="mx-auto max-w-md lg:max-w-5xl lg:grid lg:grid-cols-[1fr_420px] lg:items-start lg:gap-x-6">
          {/* Header — destination board */}
          <div className="mb-2 min-w-0 pt-2 lg:pt-0 lg:col-start-1 lg:row-start-1 lg:mb-5">
            {/* Top strip: 產品/航線識別 + 改名 + 語言切換 */}
            <div className="flex items-center justify-between gap-2 lg:mb-2">
              <h1 className="min-w-0 flex-1 truncate text-xl font-extrabold lg:hidden" title={data.name}>{data.name}</h1>
              <span className="hidden lg:inline font-mono text-[11px] uppercase tracking-[0.25em] text-mist-blue">
                {t.nightRoute}
              </span>
              <div className="flex flex-shrink-0 items-center gap-2">
                <button onClick={handleShareLink} aria-label={`${t.shareTrip} · ${t.shareWarning}`}
                  className="grid size-11 place-items-center rounded-lg bg-route-cyan text-night-asphalt lg:hidden">
                  <Share2 size={18} />
                </button>
                <button
                  aria-label={t.tripSettings}
                  className="min-h-11 min-w-11 rounded-lg border border-white/15 px-2 text-sm text-route-cyan hover:border-route-cyan"
                  ref={settingsButton}
                  disabled={nameSaving || submitting || isPending}
                  onClick={() => setSettingsOpen(true)}
                >
                  <Settings className="mx-auto lg:hidden" size={18} />
                  <span className="hidden lg:inline">{t.tripSettings}</span>
                </button>
                {!nameEditing && (
                  <button
                    onClick={() => { setNameDraft(data.name); setNameEditing(true); }}
                    className="hidden lg:flex h-11 w-11 items-center justify-center rounded-lg border border-white/15 text-mist-blue transition-colors hover:border-route-cyan/60 hover:text-cloud-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-route-cyan"
                    aria-label={t.renameTrip}
                    title={t.renameTrip}
                  >
                    <Pencil className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
                <ThemeToggle />
                <button
                  onClick={() => setLanguage(language === 'zh' ? 'en' : 'zh')}
                  className="min-h-11 min-w-11 rounded-full border border-white/15 px-3 py-1 text-xs font-bold text-mist-blue transition-colors hover:border-route-cyan/60 hover:text-cloud-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-route-cyan"
                  aria-label={t.switchLanguage}
                >
                  {t.languageName}
                </button>
              </div>
            </div>

            {/* 目的地大字：旅程名（可即場改名） */}
            {nameEditing ? (
              <input
                type="text"
                autoFocus
                value={nameDraft}
                disabled={nameSaving}
                maxLength={50}
                onChange={(e) => setNameDraft(e.target.value)}
                onBlur={async () => {
                  const trimmed = nameDraft.trim();
                  if (!trimmed || trimmed === data.name) {
                    setNameEditing(false);
                    return;
                  }
                  try {
                    setNameSaving(true);
                    unwrap(await renameTrip(data.code, trimmed));
                    await reloadTrip();
                    showToast(t.renamed);
                  } catch (e) {
                    showToast(actionMessage(e, t.offlineChange, t.renameFailed), "error");
                  } finally {
                    setNameSaving(false);
                    setNameEditing(false);
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') (e.currentTarget as HTMLInputElement).blur();
                  if (e.key === 'Escape') { setNameEditing(false); }
                }}
                className="mt-2 w-full min-w-0 border-b-2 border-route-cyan/60 bg-transparent px-0 py-0 text-xl font-extrabold tracking-tight text-cloud-white focus:border-route-cyan focus:outline-none lg:text-5xl"
                aria-label={t.renameTrip}
              />
            ) : (
              <h1
                className="hidden lg:block cursor-text break-words text-4xl font-extrabold leading-[1.05] tracking-tight text-cloud-white transition-colors hover:text-route-cyan sm:text-5xl"
                title={t.renameTrip}
                onClick={() => { setNameDraft(data.name); setNameEditing(true); }}
              >
                {data.name}
              </h1>
            )}

            {/* 航線識別碼 + compact 總支出 */}
            <div className="mt-3 hidden lg:flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
              <div className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-midnight-platform pl-3 pr-1 py-1">
                <span className="font-mono text-xs tracking-[0.2em] text-route-cyan">{data.code}</span>
                <button
                  onClick={copyTripCode}
                  className={`ml-1 flex min-h-11 min-w-11 items-center justify-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-route-cyan ${
                    codeCopied
                      ? 'bg-route-cyan/15 text-route-cyan'
                      : 'text-mist-blue hover:bg-white/5 hover:text-cloud-white'
                  }`}
                  aria-label={t.copyCode}
                  title={t.copyCode}
                >
                  {codeCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
              <div className="text-right">
                <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-route-cyan">{t.route}</div>
                <div className="text-xs font-medium text-mist-blue">
                  {t.travelers(data.members.length)}
                </div>
              </div>
            </div>

            {/* 分享權限提示：講清楚有連結嘅人都入到嚟 */}
            <p className="mt-2 hidden text-xs text-mist-blue lg:block">
              🔓 {t.shareWarning}
            </p>
            {mySummary.length > 0 && (
              <button
                type="button"
                aria-expanded={settlementsExpanded}
                aria-controls="settlement-section-panel"
                className="flex min-h-11 w-full items-center justify-between gap-2 text-left text-sm font-medium text-route-cyan"
                onClick={() => {
                  setSettlementsExpanded(true);
                  requestAnimationFrame(() => {
                    const toggle = document.getElementById("settlement-toggle");
                    toggle?.focus({ preventScroll: true });
                    toggle?.scrollIntoView({
                      block: "start",
                      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
                    });
                  });
                }}
              >
                <span className="min-w-0 break-words">
                  {mySummary.map(line => <span className="block" key={line}>{line}</span>)}
                </span>
                <ChevronDown aria-hidden="true" className="size-4 shrink-0" />
              </button>
            )}
            {rotated && (
              <button className="mt-2 min-h-11 w-full rounded-xl bg-route-cyan font-bold text-night-asphalt"
                onClick={async () => { if (await handleShareLink()) setRotatedCode(null); }}>
                {t.shareNew}
              </button>
            )}
          </div>

          {/* 霓虹航線帶：真實成員 = 命名站點，亮起現時付款人，尾接 magenta 結算分支 */}
          <div className="hidden lg:block lg:col-start-1 lg:row-start-2">
            <NeonRouteRibbon
              members={data.members}
              activeId={payerId}
              routeLabel={t.route}
              branchLabel={t.repayment}
            />
          </div>

          {/* Favorites Modal */}
          {showFavoritesModal && (
            <FavoritesModal onClose={() => setShowFavoritesModal(false)} />
          )}
          {/* 右欄：Quick Add 車票／月台捕捉台（桌面 sticky） */}
          <div className="lg:col-start-2 lg:row-start-1 lg:row-span-2 lg:sticky lg:top-4">
          {/* Add Expense Form — ticket-cut transit deck */}
          <div ref={formRef} className={`relative mb-8 flex flex-col gap-1.5 overflow-hidden rounded-tl-[28px] rounded-br-[28px] rounded-tr-lg rounded-bl-lg border px-4 py-3 transition-all duration-500 lg:gap-4 lg:p-5 ${
            editingExpenseId
              ? `border-signal-amber/50 bg-midnight-platform ${editFlash ? 'ring-4 ring-signal-amber/60' : 'ring-1 ring-signal-amber/30'}`
              : 'border-white/10 bg-midnight-platform'
          }`}>
             {/* 車票頂部訊號燈條：cyan 主航線／編輯時 amber 注意 */}
             <div aria-hidden="true" className={`absolute inset-x-0 top-0 h-[3px] ${editingExpenseId ? 'bg-signal-amber' : 'bg-gradient-to-r from-route-cyan via-route-cyan/50 to-transparent'}`} />
             {/* #3: Edit mode banner */}
             {editingExpenseId && (
               <div className="-mt-1 flex items-center justify-between rounded-lg bg-signal-amber/15 px-3 py-2 text-xs font-bold text-signal-amber">
                 <span>✏️ {t.editMode}</span>
                 <button onClick={handleCancelEdit} className="min-h-11 min-w-11 text-mist-blue hover:text-cloud-white">✕ {t.cancel}</button>
               </div>
             )}
             {/* Quick Add heading — 月台資訊 */}
             <div className="flex items-end justify-between gap-2">
               <h2 ref={formHeading} tabIndex={-1} className="shrink-0 text-lg font-bold text-route-cyan">{t.nextStop}</h2>
               <p className="pb-0.5 text-right text-xs text-mist-blue">{dateChip} · {splitLabel}</p>
             </div>
             {/* 類別 = 路線站點（橫向排列，可捲動；44px targets） */}
             <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {CATEGORIES.map((c) => {
                  const color = CATEGORY_COLORS[c.id] || '#6b7280';
                  const isSelected = category === c.id;
                  return (
                    <button
                      key={c.id}
                      onClick={() => { setCategory(c.id); setNamingCategory(c.id); }}
                      aria-pressed={isSelected}
                      className={`group relative flex h-[50px] min-w-[48px] flex-auto shrink-0 flex-col items-center justify-center gap-0.5 rounded-xl border px-2 py-1.5 transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-route-cyan focus-visible:ring-offset-2 focus-visible:ring-offset-night-asphalt motion-reduce:transition-none motion-reduce:active:scale-100 lg:h-14 lg:py-2 ${
                        isSelected
                          ? 'border-route-cyan bg-route-cyan/10 shadow-[0_0_12px_rgba(94,235,255,0.25)]'
                          : 'border-white/10 bg-elevated-ink/60 hover:border-white/25'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: color, boxShadow: isSelected ? `0 0 6px ${color}` : undefined }}
                      />
                      <span className="text-lg leading-none">{c.icon}</span>
                      <span className={`px-0.5 text-center text-[11px] leading-tight ${isSelected ? 'font-bold text-cloud-white' : 'text-mist-blue'}`}>
                        {t[c.id]}
                      </span>
                    </button>
                  );
                })}
             </div>

             {/* 記錄名：揀類別時彈框入；有名先顯示，撳個名再改、撳 ✕ 清走 */}
             {name && (
               <div className="flex min-h-11 items-center gap-1 rounded-xl border border-white/10 bg-elevated-ink pl-3">
                 <button type="button" onClick={() => setNamingCategory(category)}
                   aria-label={`${t.expenseName} · ${name}`}
                   className="min-h-11 min-w-0 flex-1 truncate text-left text-base font-medium text-cloud-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-route-cyan">
                   {findCategory(category)?.icon} {name}
                 </button>
                 <button type="button" onClick={() => setName("")} aria-label={t.clearName}
                   className="grid size-11 shrink-0 place-items-center rounded-xl text-mist-blue hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-route-cyan">
                   ✕
                 </button>
               </div>
             )}

             {/* 車票穿孔分隔線：站點資訊 ↕ 金額月台 */}
             <div aria-hidden="true" className="ticket-perf mx-1" />

             {/* Currency + Amount (金額月台 — 主要資料) */}
             <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] gap-3">
               <label className="flex flex-col gap-1">
                 <span className="text-xs font-medium text-mist-blue">{t.currency}</span>
                 <select
                   value={currency}
                   onChange={(e) => {
                     const newCurrency = e.target.value;
                     setCurrency(newCurrency);
                     requestMissingRate(newCurrency);
                     if (newCurrency === 'OTHER') {
                       setCustomCurrency('');
                     }
                   }}
                   className="h-[52px] w-full appearance-none rounded-xl border border-white/10 bg-elevated-ink px-3 text-center text-base font-medium leading-normal text-cloud-white placeholder:text-mist-blue focus:border-route-cyan focus:outline-none focus-visible:ring-2 focus-visible:ring-route-cyan"
                   style={{
                     backgroundImage: `url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%235eebff' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3e%3c/svg%3e")`,
                     backgroundPosition: 'right 0.5rem center',
                     backgroundRepeat: 'no-repeat',
                     backgroundSize: '1.5em 1.5em',
                   }}
                 >
                   {CURRENCIES.map(c => (
                     <option key={c.code} value={c.code}>
                       {c.flag} {c.code === 'OTHER' ? t.otherCurrency : c.code} {language === 'zh' && c.code === 'HKD' ? t.currencyLabel : ''}
                     </option>
                   ))}
                 </select>
               </label>

               <label className="flex flex-col gap-1">
                 <span className="text-xs font-medium text-mist-blue">{t.amount}</span>
                 <input
                   type="number"
                   step="0.01"
                   inputMode="decimal"
                   autoComplete="off"
                   placeholder={`${t.amountPh} (${getFinalCurrency() === 'OTHER' ? t.otherCurrency : getFinalCurrency()})`}
                   value={amount}
                   onChange={(e) => setAmount(e.target.value)}
                   className="h-[52px] w-full appearance-none rounded-xl border border-white/10 bg-elevated-ink px-3 text-right font-mono text-2xl font-bold leading-normal tracking-tight text-cloud-white caret-route-cyan placeholder:text-base placeholder:font-sans placeholder:font-normal placeholder:text-mist-blue focus:border-route-cyan focus:outline-none focus-visible:ring-2 focus-visible:ring-route-cyan"
                 />
               </label>
             </div>

             {/* Custom Currency Input */}
             {currency === 'OTHER' && (
               <input
                 type="text"
                 placeholder={t.currencyExample}
                 aria-label={t.enterCurrencyCode}
                 value={customCurrency}
                 onBlur={() => requestMissingRate(getFinalCurrency())}
                 onChange={(e) => setCustomCurrency(e.target.value.toUpperCase())}
                 className="w-full rounded-xl border border-white/10 bg-elevated-ink p-3 text-base text-cloud-white placeholder:text-mist-blue focus:border-route-cyan focus:outline-none"
                 maxLength={5}
               />
             )}

             {/* Exchange Rate + HKD preview — amber 匯率注意訊號 */}
             {((currency !== 'HKD' && currency !== 'OTHER') ||
               (currency === 'OTHER' && customCurrency.trim())) && (
               <div className="rounded-xl bg-signal-amber/[0.06] px-2 py-1 ring-1 ring-inset ring-signal-amber/30">
                 <div className={activeEditRate ? "hidden" : "flex items-center gap-2"}>
                   <span className="whitespace-nowrap rounded-md bg-signal-amber/15 px-2 py-1 font-mono text-xs font-bold text-signal-amber">
                     {t.ratePrefix(currentCurrency)}
                   </span>
                   <input
                     type="number"
                     step="0.000001"
                     inputMode="decimal"
                     placeholder="0.000000"
                     value={rateInput}
                     onChange={(e) => {
                       const code = getFinalCurrency();
                       pendingRates.current.delete(code);
                       setFetchingRate(pendingRates.current.size > 0);
                       storeRate(code, e.target.value);
                     }}
                     className="h-11 min-w-11 flex-1 rounded-lg border border-white/10 bg-elevated-ink px-2 py-1.5 font-mono text-base text-cloud-white focus:border-signal-amber focus:outline-none"
                     aria-label={t.rateLabel(getFinalCurrency())}
                   />
                   <span className="font-mono text-xs text-signal-amber">{t.rateUnit}</span>
                   <button
                     onClick={() => fetchExchangeRate(getFinalCurrency())}
                     disabled={fetchingRate}
                     className="flex min-h-11 min-w-11 items-center justify-center rounded-lg bg-signal-amber/15 text-xs text-signal-amber transition-colors hover:bg-signal-amber/25 disabled:opacity-50"
                     aria-label={t.autoRate}
                     title={t.autoRate}
                   >
                     {fetchingRate ? <Loader2 className="w-4 h-4 animate-spin" /> : <RotateCw className="w-4 h-4" />}
                   </button>
                 </div>
                 <p className="flex flex-wrap items-center gap-x-1 text-xs text-mist-blue empty:hidden">
                   {rateHint && <span>{rateHint}</span>}
                   {amount && calculateHKD() > 0 && (
                     <span className="shrink-0 text-signal-amber">
                       {rateHint && "· "}≈ {formatHKD(calculateHKD())}
                     </span>
                   )}
                 </p>
               </div>
             )}

             {/* 付款人 (default view) — 亮起現時站點 */}
             <div className="space-y-1.5">
                  <span className="block text-xs text-mist-blue">{t.whoPaid}</span>
                  <div className="flex flex-wrap gap-2 px-1 py-1 lg:gap-3 lg:py-3">
                    {data.members.map((m, idx) => (
                      <div key={m.id} className="w-12 text-center">
                        <button
                          onClick={() => setPayerId(m.id)}
                          className={`relative mx-auto flex size-11 lg:size-12 items-center justify-center rounded-full border-2 text-sm font-bold text-cloud-white transition-all ${
                            payerId === m.id
                              ? 'scale-110 border-route-cyan shadow-[0_0_14px_rgba(94,235,255,0.6)]'
                              : 'border-white/15 hover:scale-105'
                          }`}
                          style={avatarStyle(idx)}
                          aria-label={`${t.payer} ${m.name}`}
                          aria-pressed={payerId === m.id}
                          title={m.name}
                        >
                          {getAvatarText(m.name)}
                          {payerId === m.id && (
                            <div className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full border-2 border-night-asphalt bg-route-cyan text-night-asphalt">
                              <Check className="h-3 w-3" strokeWidth={3} />
                            </div>
                          )}
                        </button>
                        <div className="mt-1 truncate text-xs" title={m.name}>{m.name}</div>
                      </div>
                    ))}
                  </div>
                </div>

             {(() => {
               const missing: string[] = [];
               if (!amountValue) missing.push(t.amount);
               if (!payerId) missing.push(t.payer);
               if (participantIds.length === 0) missing.push(t.participant);
               const finalCur = getFinalCurrency();
               if (finalCur !== 'HKD' && !(effectiveRate > 0)) missing.push(t.exchangeRate);
               return missing.length > 0 ? (
                 <div className="text-center text-xs text-mist-blue">
                   {t.missingFields} · <span className="font-medium text-signal-amber">{missing.join(language === 'zh' ? '、' : ', ')}</span>
                 </div>
               ) : null;
             })()}

             {editingExpenseId ? (
               <div className="space-y-2">
                 <button
                   onClick={handleUpdateExpense}
                   disabled={submitting || isPending}
                   className="flex w-full items-center justify-center gap-2 rounded-tl-2xl rounded-br-2xl rounded-tr-md rounded-bl-md bg-signal-amber py-3.5 text-base font-bold text-night-asphalt shadow-[0_0_20px_rgba(255,184,77,0.35)] transition-colors hover:bg-signal-amber/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal-amber focus-visible:ring-offset-2 focus-visible:ring-offset-night-asphalt disabled:opacity-50"
                 >
                   {submitting || isPending ? <><Loader2 className="w-4 h-4 animate-spin" /> {t.updating}</> : t.updateRecord}
                 </button>
                 <button
                   onClick={handleCancelEdit}
                   disabled={submitting || isPending}
                   className="w-full rounded-xl border border-white/10 bg-elevated-ink py-3 font-bold text-cloud-white transition-colors hover:bg-white/10 disabled:opacity-50"
                 >
                   {t.cancelEdit}
                 </button>
               </div>
             ) : (
               <button
                 onClick={handleAddExpense}
                 disabled={submitting || isPending}
                 aria-label={addLabel}
                 className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-tl-2xl rounded-br-2xl rounded-tr-md rounded-bl-md bg-route-cyan py-3.5 text-base font-extrabold tracking-tight text-night-asphalt shadow-[0_0_20px_rgba(94,235,255,0.4)] transition-all hover:bg-route-cyan/90 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-route-cyan focus-visible:ring-offset-2 focus-visible:ring-offset-night-asphalt disabled:opacity-50 motion-reduce:active:scale-100"
               >
                 {submitting || isPending ? <><Loader2 className="w-4 h-4 animate-spin" /> {t.adding}</> : (<>{addLabel}<ArrowRight className="h-4 w-4" aria-hidden="true" /></>)}
               </button>
             )}
             {isPending && <SlowNotice />}

             {/* 調整分帳 (collapsible advanced) */}
             <details
               open={advancedOpen}
               onToggle={(e) => setAdvancedOpen(e.currentTarget.open)}
               className="group overflow-hidden rounded-xl border border-white/10 bg-elevated-ink/50"
             >
               <summary
                 className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-2 rounded-xl px-3 py-2 transition-colors hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-route-cyan [&::-webkit-details-marker]:hidden"
                 aria-label={`${t.adjustSplit} · ${splitLabel} · ${dateLabel}`}
               >
                 <span className="flex min-w-0 items-center gap-2 text-sm font-medium text-cloud-white">
                   ⚙️ {t.adjustSplit}
                   <span className="truncate text-xs text-mist-blue">
                     {splitLabel} · {dateChip}
                   </span>
                 </span>
                 <ChevronDown className="w-4 h-4 flex-shrink-0 text-mist-blue transition-transform group-open:rotate-180" aria-hidden="true" />
               </summary>
               <div className="space-y-3 px-3 pb-3 pt-1">

                {/* Date + Note (inner controls) */}
                <details className="group/dn overflow-hidden rounded-lg border border-white/10 bg-midnight-platform">
                  <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between rounded-lg px-3 transition-colors hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-route-cyan [&::-webkit-details-marker]:hidden">
                    <span className="min-w-0 flex-1 truncate text-sm text-cloud-white">
                      📅 {dateChip}
                      {note && <span className="text-mist-blue"> · 📝 {note}</span>}
                    </span>
                    <ChevronDown className="ml-2 w-4 h-4 flex-shrink-0 text-mist-blue transition-transform group-open/dn:rotate-180" aria-hidden="true" />
                  </summary>
                  <div className="grid grid-cols-2 gap-3 px-3 pb-3 pt-1">
                    <label className="contents">
                      <span className="sr-only">{t.date}</span>
                      <input
                        type="date"
                        value={date}
                        onChange={(e) => { if (e.target.value) setDate(e.target.value); }}
                        className="h-[44px] w-full appearance-none rounded-lg border border-white/10 bg-elevated-ink px-3 text-base font-medium leading-normal text-cloud-white focus:border-route-cyan focus:outline-none"
                      />
                    </label>
                    <label className="contents">
                      <span className="sr-only">{t.note}</span>
                      <input
                        type="text"
                        placeholder={t.notePh}
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        className="h-[44px] w-full rounded-lg border border-white/10 bg-elevated-ink px-3 text-base font-medium leading-normal text-cloud-white placeholder:text-mist-blue focus:border-route-cyan focus:outline-none"
                      />
                    </label>
                  </div>
                </details>

                {/* 誰分擔 - Avatar Style with 全選/全不選 */}
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between">
                    <span className="text-xs text-mist-blue">{t.whoSplit}</span>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setParticipantIds(data.members.map(m => m.id))}
                        className="min-h-11 rounded-lg bg-route-cyan/15 px-3 py-1 text-xs font-medium text-route-cyan transition-colors hover:bg-route-cyan/25"
                      >
                        {t.selectAll}
                      </button>
                      <button
                        onClick={() => setParticipantIds([])}
                        className="min-h-11 rounded-lg bg-white/5 px-3 py-1 text-xs font-medium text-mist-blue transition-colors hover:bg-white/10"
                      >
                        {t.deselectAll}
                      </button>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-3 px-1 py-3">
                    {data.members.map((m, idx) => {
                      const isSelected = participantIds.includes(m.id);
                      return (
                        <div key={m.id} className="w-12 text-center">
                          <button
                            onClick={() => setParticipantIds(prev =>
                              prev.includes(m.id)
                                ? prev.filter(p => p !== m.id)
                                : [...prev, m.id]
                            )}
                            className={`relative flex h-12 w-12 items-center justify-center rounded-full border-2 text-sm font-bold text-cloud-white transition-all ${
                              isSelected
                                ? 'scale-110 border-route-cyan shadow-[0_0_12px_rgba(94,235,255,0.5)]'
                                : 'border-white/15 hover:scale-105'
                            }`}
                            style={avatarStyle(idx)}
                            aria-label={`${t.participant} ${m.name}`}
                            aria-pressed={isSelected}
                            title={m.name}
                          >
                            {getAvatarText(m.name)}
                            {isSelected && (
                              <div className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full border-2 border-night-asphalt bg-route-cyan">
                                <Check className="h-3 w-3 text-night-asphalt" strokeWidth={3} />
                              </div>
                            )}
                          </button>
                          <div className="mt-2 truncate text-xs" title={m.name}>{m.name}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Split Mode Toggle (segmented control) */}
                {participantIds.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2 pt-2">
                    <span className="whitespace-nowrap text-xs text-mist-blue">{t.splitMode}:</span>
                    <div className="flex rounded-full border border-white/10 bg-midnight-platform p-0.5" role="group" aria-label={t.splitMode}>
                      <button
                        onClick={() => {
                          if (splitMode !== 'equal') setSplitMode('equal');
                        }}
                        aria-pressed={splitMode === 'equal'}
                        className={`min-h-11 whitespace-nowrap rounded-full px-3 py-1 text-xs transition-all ${
                          splitMode === 'equal'
                            ? 'bg-route-cyan font-bold text-night-asphalt'
                            : 'text-mist-blue hover:text-cloud-white'
                        }`}
                      >
                        {t.equalSplit}
                      </button>
                      <button
                        onClick={() => {
                          if (splitMode !== 'custom') setSplitMode('custom');
                        }}
                        aria-pressed={splitMode === 'custom'}
                        className={`min-h-11 whitespace-nowrap rounded-full px-3 py-1 text-xs transition-all ${
                          splitMode === 'custom'
                            ? 'bg-route-cyan font-bold text-night-asphalt'
                            : 'text-mist-blue hover:text-cloud-white'
                        }`}
                      >
                        {t.customSplit}
                      </button>
                    </div>
                  </div>
                )}

                {/* Custom Split Inputs */}
                {splitMode === 'custom' && participantIds.length > 0 && (
                  <div className="space-y-2 rounded-xl border border-white/10 bg-midnight-platform p-3">
                    <div className="mb-2 text-xs text-mist-blue">{t.splitHeading(currentCurrency)}</div>
                    {participantIds.map(pid => {
                      const member = data.members.find(m => m.id === pid);
                      if (!member) return null;

                      return (
                        <div key={pid} className="flex items-center gap-2">
                          <span className="w-20 break-all text-sm text-cloud-white">{member.name}:</span>
                          <input
                            type="number"
                            step="0.01"
                            inputMode="decimal"
                            placeholder={foreign ? "0" : "0.00"}
                            aria-label={`${t.splitInput(member.name)} (${currentCurrency})`}
                            value={customSplits[pid] || ''}
                            onChange={(e) => {
                              setStoredSplits(null);
                              setCustomSplits(prev => ({
                                ...prev,
                                [pid]: e.target.value,
                              }));
                            }}
                            className="min-h-11 min-w-11 flex-1 rounded-lg border border-white/10 bg-elevated-ink p-2 font-mono text-base text-cloud-white focus:border-route-cyan focus:outline-none"
                          />
                        </div>
                      );
                    })}

                    {/* Validation Display */}
                    {(() => {
                      const total = amountValue;
                      if (!(total > 0)) return null;

                      for (const id of participantIds) {
                        if (!customSplits[id]?.trim()) continue;
                        const share = parseMoneyInput(customSplits[id]);
                        if (!share.ok) return <p role="alert" className="text-xs text-signal-amber">
                          {share.reason === "precision" ? t.splitPrecision :
                            share.reason === "max" ? t.amountMax : t.errInvalidAmount}
                        </p>;
                      }
                      const allocated = splitTotalCents(customSplits);
                      const diffCents = splitDifferenceCents(total, customSplits);
                      const difference = splitFormat(Math.abs(diffCents) / 100);
                      const targetId = pickFillTarget(participantIds, customSplits);
                      if (!targetId) return null;
                      const blankCount = participantIds.filter(id => !customSplits[id]?.trim()).length;
                      const target = data.members.find(m => m.id === targetId);
                      const canFill = diffCents !== 0 && fillRemainder(total, customSplits, targetId) !== null;

                      return (
                        <div className="mt-2 space-y-2 text-xs">
                          {reuseStored && diffCents !== 0 && <p className="text-signal-amber">{t.storedSplitHint}</p>}
                          <div aria-live="polite" className={`font-mono ${!blankCount && diffCents === 0 ? 'text-route-cyan' : 'text-route-magenta'}`}>
                            {t.splitAllocated(splitFormat(allocated / 100), splitFormat(toCents(total) / 100))}{' '}
                            {blankCount ? t.splitUnfilled(blankCount) : diffCents === 0 ? t.splitBalanced : diffCents > 0 ? t.splitShort(difference) : t.splitOver(difference)}
                          </div>
                          {diffCents !== 0 && target && (
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                disabled={!canFill}
                                onClick={() => {
                                  setStoredSplits(null);
                                  setCustomSplits(prev => fillRemainder(total, prev, targetId) ?? prev);
                                }}
                                className="min-h-11 min-w-11 break-all rounded-lg border border-route-cyan/40 px-3 py-2 text-route-cyan disabled:opacity-50"
                              >
                                {t.splitFill(target.name)}
                              </button>
                              {!canFill && <span className="text-signal-amber">{t.splitOthersExceed}</span>}
                            </div>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                )}
               </div>
             </details>
          </div>
          </div>

          {/* 左欄：夜行帳簿（結算方向 → 總額 → 結餘 → 記錄） */}
          <div className="lg:col-start-1 lg:row-start-3 lg:min-w-0">

          {/* Settlement Plan Section - hide when no expenses */}
          {optimisticExpenses.length > 0 && (
            <SettlementSection
              meId={meId}
              settlements={settlements.map(s => ({ ...s, amountHKD: Math.round(s.amount * 100) / 100 }))}
              members={data.members}
              onRecordPayment={handleRecordPayment}
              onRefresh={paymentNeedsRefresh ? () => reloadTrip() : undefined}
              disabled={isPending || submitting || paymentNeedsRefresh}
              expanded={settlementsExpanded}
              onToggle={() => setSettlementsExpanded(!settlementsExpanded)}
            />
          )}

          {/* Total Card - Premium Gradient */}
          <TotalCard
            summary={spending}
            categoryFilter={categoryFilter}
            setCategoryFilter={setCategoryFilter}
          />

          {/* Action Buttons Row - Share is the primary action, rest live in a 更多 overflow menu */}
          <div className="flex items-stretch gap-2 mb-6">
            <button
              onClick={handleShareLink}
              className="flex h-11 min-h-11 flex-grow items-center justify-center gap-2 rounded-xl bg-route-cyan font-bold text-night-asphalt transition-all hover:bg-route-cyan/90 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-route-cyan focus-visible:ring-offset-2 focus-visible:ring-offset-night-asphalt motion-reduce:active:scale-100"
              aria-label={`${t.shareTrip} · ${t.shareAccess}`}
            >
              <Share2 className="w-[18px] h-[18px]" />
              {t.shareTrip}
            </button>
            <details ref={moreMenu} className="relative">
              <summary
                className="flex h-11 min-h-11 min-w-11 cursor-pointer list-none items-center justify-center gap-1 rounded-xl border border-white/10 bg-elevated-ink px-4 text-mist-blue transition-all hover:bg-white/10 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-route-cyan [&::-webkit-details-marker]:hidden motion-reduce:active:scale-100"
                aria-label={t.more}
              >
                {t.more}
                <ChevronDown className="w-4 h-4" aria-hidden="true" />
              </summary>
              <div className="absolute right-0 z-20 mt-2 w-48 overflow-hidden rounded-xl border border-white/10 bg-elevated-ink shadow-lg">
                <button
                  onClick={(e) => {
                    handleExportExcel();
                    e.currentTarget.closest('details')?.removeAttribute('open');
                  }}
                  className="flex h-11 min-h-11 w-full items-center gap-3 px-4 text-sm text-cloud-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-route-cyan focus-visible:ring-inset"
                >
                  <FileSpreadsheet className="w-[18px] h-[18px]" />
                  {t.export}
                </button>
                <button
                  onClick={(e) => {
                    setShowFavoritesModal(true);
                    e.currentTarget.closest('details')?.removeAttribute('open');
                  }}
                  className="flex h-11 min-h-11 w-full items-center gap-3 px-4 text-sm text-cloud-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-route-cyan focus-visible:ring-inset"
                >
                  <Star className="w-[18px] h-[18px]" />
                  {t.favorite}
                </button>
                <button
                  onClick={(e) => {
                    router.push('/expenses');
                    e.currentTarget.closest('details')?.removeAttribute('open');
                  }}
                  className="flex h-11 min-h-11 w-full items-center gap-3 px-4 text-sm text-cloud-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-route-cyan focus-visible:ring-inset"
                >
                  <FolderPlus className="w-[18px] h-[18px]" />
                  {t.newTrip}
                </button>
              </div>
            </details>
          </div>


          {/* Balances Section - hide when no expenses */}
          {optimisticExpenses.length > 0 && (
            <BalancesSection
              meId={meId}
              byMember={spending.byMember}
              members={data.members}
              balances={balances}
              expanded={balancesExpanded}
              onToggle={() => setBalancesExpanded(!balancesExpanded)}
            />
          )}

          {/* Records List - Grouped by Date */}
          <RecordsList
            dateGroups={expensesByDate}
            members={data.members}
            categoryFilter={categoryFilter}
            setCategoryFilter={setCategoryFilter}
            expandedDates={expandedDates}
            setExpandedDates={setExpandedDates}
            onEdit={handleEdit}
            onDelete={handleDelete}
            formatDate={formatDate}
            expanded={recordsExpanded}
            onToggle={() => setRecordsExpanded(!recordsExpanded)}
          />

          </div>

          {/* Footer Branding */}
          <div className="mt-6 mb-4 text-center lg:col-span-2">
            <a
              href="https://www.instagram.com/midlife_ai_hk"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-1.5 text-xs text-mist-blue transition-colors hover:text-cloud-white"
            >
              <span>{t.madeBy}</span>
              <span className="font-medium">@midlife_ai_hk</span>
            </a>
          </div>
      </div>
    </div>
  );
}

export default function ExpensesPage() {
  const { theme } = useTheme();
  return (
    <Suspense fallback={<TripLoader />}>
      <Toaster position="top-center" theme={theme} expand={false} />
      <ExpensesPageContent />
    </Suspense>
  );
}
