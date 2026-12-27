/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Product {
  id: string;
  name: string;
  price: number;
}

export interface SpendingLogItem {
  id: string;
  name: string;
  price: number;
  count: number;
}

export interface SpendingLogDay {
  items: SpendingLogItem[];
  total: number;
}

export interface Category {
  id: string;
  name: string;
  cap?: number; // Monthly limit
}

export interface CategorySpend {
  id: string;
  catId: string;
  amount: number;
  note?: string;
  date: string;
}

export interface CashSpendDay {
  denoms: Record<number, number>;
  total: number;
}

export interface Loan {
  creditor: string;
  amount: number;
  date: string;
  due?: string;
  status: 'pending' | 'paid';
  paidAmount?: number; // ما سُدّد فعلاً (تسديد جزئي)
  note?: string;
  src: 'income' | 'vault' | 'bank' | 'other';
  paidFrom?: 'income' | 'vault' | 'bank' | 'other';
}

export interface VaultTransaction {
  id: string;
  type: 'deposit' | 'to_income' | 'to_loan' | 'loan_returned' | 'to_bank' | 'to_vault' | 'to_other' | 'auto_income';
  amount: number;
  note?: string;
  date: string;
}

export interface VaultLoan {
  id: string;
  name: string;
  amount: number;
  date: string;
  status: 'pending' | 'returned';
  returnedAmount?: number; // ما استُرجع فعلاً (استرجاع جزئي)
  note?: string;
  source: 'income' | 'vault' | 'bank' | 'other';
  returnedTo?: 'income' | 'vault' | 'bank' | 'other';
}

export interface BankAutoRule {
  id: string;
  name: string;
  amount: number;
  day: number;
  freq: 'monthly' | 'quarterly';
  lastRun?: string; // YYYY-MM
}

export interface BankTransaction {
  id: string;
  type: 'deposit' | 'to_income' | 'to_loan' | 'loan_returned' | 'to_vault' | 'to_bank' | 'to_other' | 'auto_income';
  amount: number;
  note?: string;
  date: string;
}

// Tafawwuq (Tutoring) State Types
export interface Section {
  id: string;
  stage: string; // ابتدائية, متوسطة, ثانوية
  year: number; // 1, 2, 3, 4, 5
  name: string; // e.g. فوج أ
  subjects: string[]; // e.g. رياضيات
  price?: number; // Custom price for 4 sessions
}

export interface Student {
  id: string;
  name: string;
  phone?: string;
  sectionIds: string[];
  customPrice?: number;
  archived: boolean;
}

export interface TutoringSession {
  id: string;
  studentId: string;
  sectionId: string | null;
  date: string;
  subject: string;
  free?: boolean;
}

export interface Payment {
  id: string;
  studentId: string;
  sectionId: string | null;
  date: string;
  amount: number;
  sessions: number;
  note?: string;
}

export interface ScheduleSlot {
  id: string;
  groupId: string; // Section ID
  day: number; // 0 (Sunday) to 6 (Saturday)
  time: string; // e.g. "14:30"
  duration: number; // minutes
}

export interface ScheduleException {
  id: string;
  slotId: string;
  originalDate: string;
  type: 'cancelled' | 'postponed';
  newDate?: string;
  newTime?: string;
}

export interface SpecialSession {
  id: string;
  studentId: string;
  date: string;
  time?: string;
  price: number;
  note?: string;
  done: boolean;
}

export interface TafawwuqSettings {
  defaultPrice: number;
  sessionsPerPackage: number;
  monthlyGoal?: number; // هدف عدد الحصص الشهري
  sentToHisab?: Record<string, number>; // Month YYYY-MM -> amount sent
  logUI?: {
    sessOpen: boolean;
    sessMonth: string;
    payOpen: boolean;
    payMonth: string;
  };
}

// Personal Space State Types
export interface PasswordAccount {
  id: string;
  name: string;
  email?: string;
  password?: string;
}

export interface Task {
  id: string;
  title: string;
  due?: string;
  priority: 'high' | 'medium' | 'low';
  reminderAt?: string;
  done: boolean;
  reminderFired?: boolean;
  repeat?: 'none' | 'daily' | 'weekly';
  createdAt: string;
}

export interface PersonalNote {
  id: string;
  title: string;
  body: string;
  pinned: boolean;
  archived: boolean;
  updatedAt: string;
}

export interface PersonalSettings {
  homeShowPriority: 'high' | 'high_medium' | 'all' | 'none';
  lockMode: 'none' | 'pin';
  lockPin?: string; // قديم (نص صريح) — يُرحَّل تلقائياً إلى بصمة مشفّرة
  pinHash?: string;
  pinSalt?: string;
  keySalt?: string;
}

// Main State
export interface AppState {
  // Profile
  profile: {
    name: string;
    avatar?: string;
  };
  
  // App settings
  theme: 'dark' | 'light' | 'ocean' | 'forest' | 'sunset';
  budget: number;
  monthStartDay: number;
  homeCardOrder: string[];
  homeCardHidden: Record<string, boolean>;
  homeCardIcons?: Record<string, string>;
  homeCardColors?: Record<string, string>;
  lastBackupAt?: string;
  expenseMode: 'product' | 'cash' | 'category';
  
  // Finance Logs
  products: Product[];
  spendingLog: Record<string, SpendingLogDay>; // Date -> Day info
  cashSpendLog: Record<string, CashSpendDay>; // Date -> Cash info
  categories: Category[];
  categorySpendLog: CategorySpend[];
  incomeLog: Array<{ amount: number; note?: string; date: string }>;
  loans: Loan[];
  
  // Vault
  vault: {
    balance: number;
    log: VaultTransaction[];
  };
  vaultLoans: VaultLoan[];
  
  // Bank
  bank: {
    balance: number;
    log: BankTransaction[];
  };
  bankAutoRules: BankAutoRule[];

  // Tafawwuq (Tutoring) Database
  tafawwuq: {
    sections: Section[];
    students: Student[];
    sessions: TutoringSession[];
    payments: Payment[];
    scheduleSlots: ScheduleSlot[];
    scheduleExceptions: ScheduleException[];
    specialSessions: SpecialSession[];
    settings: TafawwuqSettings;
  };

  // Personal Locker
  personal: {
    accounts: PasswordAccount[];
    tasks: Task[];
    notes: PersonalNote[];
    settings: PersonalSettings;
  };
}
