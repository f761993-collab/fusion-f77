/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Student, Section, TutoringSession, Payment, ScheduleSlot, ScheduleException, SpecialSession, TafawwuqSettings, AppState, Loan, VaultLoan } from './types';

// Core Date Utilities
export const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
export const MONTHS = [
  'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'
];
export const TAF_MONTHS = [
  '', 'جانفي', 'فيفري', 'مارس', 'أفريل', 'ماي', 'جوان',
  'جويلية', 'أوت', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'
];
export const ORDINALS = ['الأولى', 'الثانية', 'الثالثة', 'الرابعة', 'الخامسة'];

// التاريخ المحلي (وليس UTC) حتى لا يتأخر اليوم ساعة عن توقيت الجزائر
export function dateStr(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function todayStr(): string {
  return dateStr(new Date());
}

export function tomorrowStr(): string {
  const t = new Date();
  t.setDate(t.getDate() + 1);
  return dateStr(t);
}

export function fmtDayDate(str: string): string {
  const d = new Date(str + 'T00:00:00');
  if (isNaN(d.getTime())) return str;
  return `${DAYS[d.getDay()]} ${d.toLocaleDateString('ar-DZ', { day: '2-digit', month: '2-digit' })}`;
}

export function yearLabel(y: number): string {
  return ORDINALS[y - 1] || `السنة ${y}`;
}

export function secLabel(sec?: Section): string {
  return sec ? `${yearLabel(sec.year)} ${sec.name}${sec.subjects && sec.subjects.length ? ' — ' + sec.subjects.join('، ') : ''}` : '—';
}

// Financial Month Cycle Utilities (Custom Start Day)
export function cycleBounds(y: number, m: number, monthStartDay: number): [Date, Date] {
  const sd = Math.min(28, Math.max(1, monthStartDay));
  return [new Date(y, m, sd), new Date(y, m + 1, sd)];
}

export function currentCycleYM(monthStartDay: number): { y: number; m: number } {
  const now = new Date();
  const sd = Math.min(28, Math.max(1, monthStartDay));
  let y = now.getFullYear();
  let m = now.getMonth();
  if (now.getDate() < sd) {
    m -= 1;
    if (m < 0) {
      m = 11;
      y -= 1;
    }
  }
  return { y, m };
}

export function cycleLabelForDate(dateStrVal: string, monthStartDay: number): { y: number; m: number } {
  const x = new Date(dateStrVal + 'T00:00:00');
  const sd = Math.min(28, Math.max(1, monthStartDay));
  let y = x.getFullYear();
  let m = x.getMonth();
  if (x.getDate() < sd) {
    m -= 1;
    if (m < 0) {
      m = 11;
      y -= 1;
    }
  }
  return { y, m };
}

export function daysElapsedInCurrentCycle(monthStartDay: number): number {
  const { y, m } = currentCycleYM(monthStartDay);
  const [start] = cycleBounds(y, m, monthStartDay);
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  start.setHours(0, 0, 0, 0);
  return Math.max(1, Math.floor((now.getTime() - start.getTime()) / 86400000) + 1);
}

export function monthLabel(m: string): string {
  const [y, mo] = m.split('-');
  const monthIndex = Number(mo);
  return `${TAF_MONTHS[monthIndex] || ''} ${y}`;
}

// Tutoring Calculations
export function priceOf(st: Student, sectionId: string, sections: Section[], defaultPrice: number): number {
  if (st.customPrice) return Number(st.customPrice);
  const sec = sections.find(s => s.id === sectionId);
  if (sec && sec.price) return Number(sec.price);
  return Number(defaultPrice);
}

export function paidSessions(studentId: string, sectionId: string, sessions: TutoringSession[]): number {
  return sessions.filter(s => s.studentId === studentId && s.sectionId === sectionId && !s.free).length;
}

export function coveredSessions(studentId: string, sectionId: string, payments: Payment[], sessionsPerPackage: number): number {
  return payments
    .filter(p => p.studentId === studentId && p.sectionId === sectionId)
    .reduce((a, p) => a + (p.sessions || sessionsPerPackage), 0);
}

export function rawBalance(studentId: string, sectionId: string, sessions: TutoringSession[], payments: Payment[], sessionsPerPackage: number): number {
  return paidSessions(studentId, sectionId, sessions) - coveredSessions(studentId, sectionId, payments, sessionsPerPackage);
}

export function balance(studentId: string, sectionId: string, sessions: TutoringSession[], payments: Payment[], sessionsPerPackage: number): number {
  return Math.max(0, rawBalance(studentId, sectionId, sessions, payments, sessionsPerPackage));
}

export function creditOf(studentId: string, sectionId: string, sessions: TutoringSession[], payments: Payment[], sessionsPerPackage: number): number {
  return Math.max(0, -rawBalance(studentId, sectionId, sessions, payments, sessionsPerPackage));
}

export function isDue(studentId: string, sectionId: string, sessions: TutoringSession[], payments: Payment[], sessionsPerPackage: number): boolean {
  return balance(studentId, sectionId, sessions, payments, sessionsPerPackage) >= sessionsPerPackage;
}

export function dueAmount(
  st: Student,
  sectionId: string,
  sessions: TutoringSession[],
  payments: Payment[],
  sessionsPerPackage: number,
  sections: Section[],
  defaultPrice: number
): number {
  const bal = balance(st.id, sectionId, sessions, payments, sessionsPerPackage);
  return Math.floor(bal / sessionsPerPackage) * priceOf(st, sectionId, sections, defaultPrice);
}

export function studentTotalDue(
  st: Student,
  sessions: TutoringSession[],
  payments: Payment[],
  sessionsPerPackage: number,
  sections: Section[],
  defaultPrice: number
): number {
  const assignedSections = (st.sectionIds || []).map(id => sections.find(s => s.id === id)).filter((s): s is Section => !!s);
  return assignedSections.reduce((a, sec) => a + dueAmount(st, sec.id, sessions, payments, sessionsPerPackage, sections, defaultPrice), 0);
}

export function allDuePairs(
  students: Student[],
  sessions: TutoringSession[],
  payments: Payment[],
  sessionsPerPackage: number,
  sections: Section[],
  defaultPrice: number
): Array<{ st: Student; sec: Section }> {
  const active = students.filter(s => !s.archived);
  const out: Array<{ st: Student; sec: Section }> = [];
  active.forEach(st => {
    (st.sectionIds || []).forEach(secId => {
      const sec = sections.find(s => s.id === secId);
      if (sec && isDue(st.id, secId, sessions, payments, sessionsPerPackage)) {
        out.push({ st, sec });
      }
    });
  });
  return out;
}

// Schedule Engine
export interface Occurrence {
  slot: ScheduleSlot;
  time: string;
  duration: number;
  subject: string;
  status: 'normal' | 'postponed';
  originalDate: string;
}

export function occurrencesForDate(
  ds: string,
  scheduleSlots: ScheduleSlot[],
  scheduleExceptions: ScheduleException[],
  sections: Section[]
): Occurrence[] {
  const d = new Date(ds + 'T00:00:00');
  if (isNaN(d.getTime())) return [];
  const weekday = d.getDay();
  const list: Occurrence[] = [];

  // Normal schedule slots
  scheduleSlots
    .filter(s => s.day === weekday)
    .forEach(slot => {
      const ex = scheduleExceptions.find(e => e.slotId === slot.id && e.originalDate === ds);
      if (ex && (ex.type === 'cancelled' || ex.type === 'postponed')) return;

      const sec = sections.find(x => x.id === slot.groupId);
      const subject = sec && sec.subjects && sec.subjects[0] ? sec.subjects[0] : '';
      list.push({
        slot,
        time: slot.time,
        duration: slot.duration,
        subject,
        status: 'normal',
        originalDate: ds
      });
    });

  // Postponed slots rescheduled to this date
  scheduleExceptions
    .filter(e => e.type === 'postponed' && e.newDate === ds)
    .forEach(ex => {
      const slot = scheduleSlots.find(s => s.id === ex.slotId);
      if (slot) {
        const sec = sections.find(x => x.id === slot.groupId);
        const subject = sec && sec.subjects && sec.subjects[0] ? sec.subjects[0] : '';
        list.push({
          slot,
          time: ex.newTime || slot.time,
          duration: slot.duration,
          subject,
          status: 'postponed',
          originalDate: ex.originalDate
        });
      }
    });

  list.sort((a, b) => a.time.localeCompare(b.time));
  return list;
}

// Available months generator
export function monthOptions(sessions: TutoringSession[], payments: Payment[]): string[] {
  const months = new Set<string>();
  sessions.forEach(s => { if (s.date) months.add(s.date.slice(0, 7)); });
  payments.forEach(p => { if (p.date) months.add(p.date.slice(0, 7)); });
  months.add(todayStr().slice(0, 7));
  return Array.from(months).sort().reverse();
}

// Financial calculations for dashboard summaries
export function getTodaySpend(
  spendingLog: Record<string, any>,
  cashSpendLog: Record<string, any>,
  categorySpendLog: any[],
  targetDate?: string
): number {
  const dateToUse = targetDate || todayStr();
  let total = 0;
  
  // 1. Products (spendingLog is Record<string, SpendingLogDay>)
  if (spendingLog) {
    const prodDay = spendingLog[dateToUse];
    if (prodDay) {
      if (prodDay.total !== undefined) {
        total += prodDay.total;
      } else if (Array.isArray(prodDay.items)) {
        total += prodDay.items.reduce((sum: number, item: any) => sum + ((item.price || 0) * (item.count || 0)), 0);
      } else if (Array.isArray(prodDay)) {
        total += prodDay.reduce((sum: number, item: any) => sum + ((item.price || 0) * (item.count || item.quantity || 0)), 0);
      }
    }
  }

  // 2. Cash (cashSpendLog is Record<string, CashSpendDay>)
  if (cashSpendLog) {
    const cashDay = cashSpendLog[dateToUse];
    if (cashDay) {
      if (cashDay.total !== undefined) {
        total += cashDay.total;
      } else if (cashDay.denoms) {
        const sumDenom = Object.entries(cashDay.denoms).reduce((s, [denom, cnt]) => s + (Number(denom) * Number(cnt)), 0);
        total += sumDenom;
      } else if (Array.isArray(cashDay)) {
        total += cashDay.reduce((sum: number, item: any) => sum + (item.amount || 0), 0);
      }
    }
  }

  // 3. Category (categorySpendLog is CategorySpend[] array)
  if (Array.isArray(categorySpendLog)) {
    categorySpendLog.forEach((item: any) => {
      if (item && typeof item === 'object') {
        if (item.date === dateToUse) {
          total += item.amount || 0;
        }
      }
    });
  }

  return total;
}

export function getMonthSpend(
  spendingLog: Record<string, any>,
  cashSpendLog: Record<string, any>,
  categorySpendLog: any[],
  monthStartDay: number
): number {
  const current = currentCycleYM(monthStartDay);
  let total = 0;

  // 1. Products (spendingLog is Record<string, SpendingLogDay>)
  if (spendingLog) {
    Object.entries(spendingLog).forEach(([dateStrVal, dayData]) => {
      if (!dayData) return;
      const label = cycleLabelForDate(dateStrVal, monthStartDay);
      if (label.y === current.y && label.m === current.m) {
        if (dayData.total !== undefined) {
          total += dayData.total;
        } else if (Array.isArray(dayData.items)) {
          total += dayData.items.reduce((sum: number, item: any) => sum + (item.price * (item.count || 0)), 0);
        } else if (Array.isArray(dayData)) {
          total += dayData.reduce((sum: number, item: any) => sum + (item.price * (item.count || item.quantity || 0)), 0);
        }
      }
    });
  }

  // 2. Cash (cashSpendLog is Record<string, CashSpendDay>)
  if (cashSpendLog) {
    Object.entries(cashSpendLog).forEach(([dateStrVal, dayData]) => {
      if (!dayData) return;
      const label = cycleLabelForDate(dateStrVal, monthStartDay);
      if (label.y === current.y && label.m === current.m) {
        if (dayData.total !== undefined) {
          total += dayData.total;
        } else if (Array.isArray(dayData)) {
          total += dayData.reduce((sum: number, item: any) => sum + (item.amount || 0), 0);
        }
      }
    });
  }

  // 3. Category (categorySpendLog is CategorySpend[] array)
  if (Array.isArray(categorySpendLog)) {
    categorySpendLog.forEach((item: any) => {
      if (item && item.date) {
        const label = cycleLabelForDate(item.date, monthStartDay);
        if (label.y === current.y && label.m === current.m) {
          total += item.amount || 0;
        }
      }
    });
  }

  return total;
}

export function getMonthIncome(incomeLog: any[], monthStartDay: number): number {
  const current = currentCycleYM(monthStartDay);
  let total = 0;
  incomeLog.forEach(inc => {
    const label = cycleLabelForDate(inc.date, monthStartDay);
    if (label.y === current.y && label.m === current.m) {
      total += inc.amount;
    }
  });
  return total;
}

export function activeStudents(students: any[]): number {
  return students.filter(s => !s.archived).length;
}

// Avatar color mapping for letters/names
export function avatarColor(name: string): string {
  const colors = ['#c9a86a', '#5b8def', '#2dd4a7', '#a78bfa', '#f0616d'];
  let h = 0;
  for (let i = 0; i < (name || '').length; i++) {
    h = (h + name.charCodeAt(i)) % colors.length;
  }
  return colors[h];
}

// ───────── مجاميع تراكمية (الرصيد لا يُصفَّر بتغيّر الشهر) ─────────
export function getTotalIncome(incomeLog: any[]): number {
  return (incomeLog || []).reduce((s, i) => s + (Number(i.amount) || 0), 0);
}

export function getTotalSpend(
  spendingLog: Record<string, any>,
  cashSpendLog: Record<string, any>,
  categorySpendLog: any[]
): number {
  const dates = new Set<string>([
    ...Object.keys(spendingLog || {}),
    ...Object.keys(cashSpendLog || {}),
    ...(categorySpendLog || []).map((c: any) => c && c.date)
  ]);
  let total = 0;
  dates.forEach(d => {
    if (d) total += getTodaySpend(spendingLog, cashSpendLog, categorySpendLog, d);
  });
  return total;
}

// ───────── القروض: تسديد/استرجاع جزئي ─────────
export const debtPaid = (l: Loan): number => (l.status === 'paid' ? l.amount : Math.min(l.amount, l.paidAmount || 0));
export const debtLeft = (l: Loan): number => (l.status === 'paid' ? 0 : Math.max(0, l.amount - (l.paidAmount || 0)));
export const givenReturned = (l: VaultLoan): number => (l.status === 'returned' ? l.amount : Math.min(l.amount, l.returnedAmount || 0));
export const givenLeft = (l: VaultLoan): number => (l.status === 'returned' ? 0 : Math.max(0, l.amount - (l.returnedAmount || 0)));

// ───────── المداخيل التلقائية (البنك) ─────────
export function shiftYM(ym: string, k: number): string {
  const [y, m] = ym.split('-').map(Number);
  const t = y * 12 + (m - 1) + k;
  return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, '0')}`;
}

// آخر شهر يُعدّ منفَّذاً عند إنشاء القاعدة: أول تسجيل يكون عند أول موعد قادم
export function initialLastRun(day: number, freq: 'monthly' | 'quarterly', today: string = todayStr()): string {
  const step = freq === 'quarterly' ? 3 : 1;
  const ym = today.slice(0, 7);
  return Number(today.slice(8, 10)) >= day ? ym : shiftYM(ym, -step);
}

export function applyBankAutoRules(state: AppState, today: string = todayStr()): { state: AppState; count: number } {
  const rules = state.bankAutoRules || [];
  if (rules.length === 0) return { state, count: 0 };

  const curYM = today.slice(0, 7);
  const curDay = Number(today.slice(8, 10));
  let count = 0;
  let changed = false;
  let balance = state.bank.balance || 0;
  const log = [...state.bank.log];

  const nextRules = rules.map(r => {
    const step = r.freq === 'quarterly' ? 3 : 1;
    const day = Math.min(28, Math.max(1, Number(r.day) || 1));

    // قاعدة قديمة لم تُنفَّذ قط: تبدأ من أول موعد قادم بدون تسجيل رجعي
    if (!r.lastRun) {
      changed = true;
      return { ...r, lastRun: initialLastRun(day, r.freq, today) };
    }

    let last = r.lastRun;
    let next = shiftYM(last, step);
    while (next < curYM || (next === curYM && curDay >= day)) {
      balance += Number(r.amount);
      log.push({
        id: `ba_${r.id}_${next}`,
        type: 'auto_income',
        amount: Number(r.amount),
        note: `🔁 ${r.name}`,
        date: `${next}-${String(day).padStart(2, '0')}`
      });
      last = next;
      next = shiftYM(next, step);
      count++;
    }
    if (last !== r.lastRun) {
      changed = true;
      return { ...r, lastRun: last };
    }
    return r;
  });

  if (!changed) return { state, count: 0 };
  return { state: { ...state, bank: { balance, log }, bankAutoRules: nextRules }, count };
}

// هل التطبيق فارغ تماماً (لم تُسجَّل فيه أي بيانات)؟
export function isStateEmpty(state: AppState): boolean {
  return (
    Object.keys(state.spendingLog || {}).length === 0 &&
    Object.keys(state.cashSpendLog || {}).length === 0 &&
    (state.categorySpendLog || []).length === 0 &&
    (state.incomeLog || []).length === 0 &&
    (state.loans || []).length === 0 &&
    !state.vault?.balance &&
    !state.bank?.balance &&
    state.tafawwuq.sections.length === 0 &&
    state.tafawwuq.students.length === 0 &&
    state.personal.tasks.length === 0 &&
    state.personal.notes.length === 0
  );
}
