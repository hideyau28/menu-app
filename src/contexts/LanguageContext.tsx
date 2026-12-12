"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

const STORAGE_KEY = 'tripUtility_language';

type Language = 'zh' | 'en';

interface Translations {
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
  joinTrip: string;
  tutorial: string;
  tagline: string;
  appTitle: string;
  balanceNote: string;
  emptyTotal: string;
  perPerson: string;
  firstStep: string;
  thirdStep: string;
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
  splitHeading: string;
  splitEveryone: string;
  splitCount: (count: number) => string;
  today: string;
  adjustSplit: string;
  payer: string;
  participant: string;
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
  quickAdd: string;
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
    joinTrip: '加入旅程',
    tutorial: '三步就開始',
    tagline: '輕鬆分帳，旅途無憂',
    appTitle: '旅程記帳',
    balanceNote: '結餘已計埋還款記錄',
    emptyTotal: '↑ 喺上面記低第一筆使費',
    perPerson: '人均',
    firstStep: '填旅程名同最少兩位同行朋友',
    thirdStep: '分享連結俾大家',
    rateFailed: '暫時攞唔到匯率，可以自己填',
    editCancelled: '已取消編輯',
    cancelEdit: '取消編輯',
    updated: '已更新記錄',
    updating: '更新中…',
    shareWarning: '有連結嘅人都可以睇同改帳目，只好分享俾同行朋友。',
    deletePayment: '刪除還款記錄',
    deleteExpensePrompt: '確定刪除此記錄？',
    deleteConfirm: '確定刪除',
    irreversible: '呢個動作冇得復原',
    recordPaymentLabel: (from, amount, to) => `記錄 ${from} 還 ${amount} 俾 ${to}`,
    deletePaymentPrompt: (payer, participant, amount) => `刪除 ${payer} 還俾 ${participant} 嘅 ${amount}？大家嘅結餘會跟住更新。`,
    splitInput: (name) => `${name} 嘅分帳金額`,
    splitHeading: '輸入各人分帳金額（HKD）',
    splitEveryone: '全員平均分',
    splitCount: (count) => `${count} 人平均分`,
    today: '今日',
    adjustSplit: '調整分帳',
    payer: '付款人',
    participant: '一齊分嘅人',
    rateLabel: (code) => `${code} 兌 HKD 匯率`,
    autoRate: '自動取得匯率',
    rateLoaded: (code) => `已取得 ${code} → HKD 匯率`,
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
    later: '稍後再儲',
    codeHint: '旅程碼之後喺記帳頁頂都搵到',
    friendPlaceholder: (n, example) => `同行朋友 ${n}（例如 ${example}）`,
    friendName: (n) => `同行朋友 ${n} 名稱`,
    removeFriend: (n) => `移除同行朋友 ${n}`,
    tripMinimum: '請輸入旅程名同最少兩位同行朋友',
    allMembers: '全員',
    editRecord: '編輯記錄',
    deleteRecord: '刪除記錄',
    clearFilter: '清除類別篩選',
    onlyCategory: (name) => `只睇「${name}」`,
    quickAdd: '快速記一筆',
    nextStop: 'Quick Add · 下一站',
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
      '已經有同名成員': '已經有同名同行朋友',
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
    totalExpense: '總開支',
    currency: '貨幣',
    amount: '金額',
    date: '日期',
    note: '備註',
    whoPaid: '邊個俾錢？',
    whoSplit: '邊個一齊分？',
    selectAll: '全選',
    deselectAll: '全不選',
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
    balances: '結餘狀況',
    settlements: '邊個要還俾邊個',
    recordPayment: '記錄還款',
    confirmPayment: '確認已還',
    paymentRecorded: '已記錄還款',
    paymentFailed: '記錄還款失敗',
    paymentRefreshFailed: '已記錄還款，但更新帳目失敗。請重新載入，唔好重複記錄。',
    allSettled: '全部已平數',
    pendingPayments: count => `仲有 ${count} 筆未還`,
    paymentPrompt: (from, amount, to) => `確認 ${from} 已經還咗 ${amount} 俾 ${to}？記錄會加入帳目，全部人都睇到。`,
    paymentRecord: (from, amount, to) => `${from} 還咗 ${amount} 俾 ${to}`,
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
    noSettlements: '暫無須還款',
    totalPaid: '已墊支',
    totalConsumed: '自己使咗',
    balance: '淨結餘',
    paid: '代墊金額',
    consumed: '消費金額',
    even: '已平數',
    records: '筆記錄',

    // Create Trip
    createTrip: '建立新旅程',
    tripName: '旅程名稱',
    tripNamePlaceholder: '旅程名稱 (如: 東京之旅)',
    member: '同行朋友',
    startTrip: '開旅程',

    // Error Messages
    incompleteData: '資料不完整',
    pleaseEnterRate: '請先輸入',
    splitAmountMismatch: '分帳金額總和不正確',
    enterAllSplits: '請輸入所有參與者的分帳金額',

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
    totalAdvanced: '已墊支',
    totalSpent: '自己使咗',

    // Status Badges
    status_get: '應收',
    status_pay: '要還',

    // Error toasts
    errInvalidAmount: '請輸入有效金額',
    errMissingFields: '資料不完整',
    errSplitNegative: '分帳金額唔可以係負數',
    errSplitMismatch: (diff) => `分帳金額對唔上 (差額: ${diff})`,
    errSplitEmpty: '請輸入每位嘅分帳金額',
    recordedRate: (currency, rate) => `沿用記帳時匯率 1 ${currency} = ${rate} HKD`,
    errEnterRate: (currency) => `請先輸入 ${currency} 嘅匯率`,

    // Empty states
    emptyRecords: '仲未有記錄',
    emptyRecordsHint: '喺上面新增第一筆支出吧！',
    emptySettlements: '大家都打和，唔使還款',
    emptyFiltered: '冇呢個類別嘅記錄',
    emptyFilteredHint: '清除篩選睇返全部',
  },
  en: {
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
    joinTrip: 'Join a trip',
    tutorial: 'Get started in three steps',
    tagline: 'Split expenses as you travel',
    appTitle: 'Trip ledger',
    balanceNote: 'Balances include recorded repayments.',
    emptyTotal: '↑ Add your first expense above',
    perPerson: 'Per person',
    firstStep: 'Enter a trip name and add at least two travelers',
    thirdStep: 'Share the link with everyone',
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
    splitHeading: 'Enter each person’s share (HKD)',
    splitEveryone: 'Split equally among everyone',
    splitCount: (count) => `Split equally · ${count} ${count === 1 ? "person" : "people"}`,
    today: 'Today',
    adjustSplit: 'Split options',
    payer: 'Payer',
    participant: 'Participants',
    rateLabel: (code) => `${code} to HKD rate`,
    autoRate: 'Get exchange rate',
    rateLoaded: (code) => `Got the ${code} to HKD rate`,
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
    codeHint: 'You can also find the code at the top of the ledger.',
    friendPlaceholder: (n, example) => `Traveler ${n} (e.g. ${example})`,
    friendName: (n) => `Traveler ${n} name`,
    removeFriend: (n) => `Remove traveler ${n}`,
    tripMinimum: 'Enter a trip name and at least two travelers.',
    allMembers: 'Everyone',
    editRecord: 'Edit record',
    deleteRecord: 'Delete record',
    clearFilter: 'Clear category filter',
    onlyCategory: (name) => `Showing only ${name}`,
    quickAdd: 'Quick add',
    nextStop: 'Next stop',
    missingFields: 'Still needed',
    adding: 'Adding…',
    logExpense: 'Add expense',
    repayment: 'Repayments',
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
    totalExpense: 'Total Expense',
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
    paymentRefreshFailed: 'Payment recorded, but refresh failed. Reload before recording another payment.',
    allSettled: 'All settled',
    pendingPayments: count => `${count} payment${count === 1 ? '' : 's'} pending`,
    paymentPrompt: (from, amount, to) => `Confirm ${from} has paid ${amount} to ${to}? This adds a record everyone in the trip can see.`,
    paymentRecord: (from, amount, to) => `${from} paid ${to} ${amount}`,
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
    even: 'Settled',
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
    totalAdvanced: 'Paid',
    totalSpent: 'Share',

    // Status Badges
    status_get: 'To receive',
    status_pay: 'Owes',

    // Error toasts
    errInvalidAmount: 'Please enter a valid amount',
    errMissingFields: 'Missing required fields',
    errSplitNegative: 'Split amount cannot be negative',
    errSplitMismatch: (diff) => `Split mismatch (diff: ${diff})`,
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
