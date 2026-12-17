"use client";

import { MAX_AMOUNT } from "@/lib/amountInput";
import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

const amountLimit = MAX_AMOUNT.toLocaleString("en-US");
const STORAGE_KEY = 'tripUtility_language';

type Language = 'zh' | 'en';

interface Translations {
  offline: string;
  retry: string;
  retryFailed: string;
  missingTrip: string;
  anotherCode: string;
  offlineAdd: string;
  offlineChange: string;
  slow: string;
  timeout: string;
  reload: string;
  loading: string;
  shareNew: string;
  more: string;
  otherCurrency: string;
  route: string;
  nightRoute: string;
  renameTrip: string;
  renamed: string;
  renameFailed: string;
  languageName: string;
  switchLanguage: string;
  switchToLight: string;
  switchToDark: string;
  haveCode: string;
  duplicate: string;
  madeBy: string;
  homeTitle: string;
  tapShare: string;
  choose: string;
  homeAction: string;
  androidMenu: string;
  installApp: string;
  or: string;
  understood: string;
  noExport: string;
  exported: string;
  exportFailed: string;
  category: string;
  original: string;
  converted: string;
  person: string;
  balanceLabel: string;
  recipient: string;
  suggestions: string;
  shareText: (trip: string) => string;
  deleteNamed: (category: string, amount: string, payer: string) => string;
  singleRecord: string;
  shareAccess: string;
  shareTrip: string;
  updateFailed: string;
  deleteFailed: string;
  deleted: string;
  addFailed: string;
  added: string;
  tripLong: string;
  removeRecent: (name: string) => string;
  openRecent: (name: string) => string;
  afterCreate: string;
  creating: string;
  orCreate: string;
  remove: string;
  recent: string;
  join: string;
  enterCode: string;
  joinHint: string;
  tagline: string;
  appTitle: string;
  balanceNote: string;
  emptyTotal: string;
  perPerson: string;
  firstStep: string;
  rateFailed: string;
  editCancelled: string;
  cancelEdit: string;
  updated: string;
  updating: string;
  shareWarning: string;
  deletePayment: string;
  deleteExpensePrompt: string;
  deleteConfirm: string;
  irreversible: string;
  recordPaymentLabel: (from: string, amount: string, to: string) => string;
  deletePaymentPrompt: (payer: string, participant: string, amount: string) => string;
  splitInput: (name: string) => string;
  splitHeading: (currency: string) => string;
  tripRate: (date: string) => string;
  amountPrecision: string;
  splitPrecision: string;
  amountMax: string;
  foreignSplitError: string;
  storedSplitHint: string;
  repaymentAmount: string;
  repaymentHint: string;
  repaymentInvalid: string;
  repaymentOver: (max: string) => string;
  splitEveryone: string;
  splitCount: (count: number) => string;
  today: string;
  adjustSplit: string;
  payer: string;
  participant: string;
  whoAmI: string;
  chooseLater: string;
  identity: (name?: string) => string;
  youSuffix: string;
  iOwe: (amount: string, name: string) => string;
  rateUnit: string;
  ratePrefix: (code: string) => string;
  iOweMany: (count: number, amount: string) => string;
  owedToMeMany: (count: number, amount: string) => string;
  owedToMe: (name: string, amount: string) => string;
  joinedSplit: (name: string) => string;
  splitUnfilled: (count: number) => string;
  rateUpdated: (date: Date) => string;
  rateLabel: (code: string) => string;
  autoRate: string;
  rateLoaded: (code: string) => string;
  currencyExample: string;
  shared: string;
  linkCopied: string;
  linkFailed: string;
  codeCopied: string;
  codeFailed: string;
  tripCreated: string;
  tripCode: string;
  travelers: (count: number) => string;
  codeWarning: string;
  shareGroup: string;
  copyCode: string;
  startLogging: string;
  later: string;
  codeHint: string;
  friendPlaceholder: (n: number, example: string) => string;
  friendName: (n: number) => string;
  removeFriend: (n: number) => string;
  tripMinimum: string;
  allMembers: string;
  editRecord: string;
  deleteRecord: string;
  clearFilter: string;
  onlyCategory: (name: string) => string;
  nextStop: string;
  missingFields: string;
  adding: string;
  logExpense: string;
  repayment: string;
  tripSettings: string;
  membersTitle: string;
  memberName: string;
  renameMember: string;
  addMember: string;
  saveName: string;
  closeSettings: string;
  deleteMember: string;
  changeCode: string;
  changeCodeBody: string;
  confirmCode: string;
  codeChanged: string;
  deleteTrip: string;
  deleteTripBody: string;
  tripDeleted: string;
  membersUpdated: string;
  membersRefreshFailed: string;
  settingsFailed: string;
  deleteMemberPrompt: (name: string) => string;
  settingsErrors: Record<string, string>;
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
  recordList: string;

  // Buttons & Actions
  export: string;
  favorite: string;
  newTrip: string;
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
  even: string;

  // Create Trip
  createTrip: string;
  tripName: string;
  tripNamePlaceholder: string;
  member: string;
  startTrip: string;

  // Error Messages

  // List Terms (Task 2)
  paidSuffix: string;
  origPrefix: string;
  recordsSuffix: string;

  // Placeholders (Task 2)
  amountPh: string;
  notePh: string;
  expenseName: string;
  expenseNamePh: string;
  nameSheetTitle: string;
  skip: string;
  confirm: string;
  clearName: string;

  // Select (Task 2)
  currencyLabel: string;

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

export const translations: Record<Language, Translations> = {
  zh: {
    offline: "連唔到網絡。",
    retry: "再試一次",
    retryFailed: "仲未連到，睇吓網絡再試。",
    missingTrip: "搵唔到呢個旅程。個碼可能打錯，或者已經換咗新碼，問返同行朋友攞新連結。",
    anotherCode: "輸入另一個旅程碼",
    offlineAdd: "網絡唔穩，呢筆未記低。金額仲喺度，再撳一次就得。",
    offlineChange: "網絡唔穩，未改到。再試一次。",
    slow: "網絡好慢，等緊回覆，唔好重複撳。",
    timeout: "等咗好耐都未得，睇吓網絡再試",
    reload: "重新載入",
    loading: "載入緊…",
    shareNew: "分享新連結",
    more: "更多",
    otherCurrency: "其他幣種",
    route: "同行路線",
    nightRoute: "旅程記帳 · 夜行航線",
    renameTrip: "改旅程名稱",
    renamed: "已改旅程名",
    renameFailed: "改名失敗",
    languageName: "EN",
    switchLanguage: "切換到英文",
    switchToLight: "轉淺色",
    switchToDark: "轉深色",
    haveCode: "收到旅程碼？",
    duplicate: "已經有人用咗呢個名",
    madeBy: "製作",
    homeTitle: "點樣將 App 放上主畫面？",
    tapShare: "撳下面嘅分享掣",
    choose: "揀",
    homeAction: "加至主畫面",
    androidMenu: "撳瀏覽器選單",
    installApp: "安裝應用程式",
    or: "或者",
    understood: "明白",
    noExport: "未有記錄可以匯出",
    exported: "已匯出 Excel，去下載資料夾睇吓",
    exportFailed: "匯出失敗",
    category: "種類",
    original: "原幣金額",
    converted: "折算港幣 (HKD)",
    person: "姓名",
    balanceLabel: "淨結餘",
    recipient: "收款人",
    suggestions: "建議還款",
    shareText: trip => `${trip}嘅數喺度，撳入去就記得，唔使登記`,
    deleteNamed: (category, amount, payer) => `刪除「${category} ${amount}（${payer}俾）」？`,
    singleRecord: '筆記錄',
    shareAccess: '有呢個連結嘅人，都可以睇同編輯呢個旅程',
    shareTrip: '分享旅程',
    updateFailed: '更新失敗',
    deleteFailed: '刪除失敗',
    deleted: '已刪除',
    addFailed: '新增失敗',
    added: '已新增',
    tripLong: '旅程名稱最多 50 字',
    removeRecent: (name) => `移除 ${name} 出最近旅程`,
    openRecent: (name) => `開啟旅程 ${name}`,
    afterCreate: '開完會有個 8 位旅程碼，記得分享落群組留底',
    creating: '建立中…',
    orCreate: '或者建立新旅程',
    remove: '移除',
    recent: '最近旅程',
    join: '加入',
    enterCode: '輸入旅程碼',
    joinHint: '輸入朋友俾你嘅 8 位旅程碼就入到去',
    tagline: '去旅行夾錢，條數一撳計掂',
    appTitle: '旅程記帳',
    balanceNote: '結餘已計埋還款記錄',
    emptyTotal: '↑ 喺上面記低第一筆使費',
    perPerson: '每人平均',
    firstStep: '填旅程名同最少兩位同行朋友',
    rateFailed: '暫時攞唔到匯率，可以自己填',
    editCancelled: '已取消編輯',
    cancelEdit: '取消編輯',
    updated: '已更新記錄',
    updating: '更新中…',
    shareWarning: '有條連結就睇到、改到盤數，淨係分享俾同行朋友就好。',
    deletePayment: '刪除還款記錄',
    deleteExpensePrompt: '刪除呢筆記錄？',
    deleteConfirm: '確定刪除',
    irreversible: '呢個動作冇得復原。',
    recordPaymentLabel: (from, amount, to) => `記錄 ${from} 還 ${amount} 俾 ${to}`,
    deletePaymentPrompt: (payer, participant, amount) => `刪除 ${payer} 還俾 ${participant} 嘅 ${amount}？大家嘅結餘會跟住更新。`,
    splitInput: (name) => `${name} 嘅分帳金額`,
    splitHeading: currency => `輸入各人分帳金額（${currency}）`,
    tripRate: date => `跟返團友上一筆（${date}）`,
    amountPrecision: '金額最多兩個小數位',
    splitPrecision: '每位最多兩個小數位',
    amountMax: `金額唔可以超過 ${amountLimit}`,
    foreignSplitError: `每份換算後要介乎 HK$0.01 同 HK$${amountLimit} 之間。`,
    storedSplitHint: '外幣顯示有四捨五入，唔改分帳就會保留原本嘅港幣金額。',
    repaymentAmount: '今次還幾多？',
    repaymentHint: '可以先還一部分',
    repaymentInvalid: '請輸入大過 0 嘅金額，最多兩位小數',
    repaymentOver: max => `今次最多可以還 ${max}`,
    splitEveryone: '全部人平均分',
    splitCount: (count) => `${count} 人平均分`,
    today: '今日',
    adjustSplit: '調整分帳',
    payer: '付款人',
    participant: '一齊分嘅人',
    whoAmI: '你係邊位？',
    chooseLater: '遲啲先揀',
    identity: name => name ? `我係：${name} · 轉` : '我係邊個 · 揀',
    youSuffix: '（你）',
    rateUnit: "HKD",
    ratePrefix: code => `1 ${code} =`,
    iOweMany: (count, amount) => `你要還錢俾 ${count} 位，合共 ${amount}`,
    owedToMeMany: (count, amount) => `${count} 位要還錢俾你，合共 ${amount}`,
    iOwe: (amount, name) => `你要還 ${amount} 俾${name}`,
    owedToMe: (name, amount) => `${name}要還 ${amount} 俾你`,
    joinedSplit: name => `${name} 已加入，今筆要計埋佢就喺「調整分帳」揀。`,
    splitUnfilled: count => `仲有 ${count} 位未填`,
    rateUpdated: date => `匯率更新於 ${date.getMonth() + 1}月${date.getDate()}日`,
    rateLabel: code => `1 ${code} = ? HKD`,
    autoRate: '攞最新匯率',
    rateLoaded: (code) => `已更新 ${code} → HKD 匯率`,
    currencyExample: '輸入貨幣代碼（例如 SGD、MYR）',
    shared: '已分享',
    linkCopied: '連結已複製，貼俾同行朋友啦',
    linkFailed: '複製失敗，請手動複製網址',
    codeCopied: '旅程碼已複製',
    codeFailed: '複製失敗，請手動抄低',
    tripCreated: '旅程已建立',
    tripCode: '旅程碼',
    travelers: (count) => `${count} 位同行朋友`,
    codeWarning: '呢個碼係入返旅程嘅唯一鎖匙。換機、清 cache 或者唔見咗部機，冇呢個碼就搵唔返盤數。',
    shareGroup: '分享去群組',
    copyCode: '複製旅程碼',
    startLogging: '搞掂，開始記帳',
    later: '遲啲先儲',
    codeHint: '之後喺旅程設定都搵到個碼',
    friendPlaceholder: (n, example) => `同行朋友 ${n}（例如 ${example}）`,
    friendName: (n) => `同行朋友 ${n} 名稱`,
    removeFriend: (n) => `移除同行朋友 ${n}`,
    tripMinimum: '請輸入旅程名同最少兩位同行朋友',
    allMembers: '全部人',
    editRecord: '編輯記錄',
    deleteRecord: '刪除記錄',
    clearFilter: '清除類別篩選',
    onlyCategory: (name) => `只睇「${name}」`,
    nextStop: '記一筆',
    missingFields: '仲未填',
    adding: '新增中…',
    logExpense: '記低呢筆',
    repayment: '還款',
    tripSettings: '旅程設定',
    membersTitle: '同行朋友',
    memberName: '同行朋友名稱',
    renameMember: '改名',
    addMember: '加同行朋友',
    saveName: '儲存',
    closeSettings: '關閉',
    deleteMember: '刪除同行朋友',
    changeCode: '換旅程碼',
    changeCodeBody: '換咗之後，舊連結同舊旅程碼即刻失效，要將新連結再分享俾同行朋友。',
    confirmCode: '確定換碼',
    codeChanged: '已換新旅程碼',
    deleteTrip: '刪除旅程',
    deleteTripBody: '所有同行朋友同記錄會永久刪除，冇得還原。請輸入旅程名稱確認：',
    tripDeleted: '旅程已刪除',
    membersUpdated: '同行朋友已更新',
    membersRefreshFailed: '同行朋友已更新，但未能重新載入，請重新整理頁面。',
    settingsFailed: '出咗啲問題，請再試一次',
    deleteMemberPrompt: (name) => `確定刪除 ${name}？`,
    settingsErrors: {
      '成員數目已經到上限': '同行朋友數目已經到上限',
      '已經有同名成員': '已經有人用咗呢個名',
      '呢位成員有記錄，唔可以刪除': '呢位同行朋友有記錄，唔可以刪除',
      '旅程最少要有一位成員': '旅程最少要有一位同行朋友',
      '旅程名稱唔啱，冇刪除': '旅程名稱唔啱，冇刪除',
      '搵唔到呢位成員': '搵唔到呢位同行朋友',
      '搵唔到呢個旅程': '搵唔到呢個旅程',
      '請輸入成員名稱': '請輸入同行朋友名稱',
      '成員名稱最多 20 字': '同行朋友名稱最多 20 字',
      '操作太頻繁，請稍後再試': '操作太頻繁，請稍後再試',
    },
    // UI Labels
    totalExpense: '總使費',
    currency: '貨幣',
    amount: '金額',
    date: '日期',
    note: '備註',
    whoPaid: '邊個俾錢？',
    whoSplit: '邊個一齊分？',
    selectAll: '全選',
    deselectAll: '全部唔選',
    splitMode: '分帳方式',
    equalSplit: '平均分',
    customSplit: '自訂分帳',
    splitAllocated: (allocated, total) => `已分配 ${allocated} / ${total}`,
    splitShort: (diff) => `仲差 ${diff}`,
    splitOver: (diff) => `多咗 ${diff}`,
    splitBalanced: '✓ 啱數',
    splitFill: (name) => `將差額補落 ${name}`,
    splitOthersExceed: '其他人已經超出總額',
    exchangeRate: '匯率',
    enterCurrencyCode: '輸入貨幣代碼',

    // Section Headers
    balances: '每人結餘',
    settlements: '邊個要還俾邊個',
    recordPayment: '記錄還款',
    confirmPayment: '確認已還',
    paymentRecorded: '已記錄還款',
    paymentFailed: '記錄還款失敗',
    paymentRefreshFailed: '已記低還款，但畫面未更新。',
    allSettled: '全部找清晒',
    pendingPayments: count => `仲有 ${count} 筆未還`,
    paymentPrompt: (from, amount, to) => `${from} 還咗 ${amount} 俾 ${to}？`,
    recordList: '使費記錄',

    // Buttons & Actions
    export: '匯出 Excel',
    favorite: '收藏 App',
    newTrip: '新旅程',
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
    even: '已找清',

    // Create Trip
    createTrip: '建立新旅程',
    tripName: '旅程名稱',
    tripNamePlaceholder: '旅程名（例如：東京之旅）',
    member: '同行朋友',
    startTrip: '開旅程',

    // Error Messages

    // List Terms
    paidSuffix: '俾',
    origPrefix: '原本',
    recordsSuffix: '筆記錄',

    // Placeholders
    amountPh: '金額',
    notePh: '備註（可以唔填）',
    expenseName: '名',
    expenseNamePh: '例如：一蘭拉麵（可以唔填）',
    nameSheetTitle: '叫咩名？',
    skip: '跳過',
    confirm: '確定',
    clearName: '清走個名',

    // Select
    currencyLabel: '港幣',

    // Balances
    totalAdvanced: '已墊支',
    totalSpent: '自己使咗',

    // Status Badges
    status_get: '收返',
    status_pay: '要還',

    // Error toasts
    errInvalidAmount: '金額要大過 0',
    errMissingFields: '仲有嘢未填',
    errSplitNegative: '分帳金額唔可以係負數',
    errSplitMismatch: (diff) => `分帳金額對唔上 (差額: ${diff})`,
    errSplitEmpty: '請輸入每位嘅分帳金額',
    recordedRate: (currency, rate) => `沿用記帳時匯率 1 ${currency} = ${rate} HKD`,
    errEnterRate: (currency) => `請先輸入 ${currency} 嘅匯率`,

    // Empty states
    emptyRecords: '仲未有記錄',
    emptyRecordsHint: '喺上面記低第一筆使費啦',
    emptySettlements: '大家找清晒，唔使再還',
    emptyFiltered: '冇呢個類別嘅記錄',
    emptyFilteredHint: '清除篩選睇返全部',
  },
  en: {
    offline: "You’re offline.",
    retry: "Try again",
    retryFailed: "Still offline. Check your connection and try again.",
    missingTrip: "Trip not found. The code may be incorrect or out of date. Ask someone on the trip for a new link.",
    anotherCode: "Enter another trip code",
    offlineAdd: "Connection lost. This entry wasn’t saved. Your amount is still here. Tap again to retry.",
    offlineChange: "Connection lost. Changes weren’t saved. Try again.",
    slow: "Still waiting for a response. Please don’t tap again.",
    timeout: "The request timed out. Check your connection and try again.",
    reload: "Reload",
    loading: "Loading…",
    shareNew: "Share new link",
    more: "More",
    otherCurrency: "Other currency",
    route: "Live route",
    nightRoute: "Trip ledger · Night route",
    renameTrip: "Rename trip",
    renamed: "Trip renamed",
    renameFailed: "Couldn’t rename the trip",
    languageName: "中",
    switchLanguage: "Switch to Chinese",
    switchToLight: "Switch to light mode",
    switchToDark: "Switch to dark mode",
    haveCode: "Got a trip code?",
    duplicate: "Someone already has that name",
    madeBy: "Made by",
    homeTitle: "How do I add this app to my Home Screen?",
    tapShare: "Tap the Share button at the bottom",
    choose: "Select",
    homeAction: "Add to Home Screen",
    androidMenu: "Open the browser menu",
    installApp: "Install app",
    or: "or",
    understood: "Got it",
    noExport: "There are no records to export yet.",
    exported: "Excel file saved to Downloads.",
    exportFailed: "Export failed",
    category: "Category",
    original: "Original amount",
    converted: "Amount in HKD",
    person: "Name",
    balanceLabel: "Balance",
    recipient: "Recipient",
    suggestions: "Suggested repayments",
    shareText: trip => `Here’s the ledger for ${trip}. Tap to add an expense. No sign-up needed.`,
    deleteNamed: (category, amount, payer) => `Delete ${category} ${amount} paid by ${payer}?`,
    singleRecord: 'record',
    shareAccess: 'Anyone with the link can view and edit this trip.',
    shareTrip: 'Share trip',
    updateFailed: 'Couldn’t update the record',
    deleteFailed: 'Couldn’t delete the record',
    deleted: 'Record deleted',
    addFailed: 'Couldn’t add the record',
    added: 'Record added',
    tripLong: 'Trip names can be up to 50 characters.',
    removeRecent: (name) => `Remove ${name} from recent trips`,
    openRecent: (name) => `Open ${name}`,
    afterCreate: 'You’ll get an 8-character code. Share it in your group chat so you can find it later.',
    creating: 'Creating…',
    orCreate: 'Or create a new trip',
    remove: 'Remove',
    recent: 'Recent trips',
    join: 'Join',
    enterCode: 'Enter trip code',
    joinHint: 'Enter the 8-character code your friend sent you',
    tagline: 'Split trip expenses in a tap',
    appTitle: 'Trip ledger',
    balanceNote: 'Balances include recorded repayments.',
    emptyTotal: '↑ Add your first expense above',
    perPerson: 'Per person',
    firstStep: 'Enter a trip name and add at least two travelers',
    rateFailed: 'Can’t get the rate right now. Enter it manually.',
    editCancelled: 'Edit canceled',
    cancelEdit: 'Cancel edit',
    updated: 'Record updated',
    updating: 'Updating…',
    shareWarning: 'Anyone with the link can view and edit the ledger. Only share it with your travel group.',
    deletePayment: 'Delete repayment',
    deleteExpensePrompt: 'Delete this record?',
    deleteConfirm: 'Confirm deletion',
    irreversible: 'This can’t be undone.',
    recordPaymentLabel: (from, amount, to) => `Record ${from} repaying ${amount} to ${to}`,
    deletePaymentPrompt: (payer, participant, amount) => `Delete ${payer}’s repayment of ${amount} to ${participant}? Everyone’s balance will be updated.`,
    splitInput: (name) => `Share for ${name}`,
    splitHeading: currency => `Enter each person’s share (${currency})`,
    tripRate: date => `Last trip rate (${date})`,
    amountPrecision: 'Use at most two decimal places for the amount.',
    splitPrecision: 'Use at most two decimal places per person.',
    amountMax: `The amount cannot exceed ${amountLimit}.`,
    foreignSplitError: `Each converted share must be between HK$0.01 and HK$${amountLimit}.`,
    storedSplitHint: 'Displayed shares are rounded. Leave them unchanged to keep the original HKD amounts.',
    repaymentAmount: 'How much was repaid?',
    repaymentHint: 'You can record a partial repayment.',
    repaymentInvalid: 'Enter a positive amount with up to two decimal places.',
    repaymentOver: max => `You can’t repay more than ${max}.`,
    splitEveryone: 'Split equally among everyone',
    splitCount: (count) => `Split equally · ${count} ${count === 1 ? "person" : "people"}`,
    today: 'Today',
    adjustSplit: 'Split options',
    payer: 'Payer',
    participant: 'Participants',
    whoAmI: 'Who are you?',
    chooseLater: 'Choose later',
    identity: name => name ? `I’m ${name} · Change` : 'Choose who I am',
    youSuffix: ' (you)',
    rateUnit: "HKD",
    ratePrefix: code => `1 ${code} =`,
    iOweMany: (count, amount) => `You owe ${count} people ${amount} in total`,
    owedToMeMany: (count, amount) => `${count} people owe you ${amount} in total`,
    iOwe: (amount, name) => `You owe ${name} ${amount}`,
    owedToMe: (name, amount) => `${name} owes you ${amount}`,
    joinedSplit: name => `${name} joined. Select them in “Split options” to include them in this expense.`,
    splitUnfilled: count => `${count} ${count === 1 ? 'amount' : 'amounts'} missing`,
    rateUpdated: date => `Rate updated ${date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}`,
    rateLabel: code => `1 ${code} = ? HKD`,
    autoRate: 'Get latest rate',
    rateLoaded: (code) => `Updated the ${code} to HKD rate`,
    currencyExample: 'Currency code (e.g. SGD, MYR)',
    shared: 'Shared',
    linkCopied: 'Link copied. Send it to your group.',
    linkFailed: 'Couldn’t copy the link. Copy the URL manually.',
    codeCopied: 'Trip code copied',
    codeFailed: 'Couldn’t copy the code. Write it down instead.',
    tripCreated: 'Trip created',
    tripCode: 'Trip code',
    travelers: (count) => `${count} travelers`,
    codeWarning: 'Keep this code. You’ll need it to get back in if you clear your cache, switch phones or lose your device.',
    shareGroup: 'Share with group',
    copyCode: 'Copy trip code',
    startLogging: 'Done, start logging',
    later: 'Save later',
    codeHint: 'You can also find the code in trip settings.',
    friendPlaceholder: (n, example) => `Traveler ${n} (e.g. ${example})`,
    friendName: (n) => `Traveler ${n} name`,
    removeFriend: (n) => `Remove traveler ${n}`,
    tripMinimum: 'Enter a trip name and at least two travelers.',
    allMembers: 'Everyone',
    editRecord: 'Edit record',
    deleteRecord: 'Delete record',
    clearFilter: 'Clear category filter',
    onlyCategory: (name) => `Showing only ${name}`,
    nextStop: 'Quick add',
    missingFields: 'Still needed',
    adding: 'Adding…',
    logExpense: 'Add expense',
    repayment: 'Repayment',
    tripSettings: 'Trip settings',
    membersTitle: 'Members',
    memberName: 'Member name',
    renameMember: 'Rename',
    addMember: 'Add member',
    saveName: 'Save',
    closeSettings: 'Close',
    deleteMember: 'Delete member',
    changeCode: 'Change trip code',
    changeCodeBody: 'The old link and code will stop working immediately. Share the new link with everyone on the trip.',
    confirmCode: 'Change code',
    codeChanged: 'Trip code changed',
    deleteTrip: 'Delete trip',
    deleteTripBody: 'All members and records will be permanently deleted. This cannot be undone. Type the trip name to confirm.',
    tripDeleted: 'Trip deleted',
    membersUpdated: 'Members updated',
    membersRefreshFailed: 'Members updated. Reload the page to see the changes.',
    settingsFailed: 'Something went wrong. Please try again.',
    deleteMemberPrompt: (name) => `Delete ${name}?`,
    settingsErrors: {
      '成員數目已經到上限': 'This trip already has 50 members.',
      '已經有同名成員': 'Another member already has that name.',
      '呢位成員有記錄，唔可以刪除': 'This member has records and cannot be deleted.',
      '旅程最少要有一位成員': 'A trip needs at least one member.',
      '旅程名稱唔啱，冇刪除': 'The trip name did not match. Nothing was deleted.',
      '搵唔到呢位成員': 'Member not found.',
      '搵唔到呢個旅程': 'Trip not found.',
      '請輸入成員名稱': 'Enter a member name.',
      '成員名稱最多 20 字': 'Member names can be up to 20 characters.',
      '操作太頻繁，請稍後再試': 'Too many requests. Try again later.',
    },
    // UI Labels
    totalExpense: 'Total spending',
    currency: 'Currency',
    amount: 'Amount',
    date: 'Date',
    note: 'Note',
    whoPaid: 'Who paid?',
    whoSplit: 'Who’s splitting?',
    selectAll: 'Select All',
    deselectAll: 'Deselect All',
    splitMode: 'Split Mode',
    equalSplit: 'Equal',
    customSplit: 'Custom',
    splitAllocated: (allocated, total) => `Allocated ${allocated} / ${total}`,
    splitShort: (diff) => `Short by ${diff}`,
    splitOver: (diff) => `Over by ${diff}`,
    splitBalanced: '✓ Balanced',
    splitFill: (name) => `Put the difference on ${name}`,
    splitOthersExceed: 'Others already exceed the total',
    exchangeRate: 'Exchange Rate',
    enterCurrencyCode: 'Enter Currency Code',

    // Section Headers
    balances: 'Balances',
    settlements: 'Who owes whom',
    recordPayment: 'Record payment',
    confirmPayment: 'Confirm',
    paymentRecorded: 'Payment recorded',
    paymentFailed: 'Could not record payment',
    paymentRefreshFailed: 'Repayment saved, but the ledger hasn’t refreshed.',
    allSettled: 'All settled',
    pendingPayments: count => `${count} payment${count === 1 ? '' : 's'} pending`,
    paymentPrompt: (from, amount, to) => `Did ${from} repay ${amount} to ${to}?`,
    recordList: 'Expense history',

    // Buttons & Actions
    export: 'Export to Excel',
    favorite: 'Save app',
    newTrip: 'New Trip',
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
    even: 'Settled',

    // Create Trip
    createTrip: 'Create New Trip',
    tripName: 'Trip Name',
    tripNamePlaceholder: 'Trip Name (e.g., Tokyo Trip)',
    member: 'Member',
    startTrip: 'Start Trip',

    // Error Messages

    // List Terms
    paidSuffix: 'paid',
    origPrefix: 'orig.',
    recordsSuffix: 'records',

    // Placeholders
    amountPh: 'Amount',
    notePh: 'Note (Optional)',
    expenseName: 'Name',
    expenseNamePh: 'e.g. Ichiran Ramen (optional)',
    nameSheetTitle: 'Name it?',
    skip: 'Skip',
    confirm: 'OK',
    clearName: 'Clear name',

    // Select
    currencyLabel: 'HKD',

    // Balances
    totalAdvanced: 'Paid',
    totalSpent: 'Share',

    // Status Badges
    status_get: 'To receive',
    status_pay: 'Owes',

    // Error toasts
    errInvalidAmount: 'Enter an amount greater than 0',
    errMissingFields: 'Missing required fields',
    errSplitNegative: 'Split amount cannot be negative',
    errSplitMismatch: (diff) => `Split mismatch (diff: ${diff})`,
    errSplitEmpty: 'Please enter every split amount',
    recordedRate: (currency, rate) => `Using recorded rate 1 ${currency} = ${rate} HKD`,
    errEnterRate: (currency) => `Please enter ${currency} exchange rate first`,

    // Empty states
    emptyRecords: 'No records yet',
    emptyRecordsHint: 'Add your first expense above!',
    emptySettlements: 'Everyone’s settled up. No repayments needed.',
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

  useEffect(() => {
    document.documentElement.lang = language === 'zh' ? 'zh-HK' : 'en';
  }, [language]);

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
