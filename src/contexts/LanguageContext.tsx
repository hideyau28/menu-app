"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

const STORAGE_KEY = 'tripUtility_language';

type Language = 'zh' | 'en';

interface Translations {
  // UI Labels
  totalExpense: string;
  currency: string;
  amount: string;
  date: string;
  note: string;
  whoPaid: string;
  whoSplit: string;
  selectAll: string;
  deselectAll: string;
  splitMode: string;
  equalSplit: string;
  customSplit: string;
  splitAllocated: (allocated: string, total: string) => string;
  splitShort: (diff: string) => string;
  splitOver: (diff: string) => string;
  splitBalanced: string;
  splitFill: (name: string) => string;
  splitOthersExceed: string;
  exchangeRate: string;
  enterCurrencyCode: string;

  // Section Headers
  balances: string;
  settlements: string;
  recordPayment: string;
  confirmPayment: string;
  paymentRecorded: string;
  paymentFailed: string;
  paymentRefreshFailed: string;
  allSettled: string;
  pendingPayments: (count: number) => string;
  paymentPrompt: (from: string, amount: string, to: string) => string;
  paymentRecord: (from: string, amount: string, to: string) => string;
  recordList: string;

  // Buttons & Actions
  tripNotFound: string;
  refreshPage: string;
  export: string;
  share: string;
  favorite: string;
  newTrip: string;
  refresh: string;
  addRecord: string;
  updateRecord: string;
  cancel: string;
  delete: string;
  editMode: string;

  // Categories
  dining: string;
  transport: string;
  hotel: string;
  shopping: string;
  activity: string;
  other: string;

  // Status & Messages
  noRecords: string;
  noSettlements: string;
  totalPaid: string;
  totalConsumed: string;
  balance: string;
  paid: string;
  consumed: string;
  even: string;
  records: string;

  // Create Trip
  createTrip: string;
  tripName: string;
  tripNamePlaceholder: string;
  member: string;
  startTrip: string;

  // Error Messages
  incompleteData: string;
  pleaseEnterRate: string;
  splitAmountMismatch: string;
  enterAllSplits: string;

  // List Terms (Task 2)
  paidSuffix: string;
  origPrefix: string;
  recordsCount: string;
  recordsSuffix: string;

  // Placeholders (Task 2)
  amountPh: string;
  notePh: string;
  dateFmt: string;

  // Select (Task 2)
  currencyLabel: string;
  currencySuffix: string;

  // Balances (Task 1)
  totalAdvanced: string;
  totalSpent: string;

  // Status Badges
  status_get: string;
  status_pay: string;

  // Error toasts
  errInvalidAmount: string;
  errMissingFields: string;
  errSplitNegative: string;
  errSplitMismatch: (diff: string) => string;
  errSplitEmpty: string;
  recordedRate: (currency: string, rate: string) => string;
  errEnterRate: (currency: string) => string;

  // Empty states
  emptyRecords: string;
  emptyRecordsHint: string;
  emptySettlements: string;
  emptyFiltered: string;
  emptyFilteredHint: string;
}

const translations: Record<Language, Translations> = {
  zh: {
    // UI Labels
    totalExpense: '總開支',
    currency: '幣別',
    amount: '金額',
    date: '日期',
    note: '備註',
    whoPaid: '誰付錢',
    whoSplit: '誰分擔',
    selectAll: '全選',
    deselectAll: '全不選',
    splitMode: '分擔方式',
    equalSplit: '平均分擔',
    customSplit: '詳細輸入',
    splitAllocated: (allocated, total) => `已分配 $${allocated} / $${total}`,
    splitShort: (diff) => `仲差 $${diff}`,
    splitOver: (diff) => `多咗 $${diff}`,
    splitBalanced: '✓ 啱數',
    splitFill: (name) => `將差額補落 ${name}`,
    splitOthersExceed: '其他人已經超出總額',
    exchangeRate: '匯率',
    enterCurrencyCode: '輸入幣種代碼',

    // Section Headers
    balances: '結餘狀況',
    settlements: '建議還款方案',
    recordPayment: '記錄還款',
    confirmPayment: '確認已還',
    paymentRecorded: '已記錄還款',
    paymentFailed: '記錄還款失敗',
    paymentRefreshFailed: '已記錄還款，但更新帳目失敗。請重新載入，唔好重複記錄。',
    allSettled: '全部已平數',
    pendingPayments: count => `待過數 ${count} 次`,
    paymentPrompt: (from, amount, to) => `確認 ${from} 已經俾咗 HKD $${amount} 俾 ${to}？記錄會加入帳目，全部人都睇到。`,
    paymentRecord: (from, amount, to) => `${from} 還咗 $${amount} 俾 ${to}`,
    recordList: '記錄列表',

    // Buttons & Actions
    tripNotFound: '找不到旅程',
    refreshPage: '重新整理頁面',
    export: '匯出',
    share: '分享',
    favorite: '收藏',
    newTrip: '新旅程',
    refresh: '刷新',
    addRecord: '新增記錄',
    updateRecord: '更新記錄',
    cancel: '取消',
    delete: '刪除',
    editMode: '編輯模式',

    // Categories
    dining: '餐飲',
    transport: '交通',
    hotel: '住宿',
    shopping: '購物',
    activity: '活動',
    other: '其他',

    // Status & Messages
    noRecords: '暫無記錄',
    noSettlements: '暫無須結算',
    totalPaid: '總墊支',
    totalConsumed: '總消費',
    balance: '淨結餘',
    paid: '代墊金額',
    consumed: '消費金額',
    even: '平手',
    records: '筆記錄',

    // Create Trip
    createTrip: '建立新旅程',
    tripName: '旅程名稱',
    tripNamePlaceholder: '旅程名稱 (如: 東京之旅)',
    member: '成員',
    startTrip: '開始旅程',

    // Error Messages
    incompleteData: '資料不完整',
    pleaseEnterRate: '請先輸入',
    splitAmountMismatch: '分擔金額總和不正確',
    enterAllSplits: '請輸入所有參與者的分擔金額',

    // List Terms
    paidSuffix: '付款',
    origPrefix: '原本',
    recordsCount: '筆記錄',
    recordsSuffix: '筆記錄',

    // Placeholders
    amountPh: '金額',
    notePh: '備註 (選填)',
    dateFmt: 'M月d日',

    // Select
    currencyLabel: '港幣',
    currencySuffix: '港幣',

    // Balances
    totalAdvanced: '總墊支',
    totalSpent: '總消費',

    // Status Badges
    status_get: '收',
    status_pay: '付',

    // Error toasts
    errInvalidAmount: '請輸入有效金額',
    errMissingFields: '資料不完整',
    errSplitNegative: '分擔金額唔可以係負數',
    errSplitMismatch: (diff) => `分擔金額對唔上 (差額: $${diff})`,
    errSplitEmpty: '請輸入每位嘅分擔金額',
    recordedRate: (currency, rate) => `沿用記帳時匯率 1 ${currency} = ${rate} HKD`,
    errEnterRate: (currency) => `請先輸入 ${currency} 嘅匯率`,

    // Empty states
    emptyRecords: '仲未有記錄',
    emptyRecordsHint: '喺上面新增第一筆支出吧！',
    emptySettlements: '大家都打和，唔使結算',
    emptyFiltered: '冇呢個類別嘅記錄',
    emptyFilteredHint: '清除篩選睇返全部',
  },
  en: {
    // UI Labels
    totalExpense: 'Total Expense',
    currency: 'Currency',
    amount: 'Amount',
    date: 'Date',
    note: 'Note',
    whoPaid: 'Who Paid',
    whoSplit: 'Split With',
    selectAll: 'Select All',
    deselectAll: 'Deselect All',
    splitMode: 'Split Mode',
    equalSplit: 'Equal Split',
    customSplit: 'Custom Split',
    splitAllocated: (allocated, total) => `Allocated $${allocated} / $${total}`,
    splitShort: (diff) => `Short by $${diff}`,
    splitOver: (diff) => `Over by $${diff}`,
    splitBalanced: '✓ Balanced',
    splitFill: (name) => `Put the difference on ${name}`,
    splitOthersExceed: 'Others already exceed the total',
    exchangeRate: 'Exchange Rate',
    enterCurrencyCode: 'Enter Currency Code',

    // Section Headers
    balances: 'Balances',
    settlements: 'Suggested Repayments',
    recordPayment: 'Record payment',
    confirmPayment: 'Confirm',
    paymentRecorded: 'Payment recorded',
    paymentFailed: 'Could not record payment',
    paymentRefreshFailed: 'Payment recorded, but refresh failed. Reload before recording another payment.',
    allSettled: 'All settled',
    pendingPayments: count => `${count} payment${count === 1 ? '' : 's'} pending`,
    paymentPrompt: (from, amount, to) => `Confirm ${from} has paid HKD $${amount} to ${to}? This adds a record everyone in the trip can see.`,
    paymentRecord: (from, amount, to) => `${from} paid ${to} $${amount}`,
    recordList: 'Record List',

    // Buttons & Actions
    tripNotFound: 'Trip Not Found',
    refreshPage: 'Refresh Page',
    export: 'Export',
    share: 'Share',
    favorite: 'Favorite',
    newTrip: 'New Trip',
    refresh: 'Refresh',
    addRecord: 'Add Record',
    updateRecord: 'Update Record',
    cancel: 'Cancel',
    delete: 'Delete',
    editMode: 'Edit Mode',

    // Categories
    dining: 'Dining',
    transport: 'Transport',
    hotel: 'Hotel',
    shopping: 'Shopping',
    activity: 'Activity',
    other: 'Other',

    // Status & Messages
    noRecords: 'No Records',
    noSettlements: 'No Settlements',
    totalPaid: 'Total Paid',
    totalConsumed: 'Total Consumed',
    balance: 'Balance',
    paid: 'Paid',
    consumed: 'Share',
    even: 'Even',
    records: 'records',

    // Create Trip
    createTrip: 'Create New Trip',
    tripName: 'Trip Name',
    tripNamePlaceholder: 'Trip Name (e.g., Tokyo Trip)',
    member: 'Member',
    startTrip: 'Start Trip',

    // Error Messages
    incompleteData: 'Incomplete Data',
    pleaseEnterRate: 'Please enter',
    splitAmountMismatch: 'Split amount mismatch',
    enterAllSplits: 'Please enter all split amounts',

    // List Terms
    paidSuffix: 'paid',
    origPrefix: 'orig.',
    recordsCount: 'records',
    recordsSuffix: 'records',

    // Placeholders
    amountPh: 'Amount',
    notePh: 'Note (Optional)',
    dateFmt: 'MMM d',

    // Select
    currencyLabel: 'HKD',
    currencySuffix: 'HKD',

    // Balances
    totalAdvanced: 'Total Advanced',
    totalSpent: 'Total Spent',

    // Status Badges
    status_get: 'Get',
    status_pay: 'Pay',

    // Error toasts
    errInvalidAmount: 'Please enter a valid amount',
    errMissingFields: 'Missing required fields',
    errSplitNegative: 'Split amount cannot be negative',
    errSplitMismatch: (diff) => `Split mismatch (diff: $${diff})`,
    errSplitEmpty: 'Please enter every split amount',
    recordedRate: (currency, rate) => `Using recorded rate 1 ${currency} = ${rate} HKD`,
    errEnterRate: (currency) => `Please enter ${currency} exchange rate first`,

    // Empty states
    emptyRecords: 'No records yet',
    emptyRecordsHint: 'Add your first expense above!',
    emptySettlements: 'All even — no settlements needed',
    emptyFiltered: 'No records in this category',
    emptyFilteredHint: 'Clear filter to see all',
  },
};

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: Translations;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>('zh');

  // Load persisted language on mount (client-only, avoids hydration mismatch)
  // setState in effect is intentional: hydrating preference from external (localStorage)
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (saved === 'zh' || saved === 'en') setLanguageState(saved);
    } catch {
      // ignore (private mode / quota)
    }
  }, []);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // ignore (private mode / quota)
    }
  };

  const t = translations[language];

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useTranslation() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useTranslation must be used within a LanguageProvider');
  }
  return context;
}
