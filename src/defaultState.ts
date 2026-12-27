/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AppState } from './types';

export const INITIAL_EMPTY_TAFAWWUQ = {
  sections: [],
  students: [],
  sessions: [],
  payments: [],
  scheduleSlots: [],
  scheduleExceptions: [],
  specialSessions: [],
  settings: {
    defaultPrice: 1000,
    sessionsPerPackage: 4,
    sentToHisab: {},
    logUI: {
      sessOpen: true,
      sessMonth: new Date().toISOString().slice(0, 7),
      payOpen: true,
      payMonth: new Date().toISOString().slice(0, 7)
    }
  }
};

export const INITIAL_EMPTY_PERSONAL = {
  accounts: [],
  tasks: [],
  notes: [],
  settings: {
    homeShowPriority: 'high' as const,
    lockMode: 'none' as const,
    lockPin: ''
  }
};

export const DEFAULT_STATE: AppState = {
  profile: { name: 'صديقي' },
  theme: 'dark',
  budget: 1000,
  monthStartDay: 1,
  homeCardOrder: ['fin', 'taf', 'ovw'],
  homeCardHidden: {},
  expenseMode: 'product',
  products: [
    { id: 'p1', name: 'خبز', price: 25 },
    { id: 'p2', name: 'حليب', price: 50 },
    { id: 'p3', name: 'بيض (علبة)', price: 180 },
    { id: 'p4', name: 'تونة', price: 80 }
  ],
  spendingLog: {},
  cashSpendLog: {},
  categories: [],
  categorySpendLog: [],
  incomeLog: [],
  loans: [],
  vault: {
    balance: 0,
    log: []
  },
  vaultLoans: [],
  bank: {
    balance: 0,
    log: []
  },
  bankAutoRules: [],
  
  // Tafawwuq
  tafawwuq: INITIAL_EMPTY_TAFAWWUQ,
  
  // Personal Space
  personal: INITIAL_EMPTY_PERSONAL
};

export function loadInitialState(): AppState {
  // Always deep-clone DEFAULT_STATE to prevent mutating DEFAULT_STATE references
  const state: AppState = JSON.parse(JSON.stringify(DEFAULT_STATE));
  
  // 1. Load Main Hisab state
  try {
    const rawHisab = localStorage.getItem('hisab_v1');
    if (rawHisab) {
      const parsed = JSON.parse(rawHisab);
      // Migrate or copy fields
      const fields: Array<keyof AppState> = [
        'profile', 'theme', 'budget', 'monthStartDay', 'homeCardOrder', 'homeCardHidden',
        'expenseMode', 'products', 'spendingLog', 'cashSpendLog', 'categories',
        'categorySpendLog', 'incomeLog', 'loans', 'vault', 'vaultLoans', 'bank', 'bankAutoRules',
        'homeCardIcons', 'homeCardColors', 'lastBackupAt'
      ];
      fields.forEach(f => {
        if (parsed[f] !== undefined) {
          (state as any)[f] = parsed[f];
        }
      });
    }
  } catch (e) {
    console.error('Error loading Hisab state:', e);
  }

  // 2. Load Tafawwuq (Tutoring) State
  try {
    const rawTaf = localStorage.getItem('tutoring-app-data');
    if (rawTaf) {
      const parsed = JSON.parse(rawTaf);
      const fields = [
        'sections', 'students', 'sessions', 'payments',
        'scheduleSlots', 'scheduleExceptions', 'specialSessions', 'settings'
      ];
      fields.forEach(f => {
        if (parsed[f] !== undefined) {
          (state.tafawwuq as any)[f] = parsed[f];
        }
      });
      // Migrate sub-settings
      state.tafawwuq.settings = {
        ...INITIAL_EMPTY_TAFAWWUQ.settings,
        ...state.tafawwuq.settings
      };
    }
  } catch (e) {
    console.error('Error loading Tafawwuq state:', e);
  }

  // 3. Load Personal Locker State
  try {
    const rawPers = localStorage.getItem('f7fusion-personal');
    if (rawPers) {
      const parsed = JSON.parse(rawPers);
      const fields = ['accounts', 'tasks', 'notes', 'settings'];
      fields.forEach(f => {
        if (parsed[f] !== undefined) {
          (state.personal as any)[f] = parsed[f];
        }
      });
      state.personal.settings = {
        ...INITIAL_EMPTY_PERSONAL.settings,
        ...state.personal.settings
      };
    }
  } catch (e) {
    console.error('Error loading Personal state:', e);
  }

  return state;
}

export function saveStateToLocalStorage(state: AppState) {
  try {
    // Save Hisab State
    const hisabFields = {
      profile: state.profile,
      theme: state.theme,
      budget: state.budget,
      monthStartDay: state.monthStartDay,
      homeCardOrder: state.homeCardOrder,
      homeCardHidden: state.homeCardHidden,
      homeCardIcons: state.homeCardIcons,
      homeCardColors: state.homeCardColors,
      lastBackupAt: state.lastBackupAt,
      expenseMode: state.expenseMode,
      products: state.products,
      spendingLog: state.spendingLog,
      cashSpendLog: state.cashSpendLog,
      categories: state.categories,
      categorySpendLog: state.categorySpendLog,
      incomeLog: state.incomeLog,
      loans: state.loans,
      vault: state.vault,
      vaultLoans: state.vaultLoans,
      bank: state.bank,
      bankAutoRules: state.bankAutoRules
    };
    localStorage.setItem('hisab_v1', JSON.stringify(hisabFields));

    // Save Tafawwuq State
    const tafFields = {
      sections: state.tafawwuq.sections,
      students: state.tafawwuq.students,
      sessions: state.tafawwuq.sessions,
      payments: state.tafawwuq.payments,
      scheduleSlots: state.tafawwuq.scheduleSlots,
      scheduleExceptions: state.tafawwuq.scheduleExceptions,
      specialSessions: state.tafawwuq.specialSessions,
      settings: state.tafawwuq.settings
    };
    localStorage.setItem('tutoring-app-data', JSON.stringify(tafFields));

    // Save Personal State
    const personalFields = {
      accounts: state.personal.accounts,
      tasks: state.personal.tasks,
      notes: state.personal.notes,
      settings: state.personal.settings
    };
    localStorage.setItem('f7fusion-personal', JSON.stringify(personalFields));
  } catch (e) {
    console.error('Error saving state:', e);
  }
}
