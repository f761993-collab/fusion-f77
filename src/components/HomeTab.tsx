/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { motion } from 'motion/react';
import { AppState } from '../types';
import {
  getTodaySpend, getMonthIncome, getMonthSpend, occurrencesForDate, todayStr,
  daysElapsedInCurrentCycle, studentTotalDue, allDuePairs, secLabel, isStateEmpty
} from '../utils';
import {
  Plus, Clock, AlertTriangle, ChevronLeft, Lock, Pin, Check, Wallet,
  GraduationCap, ListChecks, PiggyBank, Landmark, Banknote, Sparkles, Minus
} from 'lucide-react';

interface HomeTabProps {
  state: AppState;
  onChangeState?: (updater: (prev: AppState) => AppState) => void;
  onNavigate: (tabId: string) => void;
  onSetPersonalSub?: (sub: 'accounts' | 'tasks' | 'notes') => void;
}

/* ───────────── عناصر مساعدة ───────────── */

// عزل الأرقام اتجاهياً (LRI/PDI) حتى لا ينقلب «1 025» إلى «025 1» داخل النص العربي
const fmt = (n: number): string => '\u2066' + Math.round(n || 0).toLocaleString('en-US').replace(/,/g, ' ') + '\u2069';

const toMin = (t: string): number => {
  const [h, m] = (t || '0:0').split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
};

const Ring: React.FC<{ pct: number; color: string; size?: number; stroke?: number; children?: React.ReactNode }> = ({
  pct, color, size = 96, stroke = 9, children
}) => {
  const r = 50 - stroke / 2 - 1;
  const c = 2 * Math.PI * r;
  const safe = Math.max(0, Math.min(100, isFinite(pct) ? pct : 0));
  return (
    <div className="relative flex-shrink-0" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
        <circle cx="50" cy="50" r={r} fill="none" stroke="var(--brd)" strokeWidth={stroke} />
        <circle
          cx="50" cy="50" r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - safe / 100)}
          style={{ transition: 'stroke-dashoffset .7s ease' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
    </div>
  );
};

interface PanelProps {
  color: string;
  icon: React.ReactNode;
  title: string;
  hint?: string;
  index?: number;
  onClick?: () => void;
  children: React.ReactNode;
}

const Panel: React.FC<PanelProps> = ({ color, icon, title, hint, index = 0, onClick, children }) => (
  <motion.section
    initial={{ opacity: 0, y: 8 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.25, delay: Math.min(index, 6) * 0.04 }}
    onClick={onClick}
    className={`rounded-2xl border border-[var(--brd)] bg-[var(--sur)] p-4 ${onClick ? 'cursor-pointer active:scale-[0.99] transition-transform' : ''}`}
    style={{ boxShadow: 'var(--shadow-sm)' }}
  >
    <div className="flex items-center gap-2.5 mb-3.5">
      <span
        className="w-9 h-9 rounded-xl flex items-center justify-center text-base border flex-shrink-0"
        style={{ backgroundColor: `${color}1f`, borderColor: `${color}40`, color }}
      >
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="text-[13px] font-black text-[var(--txt)] leading-tight truncate">{title}</h3>
        {hint && <p className="text-[10px] font-bold text-[var(--mut)] mt-0.5 truncate">{hint}</p>}
      </div>
      {onClick && <ChevronLeft size={16} className="text-[var(--mut)] flex-shrink-0" />}
    </div>
    {children}
  </motion.section>
);

const Stat: React.FC<{ label: string; value: string; unit?: string; color?: string; sub?: string; onClick?: () => void }> = ({
  label, value, unit = 'دج', color = 'var(--txt)', sub, onClick
}) => (
  <button
    type="button"
    onClick={onClick}
    className="text-right rounded-xl bg-[var(--sur2)] border border-[var(--brd)] p-3 active:scale-[0.98] transition-transform cursor-pointer"
  >
    <span className="text-[10px] font-bold text-[var(--mut)] block">{label}</span>
    <span className="text-lg font-black tabular-nums leading-tight block mt-1" style={{ color }}>
      {value} <span className="text-[10px] font-bold text-[var(--mut)]">{unit}</span>
    </span>
    {sub && <span className="text-[10px] font-bold text-[var(--mut)] block mt-0.5">{sub}</span>}
  </button>
);

/* ───────────── الصفحة ───────────── */

export const HomeTab: React.FC<HomeTabProps> = ({ state, onChangeState, onNavigate, onSetPersonalSub }) => {
  const todayDate = todayStr();
  const taf = state.tafawwuq;
  const spp = taf.settings.sessionsPerPackage || 4;
  const currentMonth = todayDate.slice(0, 7);

  /* المصاريف */
  const budget = state.budget || 0;
  const todaySpend = getTodaySpend(state.spendingLog, state.cashSpendLog, state.categorySpendLog);
  const remaining = budget - todaySpend;
  const budgetPct = budget > 0 ? Math.round((todaySpend / budget) * 100) : 0;
  const budgetColor = budgetPct >= 100 ? 'var(--red)' : budgetPct >= 80 ? '#f59e0b' : 'var(--grn)';

  const cycSpend = getMonthSpend(state.spendingLog, state.cashSpendLog, state.categorySpendLog, state.monthStartDay);
  const cycIncome = getMonthIncome(state.incomeLog, state.monthStartDay);
  const cycDays = daysElapsedInCurrentCycle(state.monthStartDay);
  const dailyAverage = Math.round(cycSpend / cycDays);
  const netSavings = cycIncome - cycSpend;
  const savingsRate = cycIncome > 0 ? Math.max(0, Math.min(100, Math.round((netSavings / cycIncome) * 100))) : 0;

  /* الدروس */
  const lessons = occurrencesForDate(todayDate, taf.scheduleSlots, taf.scheduleExceptions, taf.sections);
  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const lessonState = (l: { time: string; duration: number }): 'done' | 'live' | 'next' => {
    const s = toMin(l.time);
    if (nowMin >= s + l.duration) return 'done';
    if (nowMin >= s) return 'live';
    return 'next';
  };
  const firstNextIdx = lessons.findIndex(l => lessonState(l) === 'next');

  const activeStudents = taf.students.filter(s => !s.archived);
  const duePairs = allDuePairs(taf.students, taf.sessions, taf.payments, spp, taf.sections, taf.settings.defaultPrice);
  const dueStudentsCount = new Set(duePairs.map(p => p.st.id)).size;
  const totalDueAmt = activeStudents.reduce(
    (sum, st) => sum + studentTotalDue(st, taf.sessions, taf.payments, spp, taf.sections, taf.settings.defaultPrice), 0
  );

  const sentMap = taf.settings.sentToHisab || {};
  const tutoringCollected = taf.payments
    .filter(p => p.date && p.date.startsWith(currentMonth))
    .reduce((a, p) => a + Number(p.amount || 0), 0);
  const unsentTutoring = Math.max(0, tutoringCollected - (Number(sentMap[currentMonth]) || 0));

  const sessionsThisMonth = taf.sessions.filter(s => s.date && s.date.startsWith(currentMonth)).length;
  const goal = taf.settings.monthlyGoal || 20;
  const goalPct = Math.round((sessionsThisMonth / goal) * 100);

  /* المهام والملاحظات — مع احترام قفل المساحة الشخصية */
  const locked = state.personal.settings.lockMode === 'pin';
  const openTasks = state.personal.tasks.filter(t => !t.done);
  const dueTasks = openTasks.filter(t => t.due && t.due <= todayDate);

  const prio = state.personal.settings.homeShowPriority;
  const allowedPriorities =
    prio === 'none' ? [] : prio === 'high_medium' ? ['high', 'medium'] : prio === 'all' ? ['high', 'medium', 'low'] : ['high'];
  const pendingTasks = openTasks.filter(t => allowedPriorities.includes(t.priority)).slice(0, 5);
  const pinnedNotes = state.personal.notes.filter(n => n.pinned && !n.archived).slice(0, 4);

  /* عام */
  const hour = now.getHours();
  const greeting = hour < 5 ? 'مساء الخير' : hour < 12 ? 'صباح الخير' : hour < 18 ? 'طاب يومك' : 'مساء الخير';
  const name = (state.profile.name || 'صديقي').trim();
  const dateLabel = now.toLocaleDateString('ar-DZ', { weekday: 'long', day: 'numeric', month: 'long' });

  const summaryParts: string[] = [];
  if (lessons.length) summaryParts.push(`${lessons.length} ${lessons.length === 1 ? 'حصة' : 'حصص'} اليوم`);
  if (dueTasks.length) summaryParts.push(`${dueTasks.length} ${dueTasks.length === 1 ? 'مهمة مستحقة' : 'مهام مستحقة'}`);
  const summary = summaryParts.length ? summaryParts.join(' • ') : 'يوم هادئ، لا شيء عاجل ✨';

  const goTasks = () => { onNavigate('personal'); onSetPersonalSub?.('tasks'); };
  const goNotes = () => { onNavigate('personal'); onSetPersonalSub?.('notes'); };

  const changeGoal = (delta: number) =>
    onChangeState?.(prev => ({
      ...prev,
      tafawwuq: {
        ...prev.tafawwuq,
        settings: {
          ...prev.tafawwuq.settings,
          monthlyGoal: Math.max(1, (prev.tafawwuq.settings.monthlyGoal || 20) + delta)
        }
      }
    }));

  /* تنبيهات */
  const alerts: Array<{ id: string; tone: string; text: string; go: () => void }> = [];
  if (budget > 0 && budgetPct >= 100) {
    alerts.push({ id: 'b', tone: 'var(--red)', text: `تجاوزت ميزانية اليوم بـ ${fmt(-remaining)} دج`, go: () => onNavigate('finance') });
  } else if (budget > 0 && budgetPct >= 80) {
    alerts.push({ id: 'b', tone: '#f59e0b', text: `استهلكت ${budgetPct}% من ميزانية اليوم`, go: () => onNavigate('finance') });
  }
  if (dueStudentsCount > 0) {
    alerts.push({ id: 'd', tone: '#f59e0b', text: `${dueStudentsCount} ${dueStudentsCount === 1 ? 'تلميذ حان' : 'تلاميذ حان'} موعد دفعهم — ${fmt(totalDueAmt)} دج`, go: () => onNavigate('tafawwuq') });
  }
  if (dueTasks.length > 0) {
    alerts.push({ id: 't', tone: 'var(--red)', text: `${dueTasks.length} ${dueTasks.length === 1 ? 'مهمة حان موعدها' : 'مهام حان موعدها'}`, go: goTasks });
  }
  if (unsentTutoring > 0) {
    alerts.push({ id: 'u', tone: 'var(--blu)', text: `${fmt(unsentTutoring)} دج من الدروس لم تُحوَّل إلى المصروفات`, go: () => onNavigate('tafawwuq') });
  }

  /* ───────────── البطاقات القابلة للترتيب ───────────── */
  const renderCard = (id: string, index: number): React.ReactNode => {
    const icon = state.homeCardIcons?.[id];
    const colorOf = (def: string) => state.homeCardColors?.[id] || def;

    switch (id) {
      case 'fin': {
        const color = colorOf('#10b981');
        const spendPct = cycIncome > 0 ? Math.min(100, Math.round((cycSpend / cycIncome) * 100)) : 0;
        return (
          <Panel key={id} index={index} color={color} icon={icon || <Wallet size={17} />} title="الدورة المالية الحالية" hint="المصروف مقابل المداخيل" onClick={() => onNavigate('finance')}>
            <div className="grid grid-cols-3 gap-2">
              <Stat label="المصروف" value={fmt(cycSpend)} color="var(--red)" />
              <Stat label="المداخيل" value={fmt(cycIncome)} color="var(--grn)" />
              <Stat label="المعدل اليومي" value={fmt(dailyAverage)} />
            </div>
            {cycIncome > 0 && (
              <div className="mt-3">
                <div className="h-2 rounded-full bg-[var(--sur2)] overflow-hidden">
                  <div className="h-full rounded-full transition-all duration-700" style={{ width: `${spendPct}%`, backgroundColor: spendPct >= 90 ? 'var(--red)' : color }} />
                </div>
                <p className="text-[10px] font-bold text-[var(--mut)] mt-1.5">صرفت {spendPct}% من مداخيل هذه الدورة</p>
              </div>
            )}
          </Panel>
        );
      }

      case 'taf': {
        const color = colorOf('#8b5cf6');
        return (
          <Panel key={id} index={index} color={color} icon={icon || <GraduationCap size={17} />} title="الدروس والتلاميذ" hint="نظرة سريعة على الدعم" onClick={() => onNavigate('tafawwuq')}>
            <div className="grid grid-cols-3 gap-2">
              <Stat label="حصص اليوم" value={String(lessons.length)} unit="" color={color} />
              <Stat label="تلاميذ نشطون" value={String(activeStudents.length)} unit="" color={color} />
              <Stat label="ما على التلاميذ" value={fmt(totalDueAmt)} color={totalDueAmt > 0 ? 'var(--red)' : 'var(--txt)'} sub={dueStudentsCount ? `${dueStudentsCount} تلميذ` : undefined} />
            </div>
          </Panel>
        );
      }

      case 'ovw': {
        const color = colorOf('#f59e0b');
        return (
          <Panel key={id} index={index} color={color} icon={icon || <Landmark size={17} />} title="الأرصدة" hint="الخزانة والبنك والمداخيل">
            <div className="grid grid-cols-2 gap-2">
              <Stat label="خزانة الادخار" value={fmt(state.vault.balance)} color={color} onClick={() => onNavigate('finance')} />
              <Stat label="الحساب البنكي" value={fmt(state.bank.balance)} color="var(--blu)" onClick={() => onNavigate('finance')} />
              <Stat label="مداخيل الدورة" value={fmt(cycIncome)} color="var(--grn)" onClick={() => onNavigate('finance')} />
              <Stat label="دروس غير محوّلة" value={fmt(unsentTutoring)} color={unsentTutoring > 0 ? 'var(--red)' : 'var(--txt)'} sub="محصّلة هذا الشهر" onClick={() => onNavigate('tafawwuq')} />
            </div>
          </Panel>
        );
      }

      case 'growth': {
        const color = colorOf('#10b981');
        const advice =
          cycIncome <= 0 ? 'سجّل مداخيلك ليُحسب معدل الادخار'
          : savingsRate >= 30 ? 'أداء مالي ممتاز هذا الشهر 🔥'
          : savingsRate >= 10 ? 'ادخار متزن ومستقر 📈'
          : 'حاول تقليل المصاريف الجانبية ⚠️';
        return (
          <Panel key={id} index={index} color={color} icon={icon || <PiggyBank size={17} />} title="مؤشرات الشهر" hint="الادخار وهدف الحصص">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-[var(--sur2)] border border-[var(--brd)] p-3 flex flex-col items-center text-center">
                <Ring pct={savingsRate} color={color} size={78} stroke={8}>
                  <span className="text-sm font-black" style={{ color }}>{savingsRate}%</span>
                </Ring>
                <span className="text-[11px] font-black text-[var(--txt)] mt-2">معدل الادخار</span>
                <span className="text-[10px] font-bold text-[var(--mut)]">{netSavings > 0 ? `وفّرت ${fmt(netSavings)} دج` : 'لا ادخار بعد'}</span>
              </div>
              <div className="rounded-xl bg-[var(--sur2)] border border-[var(--brd)] p-3 flex flex-col items-center text-center">
                <Ring pct={goalPct} color="var(--pur)" size={78} stroke={8}>
                  <span className="text-sm font-black text-[var(--pur)]">{sessionsThisMonth}/{goal}</span>
                </Ring>
                <span className="text-[11px] font-black text-[var(--txt)] mt-2">حصص هذا الشهر</span>
                <div className="flex items-center gap-2 mt-1">
                  <button type="button" onClick={() => changeGoal(-1)} className="w-6 h-6 rounded-lg border border-[var(--brd)] flex items-center justify-center text-[var(--mut)] cursor-pointer" aria-label="إنقاص الهدف"><Minus size={12} /></button>
                  <span className="text-[10px] font-bold text-[var(--mut)]">الهدف</span>
                  <button type="button" onClick={() => changeGoal(1)} className="w-6 h-6 rounded-lg border border-[var(--brd)] flex items-center justify-center text-[var(--mut)] cursor-pointer" aria-label="زيادة الهدف"><Plus size={12} /></button>
                </div>
              </div>
            </div>
            <p className="text-[11px] font-bold text-[var(--mut)] mt-3 text-center">{advice}</p>
          </Panel>
        );
      }

      case 'ptask': {
        if (prio === 'none' || pendingTasks.length === 0) return null;
        const color = colorOf('#f43f5e');
        if (locked) {
          return (
            <Panel key={id} index={index} color={color} icon={icon || <Lock size={17} />} title="المهام المهمة" hint="المساحة الشخصية مقفلة" onClick={goTasks}>
              <p className="text-xs font-bold text-[var(--mut)]">🔒 لديك {pendingTasks.length} {pendingTasks.length === 1 ? 'مهمة' : 'مهام'} مهمة — افتح المساحة الشخصية لعرضها.</p>
            </Panel>
          );
        }
        return (
          <Panel key={id} index={index} color={color} icon={icon || <ListChecks size={17} />} title="المهام المهمة" hint="اضغط على ✓ للإنجاز" onClick={goTasks}>
            <div className="space-y-2">
              {pendingTasks.map(t => (
                <div key={t.id} className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[var(--sur2)] border border-[var(--brd)]">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onChangeState?.(prev => ({
                        ...prev,
                        personal: { ...prev.personal, tasks: prev.personal.tasks.map(x => (x.id === t.id ? { ...x, done: true } : x)) }
                      }));
                    }}
                    className="w-7 h-7 rounded-lg border border-[var(--brd)] hover:border-emerald-500 hover:text-emerald-400 text-[var(--mut)] flex items-center justify-center flex-shrink-0 cursor-pointer"
                    aria-label="إنجاز المهمة"
                  >
                    <Check size={14} />
                  </button>
                  <span className={`w-2 h-2 rounded-full flex-shrink-0 ${t.priority === 'high' ? 'bg-rose-500' : t.priority === 'medium' ? 'bg-amber-500' : 'bg-emerald-500'}`} />
                  <span className="text-xs font-bold text-[var(--txt)] truncate flex-1">{t.title}</span>
                  {t.due && <span className={`text-[10px] font-bold flex-shrink-0 ${t.due <= todayDate ? 'text-[var(--red)]' : 'text-[var(--mut)]'}`}>{t.due.slice(5)}</span>}
                </div>
              ))}
            </div>
          </Panel>
        );
      }

      case 'pnote': {
        if (pinnedNotes.length === 0) return null;
        const color = colorOf('#d97706');
        if (locked) {
          return (
            <Panel key={id} index={index} color={color} icon={icon || <Lock size={17} />} title="الملاحظات المثبتة" hint="المساحة الشخصية مقفلة" onClick={goNotes}>
              <p className="text-xs font-bold text-[var(--mut)]">🔒 {pinnedNotes.length} {pinnedNotes.length === 1 ? 'ملاحظة مثبتة' : 'ملاحظات مثبتة'} — محتواها مخفي حتى تفتح المساحة.</p>
            </Panel>
          );
        }
        return (
          <Panel key={id} index={index} color={color} icon={icon || <Pin size={17} />} title="الملاحظات المثبتة" hint="من المفكرة" onClick={goNotes}>
            <div className="grid grid-cols-2 gap-2">
              {pinnedNotes.map(n => (
                <div key={n.id} className="relative p-3 rounded-xl bg-[var(--sur2)] border border-[var(--brd)]">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onChangeState?.(prev => ({
                        ...prev,
                        personal: { ...prev.personal, notes: prev.personal.notes.map(x => (x.id === n.id ? { ...x, pinned: false } : x)) }
                      }));
                    }}
                    className="absolute top-2 left-2 text-amber-400 hover:text-rose-400 cursor-pointer"
                    aria-label="إلغاء التثبيت"
                  >
                    <Pin size={12} className="fill-current" />
                  </button>
                  <div className="text-xs font-black text-[var(--txt)] truncate pl-5">{n.title}</div>
                  <div className="text-[11px] text-[var(--mut)] mt-1 line-clamp-2 leading-relaxed">{n.body || 'بلا محتوى'}</div>
                </div>
              ))}
            </div>
          </Panel>
        );
      }

      default:
        return null;
    }
  };

  const base = ['growth', 'fin', 'taf', 'ovw', 'ptask', 'pnote'];
  const seen = new Set<string>();
  const order = [...(state.homeCardOrder || []), ...base].filter(id => {
    if (!base.includes(id) || seen.has(id)) return false;
    seen.add(id);
    return true;
  });

  return (
    <div className="space-y-4 pb-2" dir="rtl">
      {/* ── بطاقة «اليوم» ── */}
      <motion.section
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="rounded-3xl border border-[var(--brd)] p-5 relative overflow-hidden"
        style={{ background: 'linear-gradient(160deg, color-mix(in srgb, var(--acc) 14%, var(--sur)) 0%, var(--sur) 55%)', boxShadow: 'var(--shadow-sm)' }}
      >
        <p className="text-[11px] font-bold text-[var(--mut)]">{dateLabel}</p>
        <h2 className="text-xl font-black text-[var(--txt)] mt-0.5">{greeting}، {name}</h2>
        <p className="text-xs font-bold text-[var(--acc)] mt-1">{summary}</p>

        <div className="flex items-center gap-4 mt-4">
          <Ring pct={budgetPct} color={budgetColor} size={104} stroke={9}>
            <span className="text-lg font-black tabular-nums leading-none" style={{ color: budgetColor }}>{budget > 0 ? `${Math.min(budgetPct, 999)}%` : '—'}</span>
            <span className="text-[9px] font-bold text-[var(--mut)] mt-1">من الميزانية</span>
          </Ring>
          <div className="flex-1 min-w-0">
            <span className="text-[11px] font-bold text-[var(--mut)] block">{remaining >= 0 ? 'المتبقي اليوم' : 'تجاوز الميزانية'}</span>
            <span className="text-2xl font-black tabular-nums leading-tight block" style={{ color: budgetColor }}>
              {fmt(Math.abs(remaining))} <span className="text-xs font-bold text-[var(--mut)]">دج</span>
            </span>
            <span className="text-[11px] font-bold text-[var(--mut)] block mt-1">صرفت {fmt(todaySpend)} من {fmt(budget)} دج</span>
          </div>
        </div>

        {/* حصص اليوم */}
        <div className="mt-4 pt-3 border-t border-[var(--brd)]">
          <div className="flex items-center gap-1.5 text-[11px] font-black text-[var(--txt)] mb-1">
            <Clock size={13} className="text-[var(--acc)]" /> حصص اليوم
          </div>
          {lessons.length === 0 ? (
            <p className="text-xs font-bold text-[var(--mut)] py-1.5">لا حصص مجدولة اليوم.</p>
          ) : (
            <div className="divide-y divide-[var(--brd)]">
              {lessons.slice(0, 4).map((l, i) => {
                const st = lessonState(l);
                const sec = taf.sections.find(x => x.id === l.slot.groupId);
                const isNext = i === firstNextIdx;
                return (
                  <div key={`${l.slot.id}-${i}`} className="flex items-center gap-3 py-2">
                    <span className="text-xs font-black tabular-nums w-11 text-[var(--txt)]">{l.time}</span>
                    <span className={`text-xs font-bold flex-1 min-w-0 truncate ${st === 'done' ? 'text-[var(--mut)] line-through' : 'text-[var(--txt)]'}`}>
                      {secLabel(sec)}{l.status === 'postponed' ? ' (مؤجلة)' : ''}
                    </span>
                    {st === 'live' && <span className="text-[10px] font-black px-2 py-1 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">الآن</span>}
                    {st === 'next' && isNext && <span className="text-[10px] font-black px-2 py-1 rounded-full bg-[var(--acc)]/15 text-[var(--acc)] border border-[var(--acc)]/30">التالية</span>}
                    {st === 'done' && <span className="text-[10px] font-bold text-[var(--mut)]">انتهت</span>}
                  </div>
                );
              })}
              {lessons.length > 4 && <p className="text-[10px] font-bold text-[var(--mut)] pt-2">+ {lessons.length - 4} حصص أخرى</p>}
            </div>
          )}
        </div>
      </motion.section>

      {/* ── إجراءات سريعة ── */}
      <div className="grid grid-cols-3 gap-2.5">
        {[
          { label: 'مصروف', icon: <Banknote size={18} />, color: 'var(--grn)', go: () => onNavigate('finance') },
          { label: 'حصة', icon: <GraduationCap size={18} />, color: 'var(--pur)', go: () => onNavigate('tafawwuq') },
          { label: 'مهمة', icon: <ListChecks size={18} />, color: 'var(--red)', go: goTasks }
        ].map(a => (
          <button
            key={a.label}
            type="button"
            onClick={a.go}
            className="rounded-2xl border border-[var(--brd)] bg-[var(--sur)] py-3 flex flex-col items-center gap-1.5 active:scale-[0.97] transition-transform cursor-pointer"
          >
            <span className="w-9 h-9 rounded-full flex items-center justify-center" style={{ color: a.color, backgroundColor: 'var(--sur2)' }}>{a.icon}</span>
            <span className="text-[11px] font-black text-[var(--txt)] flex items-center gap-1"><Plus size={11} />{a.label}</span>
          </button>
        ))}
      </div>

      {/* ── حالة فارغة ── */}
      {isStateEmpty(state) && (
        <div className="rounded-2xl border border-dashed border-[var(--acc)]/50 bg-[var(--acc)]/5 p-4 text-center">
          <Sparkles size={20} className="text-[var(--acc)] mx-auto" />
          <p className="text-xs font-black text-[var(--txt)] mt-2">التطبيق فارغ — ابدأ بتسجيل أول مصروف أو أضف أول فوج.</p>
        </div>
      )}

      {/* ── تنبيهات ── */}
      {alerts.length > 0 && (
        <div className="rounded-2xl border border-[var(--brd)] bg-[var(--sur)] divide-y divide-[var(--brd)] overflow-hidden">
          {alerts.map(a => (
            <button key={a.id} type="button" onClick={a.go} className="w-full flex items-center gap-2.5 px-4 py-3 text-right cursor-pointer active:bg-[var(--sur2)]">
              <AlertTriangle size={15} style={{ color: a.tone }} className="flex-shrink-0" />
              <span className="text-xs font-bold text-[var(--txt)] flex-1">{a.text}</span>
              <ChevronLeft size={14} className="text-[var(--mut)]" />
            </button>
          ))}
        </div>
      )}

      {/* ── البطاقات القابلة للترتيب (من الإعدادات) ── */}
      {order.map((id, i) => (state.homeCardHidden?.[id] ? null : renderCard(id, i + 1)))}
    </div>
  );
};
