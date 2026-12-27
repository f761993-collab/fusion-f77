/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Card, Badge, TabBar, Modal } from './CommonUI';
import { AppState, Student, Section, TutoringSession, Payment, ScheduleSlot, ScheduleException, SpecialSession } from '../types';
import { secLabel, todayStr, DAYS, TAF_MONTHS, priceOf, balance, creditOf, isDue, dueAmount, allDuePairs, occurrencesForDate, monthOptions, monthLabel, studentTotalDue, avatarColor } from '../utils';
import { Search, Plus, Minus, Phone, MessageSquare, Trash2, Edit2, Calendar, FileText, CheckCircle, Clock, AlertTriangle, ShieldCheck, HelpCircle } from 'lucide-react';

interface TafawwuqTabProps {
  state: AppState;
  onChangeState: (updater: (prev: AppState) => AppState) => void;
  toast: (msg: string) => void;
}

export const TafawwuqTab: React.FC<TafawwuqTabProps> = ({ state, onChangeState, toast }) => {
  const [activeSubTab, setActiveSubTab] = useState<string>('students');
  const [schedSub, setSchedSub] = useState<'sections' | 'add'>('sections');
  
  // Search state
  const [stuQ, setStuQ] = useState('');
  
  // Dialog controls
  const [isStuModalOpen, setIsStuModalOpen] = useState(false);
  const [stuName, setStuName] = useState('');
  const [stuPhone, setStuPhone] = useState('');
  const [stuPrice, setStuPrice] = useState('');
  const [stuSecId, setStuSecId] = useState('');
  
  const [isSecModalOpen, setIsSecModalOpen] = useState(false);
  const [secName, setSecName] = useState('');
  const [secStage, setSecStage] = useState('ابتدائي');
  const [secYear, setSecYear] = useState('1');
  const [secSubj, setSecSubj] = useState('');
  const [secPrice, setSecPrice] = useState('');

  const [isPayModalOpen, setIsPayModalOpen] = useState(false);
  const [payStudentId, setPayStudentId] = useState<string | null>(null);
  const [paySecId, setPaySecId] = useState<string | null>(null);
  const [paySessions, setPaySessions] = useState('');
  const [payAmount, setPayAmount] = useState('');

  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [histStudent, setHistStudent] = useState<Student | null>(null);

  const [isHolidayModalOpen, setIsHolidayModalOpen] = useState(false);
  const [holStart, setHolStart] = useState(todayStr());
  const [holEnd, setHolEnd] = useState(todayStr());

  const [isSendHisabModalOpen, setIsSendHisabModalOpen] = useState(false);
  const [sendMonth, setSendMonth] = useState('');
  const [sendAmount, setSendAmount] = useState<number>(0);
  const [sendDest, setSendDest] = useState<'income' | 'vault' | 'bank' | 'other'>('income');

  // Add Session Modal states
  const [isAddSessionModalOpen, setIsAddSessionModalOpen] = useState(false);
  const [sessionType, setSessionType] = useState<'weekly' | 'special'>('weekly');

  // Assign Student Modal states
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [assigningStudentId, setAssigningStudentId] = useState<string>('');
  const [assignSecId, setAssignSecId] = useState('');

  const currentAssigningStudent = state.tafawwuq.students.find(s => s.id === assigningStudentId);

  // Fixed slot states
  const [slotGroupId, setSlotGroupId] = useState('');
  const [slotDay, setSlotDay] = useState('0');
  const [slotTime, setSlotTime] = useState('');
  const [slotDuration, setSlotDuration] = useState('90');

  // Special session states
  const [specStudentId, setSpecStudentId] = useState('');
  const [specDate, setSpecDate] = useState(todayStr());
  const [specTime, setSpecTime] = useState('');
  const [specPrice, setSpecPrice] = useState('');
  const [specNote, setSpecNote] = useState('');

  // Selected Attendance group ID
  const [selSecId, setSelSecId] = useState<string>(() => {
    const todayOcc = occurrencesForDate(todayStr(), state.tafawwuq.scheduleSlots, state.tafawwuq.scheduleExceptions, state.tafawwuq.sections);
    return todayOcc[0]?.slot.groupId || state.tafawwuq.sections[0]?.id || '';
  });

  const [lastPulseKey, setLastPulseKey] = useState<string | null>(null);

  // Student variables list
  const activeSts = state.tafawwuq.students.filter(s => !s.archived);
  const unclassifiedSts = activeSts.filter(s => !s.sectionIds || s.sectionIds.length === 0);
  const archivedSts = state.tafawwuq.students.filter(s => s.archived);
  
  // Filter students based on search query
  const query = stuQ.trim().toLowerCase();
  const filterFn = (s: Student) => !query || s.name.toLowerCase().includes(query);

  const todayDate = todayStr();
  const todayOcc = occurrencesForDate(todayDate, state.tafawwuq.scheduleSlots, state.tafawwuq.scheduleExceptions, state.tafawwuq.sections);

  // Expected revenues calc
  const totalExpected = state.tafawwuq.sections.reduce((sum, sec) => {
    const count = activeSts.filter(s => (s.sectionIds || []).includes(sec.id)).length;
    return sum + count * (sec.price || state.tafawwuq.settings.defaultPrice);
  }, 0);

  const duePairs = allDuePairs(
    state.tafawwuq.students,
    state.tafawwuq.sessions,
    state.tafawwuq.payments,
    state.tafawwuq.settings.sessionsPerPackage,
    state.tafawwuq.sections,
    state.tafawwuq.settings.defaultPrice
  );

  const totalDueAmt = duePairs.reduce((sum, p) => sum + dueAmount(p.st, p.sec.id, state.tafawwuq.sessions, state.tafawwuq.payments, state.tafawwuq.settings.sessionsPerPackage, state.tafawwuq.sections, state.tafawwuq.settings.defaultPrice), 0);
  
  const currentMonth = todayDate.slice(0, 7);
  const collectedThisMonth = state.tafawwuq.payments
    .filter(p => p.date && p.date.startsWith(currentMonth))
    .reduce((sum, p) => sum + Number(p.amount), 0);
  
  const collectRate = totalExpected > 0 ? Math.min(100, Math.round((collectedThisMonth / totalExpected) * 100)) : 0;
  const paidStudentsSet = new Set(state.tafawwuq.payments.filter(p => p.date && p.date.startsWith(currentMonth)).map(p => p.studentId));

  // Logs Month
  const [sessLogMonth, setSessLogMonth] = useState(state.tafawwuq.settings.logUI?.sessMonth || currentMonth);
  const [payLogMonth, setPayLogMonth] = useState(state.tafawwuq.settings.logUI?.payMonth || currentMonth);

  const [sessOpen, setSessOpen] = useState(state.tafawwuq.settings.logUI?.sessOpen !== false);
  const [payOpen, setPayOpen] = useState(state.tafawwuq.settings.logUI?.payOpen !== false);

  // Methods
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  const handleAddStudent = () => {
    if (!stuName.trim()) {
      toast('⚠️ يرجى إدخال اسم التلميذ');
      return;
    }
    const sectionIds = stuSecId ? [stuSecId] : [];
    onChangeState(prev => {
      const students = [...prev.tafawwuq.students];
      students.push({
        id: uid(),
        name: stuName.trim(),
        phone: stuPhone.trim() || undefined,
        customPrice: stuPrice ? Number(stuPrice) : undefined,
        sectionIds,
        archived: false
      });
      return {
        ...prev,
        tafawwuq: { ...prev.tafawwuq, students }
      };
    });
    if (stuSecId) {
      setSelSecId(stuSecId);
    }
    setIsStuModalOpen(false);
    setStuName('');
    setStuPhone('');
    setStuPrice('');
    setStuSecId('');
    toast('✅ تم تسجيل التلميذ بنجاح وتعيينه للفوج');
  };

  const assignSection = (studentId: string, secId: string) => {
    onChangeState(prev => {
      const students = prev.tafawwuq.students.map(s => {
        if (s.id === studentId) {
          const sectionIds = [...(s.sectionIds || [])];
          if (!sectionIds.includes(secId)) sectionIds.push(secId);
          return { ...s, sectionIds };
        }
        return s;
      });
      return {
        ...prev,
        tafawwuq: { ...prev.tafawwuq, students }
      };
    });
    toast('✅ تم تصنيف التلميذ بالفوج');
  };

  const unassignSection = (studentId: string, secId: string) => {
    onChangeState(prev => {
      const students = prev.tafawwuq.students.map(s => {
        if (s.id === studentId) {
          return { ...s, sectionIds: (s.sectionIds || []).filter(x => x !== secId) };
        }
        return s;
      });
      return {
        ...prev,
        tafawwuq: { ...prev.tafawwuq, students }
      };
    });
    toast('✕ تم إلغاء تصنيف التلميذ');
  };

  const archiveStudent = (id: string, archive: boolean) => {
    onChangeState(prev => {
      const students = prev.tafawwuq.students.map(s => {
        if (s.id === id) return { ...s, archived: archive };
        return s;
      });
      return {
        ...prev,
        tafawwuq: { ...prev.tafawwuq, students }
      };
    });
    toast(archive ? '📦 تم أرشفة التلميذ' : '♻️ تم استرجاع التلميذ للأرشيف');
  };

  const handleAddSection = () => {
    if (!secName.trim()) {
      toast('⚠️ يرجى تعبئة اسم الفوج');
      return;
    }
    onChangeState(prev => {
      const sections = [...prev.tafawwuq.sections];
      sections.push({
        id: uid(),
        stage: secStage,
        year: Number(secYear),
        name: secName.trim(),
        subjects: secSubj.trim() ? [secSubj.trim()] : [],
        price: secPrice ? Number(secPrice) : undefined
      });
      return {
        ...prev,
        tafawwuq: { ...prev.tafawwuq, sections }
      };
    });
    setIsSecModalOpen(false);
    setSecName('');
    setSecSubj('');
    setSecPrice('');
    toast('✅ تم إنشاء القسم الجديد');
  };

  const deleteSection = (id: string) => {
    if (!confirm('حذف هذا القسم؟ تلاميذه لن يُحذفوا، بل سيُلغى تصنيفهم فيه فقط.')) return;
    onChangeState(prev => {
      const sections = prev.tafawwuq.sections.filter(s => s.id !== id);
      const students = prev.tafawwuq.students.map(s => ({
        ...s,
        sectionIds: (s.sectionIds || []).filter(x => x !== id)
      }));
      const scheduleSlots = prev.tafawwuq.scheduleSlots.filter(s => s.groupId !== id);
      return {
        ...prev,
        tafawwuq: { ...prev.tafawwuq, sections, students, scheduleSlots }
      };
    });
    toast('🗑️ تم حذف القسم وتحديث بيانات الأقسام الحرة');
  };

  const triggerPulse = (key: string) => {
    setLastPulseKey(key);
    setTimeout(() => {
      setLastPulseKey(null);
    }, 1500);
  };

  // Sessions attendance add/sub
  const addSessionAttendance = (studentId: string, sectionId: string) => {
    const sec = state.tafawwuq.sections.find(s => s.id === sectionId);
    const subj = sec?.subjects?.[0] || '';
    onChangeState(prev => {
      const sessions = [...prev.tafawwuq.sessions];
      sessions.push({
        id: uid(),
        studentId,
        sectionId,
        date: todayDate,
        subject: subj,
        free: false
      });
      return {
        ...prev,
        tafawwuq: { ...prev.tafawwuq, sessions }
      };
    });
    triggerPulse(`${studentId}-${sectionId}`);
    toast('✅ تم تسجيل الحضور (+1 حصة)');
  };

  const subSessionAttendance = (studentId: string, sectionId: string) => {
    onChangeState(prev => {
      const sessions = [...prev.tafawwuq.sessions];
      for (let i = sessions.length - 1; i >= 0; i--) {
        const s = sessions[i];
        if (s.studentId === studentId && s.sectionId === sectionId && !s.free) {
          sessions.splice(i, 1);
          break;
        }
      }
      return {
        ...prev,
        tafawwuq: { ...prev.tafawwuq, sessions }
      };
    });
    triggerPulse(`${studentId}-${sectionId}`);
    toast('↺ تم التراجع عن تسجيل الحصة');
  };

  // Flexible payment modal triggers
  const openPayDialog = (studentId: string, sectionId: string) => {
    const st = state.tafawwuq.students.find(s => s.id === studentId);
    if (!st) return;
    const pk = state.tafawwuq.settings.sessionsPerPackage;
    const price = priceOf(st, sectionId, state.tafawwuq.sections, state.tafawwuq.settings.defaultPrice);
    
    setPayStudentId(studentId);
    setPaySecId(sectionId);
    setPaySessions(String(pk));
    setPayAmount(String(price));
    setIsPayModalOpen(true);
  };

  const handlePayAmountChange = (sessCount: string) => {
    setPaySessions(sessCount);
    if (!payStudentId || !paySecId) return;
    const st = state.tafawwuq.students.find(s => s.id === payStudentId);
    if (!st) return;
    const count = Number(sessCount) || state.tafawwuq.settings.sessionsPerPackage;
    const rate = priceOf(st, paySecId, state.tafawwuq.sections, state.tafawwuq.settings.defaultPrice);
    setPayAmount(String(Math.round(count * (rate / state.tafawwuq.settings.sessionsPerPackage))));
  };

  const confirmPayment = () => {
    if (!payStudentId || !paySecId || !payAmount) return;
    const sessionsCount = Number(paySessions) || state.tafawwuq.settings.sessionsPerPackage;
    const amountVal = Number(payAmount);

    onChangeState(prev => {
      const payments = [...prev.tafawwuq.payments];
      payments.push({
        id: uid(),
        studentId: payStudentId,
        sectionId: paySecId,
        date: todayDate,
        amount: amountVal,
        sessions: sessionsCount
      });
      return {
        ...prev,
        tafawwuq: { ...prev.tafawwuq, payments }
      };
    });

    setLastPulseKey(`${payStudentId}-${paySecId}`);
    setIsPayModalOpen(false);
    toast('✅ تم تسجيل استلام الدفعة');
  };

  // One-click Revenue link with main Hisab state
  const handleTransferToHisab = () => {
    onChangeState(prev => {
      const sentMap = { ...(prev.tafawwuq.settings.sentToHisab || {}) };
      sentMap[sendMonth] = (Number(sentMap[sendMonth]) || 0) + sendAmount;
      
      // Add income or deposits
      const nextTafawwuq = {
        ...prev.tafawwuq,
        settings: {
          ...prev.tafawwuq.settings,
          sentToHisab: sentMap
        }
      };

      let incomeLog = [...prev.incomeLog];
      let vault = { ...prev.vault };
      let bank = { ...prev.bank };

      const noteStr = `💳 دخل دروسي - لشهر ${monthLabel(sendMonth)}`;

      if (sendDest === 'income') {
        incomeLog.push({ amount: sendAmount, note: noteStr, date: todayDate });
      } else if (sendDest === 'vault') {
        vault.balance += sendAmount;
        vault.log = [...vault.log, { id: 'v_' + Date.now(), type: 'deposit', amount: sendAmount, note: noteStr, date: todayDate }];
      } else if (sendDest === 'bank') {
        bank.balance += sendAmount;
        bank.log = [...bank.log, { id: 'b_' + Date.now(), type: 'deposit', amount: sendAmount, note: noteStr, date: todayDate }];
      }

      return {
        ...prev,
        incomeLog,
        vault,
        bank,
        tafawwuq: nextTafawwuq
      };
    });

    setIsSendHisabModalOpen(false);
    toast('💳 تم إرسال الدفعة بنجاح إلى مصروفاتي!');
  };

  const undoSendMonth = (month: string) => {
    onChangeState(prev => {
      const sentMap = { ...(prev.tafawwuq.settings.sentToHisab || {}) };
      delete sentMap[month];
      return {
        ...prev,
        tafawwuq: {
          ...prev.tafawwuq,
          settings: {
            ...prev.tafawwuq.settings,
            sentToHisab: sentMap
          }
        }
      };
    });
    toast('↺ تم التراجع عن إرسال هذا الشهر');
  };

  // Fixed weekly slots
  const saveWeeklySlot = (e: React.FormEvent) => {
    e.preventDefault();
    if (!slotGroupId || !slotTime) {
      toast('⚠️ يرجى تحديد الفوج ووقت البداية');
      return;
    }
    onChangeState(prev => {
      const scheduleSlots = [...prev.tafawwuq.scheduleSlots];
      scheduleSlots.push({
        id: uid(),
        groupId: slotGroupId,
        day: Number(slotDay),
        time: slotTime,
        duration: Number(slotDuration) || 90
      });
      return {
        ...prev,
        tafawwuq: { ...prev.tafawwuq, scheduleSlots }
      };
    });
    setSlotTime('');
    setIsAddSessionModalOpen(false);
    toast('✅ تم حفظ الموعد الأسبوعي');
  };

  const deleteSlot = (id: string) => {
    if (!confirm('حذف هذا الموعد الأسبوعي المتكرر؟')) return;
    onChangeState(prev => {
      const scheduleSlots = prev.tafawwuq.scheduleSlots.filter(s => s.id !== id);
      const scheduleExceptions = prev.tafawwuq.scheduleExceptions.filter(e => e.slotId !== id);
      return {
        ...prev,
        tafawwuq: { ...prev.tafawwuq, scheduleSlots, scheduleExceptions }
      };
    });
    toast('🗑️ تم الحذف');
  };

  // Slot Exceptions (Cancellations/Postponements)
  const cancelOcc = (slotId: string, ds: string) => {
    if (!confirm('إلغاء هذا الموعد لهذا اليوم فقط؟ المواعيد اللاحقة ستبقى كما هي.')) return;
    onChangeState(prev => {
      const scheduleExceptions = [...prev.tafawwuq.scheduleExceptions];
      scheduleExceptions.push({
        id: uid(),
        slotId,
        originalDate: ds,
        type: 'cancelled'
      });
      return {
        ...prev,
        tafawwuq: { ...prev.tafawwuq, scheduleExceptions }
      };
    });
    toast('✅ تم إلغاء حصة اليوم');
  };

  const handleHolidayMassCancellation = () => {
    if (!holStart || !holEnd || holStart > holEnd) {
      toast('❌ يرجى فحص تدوير التواريخ المدخلة');
      return;
    }
    let count = 0;
    onChangeState(prev => {
      const scheduleExceptions = [...prev.tafawwuq.scheduleExceptions];
      let d = new Date(holStart + 'T00:00:00');
      const endD = new Date(holEnd + 'T00:00:00');
      
      while (d <= endD) {
        const ds = d.toISOString().slice(0, 10);
        const dayOccs = occurrencesForDate(ds, prev.tafawwuq.scheduleSlots, prev.tafawwuq.scheduleExceptions, prev.tafawwuq.sections);
        
        dayOccs.filter(o => o.status === 'normal').forEach(o => {
          scheduleExceptions.push({
            id: uid(),
            slotId: o.slot.id,
            originalDate: ds,
            type: 'cancelled'
          });
          count++;
        });
        d.setDate(d.getDate() + 1);
      }

      return {
        ...prev,
        tafawwuq: { ...prev.tafawwuq, scheduleExceptions }
      };
    });

    setIsHolidayModalOpen(false);
    toast(`🏖️ تم إلغاء مسبق لـ ${count} حصة خلال العطلة`);
  };

  const deleteException = (id: string) => {
    onChangeState(prev => ({
      ...prev,
      tafawwuq: {
        ...prev.tafawwuq,
        scheduleExceptions: prev.tafawwuq.scheduleExceptions.filter(e => e.id !== id)
      }
    }));
    toast('↺ تم التراجع عن الاستثناء');
  };

  // Special Sessions CRUD
  const saveSpecialSession = (e: React.FormEvent) => {
    e.preventDefault();
    if (!specStudentId || !specPrice || !specDate) {
      toast('⚠️ يرجى تحديد التلميذ والتاريخ والسعر');
      return;
    }
    onChangeState(prev => {
      const specialSessions = [...prev.tafawwuq.specialSessions];
      specialSessions.push({
        id: uid(),
        studentId: specStudentId,
        date: specDate,
        time: specTime || undefined,
        price: Number(specPrice),
        note: specNote.trim() || undefined,
        done: false
      });
      return {
        ...prev,
        tafawwuq: { ...prev.tafawwuq, specialSessions }
      };
    });
    setSpecPrice('');
    setSpecNote('');
    setIsAddSessionModalOpen(false);
    toast('⭐ تم حفظ الحصة الاستثنائية');
  };

  const completeSpecialSession = (sp: SpecialSession) => {
    onChangeState(prev => {
      // Mark as done
      const specialSessions = prev.tafawwuq.specialSessions.map(x => {
        if (x.id === sp.id) return { ...x, done: true };
        return x;
      });

      // Append payment directly
      const payments = [...prev.tafawwuq.payments];
      payments.push({
        id: uid(),
        studentId: sp.studentId,
        sectionId: null,
        date: todayDate,
        amount: sp.price,
        sessions: 0,
        note: `⭐ حصة خاصة ${sp.note ? `- ${sp.note}` : ''}`
      });

      return {
        ...prev,
        tafawwuq: { ...prev.tafawwuq, specialSessions, payments }
      };
    });
    toast('✅ تم إنهاء الحصة واستلام الدفع');
  };

  const deleteSpecialSession = (id: string) => {
    onChangeState(prev => ({
      ...prev,
      tafawwuq: {
        ...prev.tafawwuq,
        specialSessions: prev.tafawwuq.specialSessions.filter(s => s.id !== id)
      }
    }));
    toast('🗑️ تم الحذف');
  };

  const deleteSessionLog = (id: string) => {
    if (!confirm('حذف تسجيل هذه الحصة؟')) return;
    onChangeState(prev => ({
      ...prev,
      tafawwuq: {
        ...prev.tafawwuq,
        sessions: prev.tafawwuq.sessions.filter(s => s.id !== id)
      }
    }));
    toast('🗑️ تم حذف حصة سجل الحضور');
  };

  return (
    <div className="space-y-4" dir="rtl">
      {/* Tafawwuq Header Switcher */}
      <TabBar
        tabs={[
          { id: 'students', label: '👥 التلاميذ والطلاب' },
          { id: 'attendance', label: '✅ الحضور اليومي' },
          { id: 'due', label: '💰 مستحقات وعائدات' },
          { id: 'schedule', label: '📅 الأقسام والجدول' }
        ]}
        activeTab={activeSubTab}
        onChange={setActiveSubTab}
        className="mb-1 bg-white/5 p-1 rounded-xl"
      />

      {/* Subtab: Students */}
      {activeSubTab === 'students' && (
        <div className="space-y-4">
          <Card>
            <div className="flex items-center justify-between mb-3 border-b border-[var(--brd)] pb-2">
              <span className="text-sm font-black text-[var(--txt)]">🔎 بحث سريع في قائمة التلاميذ</span>
              <button
                onClick={() => setIsStuModalOpen(true)}
                className="px-3 py-1 rounded-lg bg-[var(--acc)]/10 text-[var(--acc)] border border-[var(--acc)]/20 text-xs font-bold cursor-pointer"
              >
                + إضافة تلميذ
              </button>
            </div>
            <div className="relative">
              <input
                type="text"
                placeholder="اكتب اسم التلميذ..."
                value={stuQ}
                onChange={e => setStuQ(e.target.value)}
                className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] pr-9 p-2.5 rounded-xl outline-none"
              />
              <Search size={14} className="absolute right-3.5 top-3.5 text-[var(--mut)]" />
            </div>
          </Card>

          {/* Unclassified list */}
          {unclassifiedSts.filter(filterFn).length > 0 && (
            <Card className="border-r-4 border-r-[var(--acc)]">
              <div className="text-xs font-black text-[var(--txt)] mb-2.5">❓ تلاميذ غير مصنفين في أي فوج ({unclassifiedSts.length})</div>
              <div className="space-y-2.5">
                {unclassifiedSts.filter(filterFn).map(st => (
                  <div key={st.id} className="p-2.5 rounded-xl bg-white/5 border border-[var(--brd)]/5">
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-bold text-[var(--txt)]">{st.name}</span>
                      <select
                        onChange={e => {
                          if (e.target.value) {
                            assignSection(st.id, e.target.value);
                            e.target.value = '';
                          }
                        }}
                        className="bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] font-bold h-8 py-1 px-2 rounded-xl outline-none cursor-pointer"
                      >
                        <option value="">تصنيف للفوج...</option>
                        {state.tafawwuq.sections.map(s => (
                          <option key={s.id} value={s.id}>{secLabel(s)}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* Active pupils list - Sleek Modern Cards */}
          <Card>
            <div className="flex items-center justify-between mb-3 border-b border-[var(--brd)] pb-2.5" dir="rtl">
              <span className="text-xs sm:text-sm font-black text-[var(--txt)]">👥 قائمة التلاميذ ({activeSts.length})</span>
            </div>
            <div className="space-y-2 max-h-[480px] overflow-y-auto no-scrollbar" dir="rtl">
              {activeSts.filter(filterFn).length === 0 ? (
                <div className="text-center text-xs text-[var(--mut)] py-6 font-bold">لا توجد نتائج مطابقة لبحثك.</div>
              ) : (
                activeSts.filter(filterFn).map(st => {
                  const assignedSecs = (st.sectionIds || [])
                    .map(id => state.tafawwuq.sections.find(s => s.id === id))
                    .filter((s): s is Section => !!s);

                  return (
                    <div
                      key={st.id}
                      className="p-2.5 px-3 rounded-2xl bg-[var(--sur2)]/60 border border-[var(--brd)] hover:border-[var(--acc)]/40 transition-all shadow-2xs flex items-center justify-between gap-2"
                      dir="rtl"
                    >
                      {/* Left: Avatar & Name + Assigned Section(s) Under Name */}
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <div
                          className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-black flex-shrink-0 shadow-sm"
                          style={{ backgroundColor: avatarColor(st.name) }}
                        >
                          {st.name.slice(0, 1)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-black text-xs sm:text-sm text-[var(--txt)] truncate">{st.name}</span>
                            {st.phone && <span className="text-[10px] text-[var(--mut)] font-extrabold dir-ltr hidden sm:inline">({st.phone})</span>}
                          </div>

                          {/* UNDER THE NAME: Display assigned section(s) */}
                          <div className="text-[10px] font-bold text-[var(--mut)] mt-0.5 flex flex-wrap items-center gap-1">
                            {assignedSecs.length > 0 ? (
                              assignedSecs.map(sec => (
                                <span
                                  key={sec.id}
                                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-lg bg-[var(--sur)] text-[var(--acc)] border border-[var(--brd)] text-[9px] font-black"
                                >
                                  <span>{secLabel(sec)}</span>
                                  <button
                                    onClick={() => unassignSection(st.id, sec.id)}
                                    className="text-rose-400 hover:text-rose-300 font-bold mr-0.5 cursor-pointer"
                                    title="إلغاء تعيين الفوج"
                                  >
                                    ✕
                                  </button>
                                </span>
                              ))
                            ) : (
                              <span className="text-amber-400/90 text-[10px] font-bold">⚠️ غير مسجل في أي فوج</span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Right Actions: Plus button (+ فوج), Phone, WA, History (سجل), Archive (أرشفة) */}
                      <div className="flex items-center gap-1 flex-shrink-0">
                        {/* Plus Button to add student to a section */}
                        <button
                          onClick={() => {
                            setAssigningStudentId(st.id);
                            setAssignSecId('');
                            setIsAssignModalOpen(true);
                          }}
                          className="w-7 h-7 rounded-xl bg-[var(--acc)]/15 hover:bg-[var(--acc)]/30 border border-[var(--acc)]/30 text-[var(--acc)] flex items-center justify-center font-black cursor-pointer transition-colors shadow-2xs"
                          title="إضافة التلميذ إلى فوج"
                        >
                          <Plus size={15} />
                        </button>

                        {st.phone && (
                          <>
                            <a
                              href={`tel:${st.phone}`}
                              className="w-7 h-7 rounded-xl bg-[var(--blu)]/10 text-[var(--blu)] hover:bg-[var(--blu)]/20 flex items-center justify-center transition-colors"
                              title="اتصال"
                            >
                              <Phone size={13} />
                            </a>
                            <a
                              href={`https://wa.me/${st.phone.replace(/[^0-9]/g, '')}`}
                              target="_blank"
                              rel="noreferrer"
                              className="w-7 h-7 rounded-xl bg-[var(--grn)]/10 text-[var(--grn)] hover:bg-[var(--grn)]/20 flex items-center justify-center transition-colors"
                              title="واتساب"
                            >
                              <MessageSquare size={13} />
                            </a>
                          </>
                        )}

                        {/* Record (سجل) */}
                        <button
                          onClick={() => {
                            setHistStudent(st);
                            setIsHistoryModalOpen(true);
                          }}
                          className="w-7 h-7 rounded-xl text-[var(--mut)] hover:text-[var(--acc)] hover:bg-[var(--sur)] flex items-center justify-center transition-colors cursor-pointer"
                          title="سجل التلميذ"
                        >
                          <FileText size={14} />
                        </button>

                        {/* Archive (أرشفة) */}
                        <button
                          onClick={() => archiveStudent(st.id, true)}
                          className="w-7 h-7 rounded-xl text-[var(--mut)] hover:text-rose-400 hover:bg-rose-500/10 flex items-center justify-center transition-colors cursor-pointer"
                          title="أرشفة التلميذ"
                        >
                          <AlertTriangle size={14} />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </Card>

          {/* Archive pupils */}
          {archivedSts.length > 0 && (
            <Card className="opacity-70 bg-white/5">
              <div className="text-xs font-black text-[var(--txt)] mb-2">🗄️ المؤرشفون والمطالبون سابقاً ({archivedSts.length})</div>
              <div className="space-y-1.5 max-h-[150px] overflow-y-auto no-scrollbar">
                {archivedSts.filter(filterFn).map(st => (
                  <div key={st.id} className="flex justify-between items-center text-xs p-1.5 bg-white/5 rounded-lg">
                    <span>{st.name}</span>
                    <button
                      onClick={() => archiveStudent(st.id, false)}
                      className="px-2 py-0.5 rounded bg-[var(--grn)]/10 text-[var(--grn)] text-[10px] font-bold"
                    >
                      استرجاع
                    </button>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      )}

      {/* Subtab: Attendance */}
      {activeSubTab === 'attendance' && (
        <div className="space-y-4">
          <Card>
            <div className="text-xs sm:text-sm font-black text-[var(--txt)] mb-1">✅ تسجيل الحضور والغياب للدروس</div>
            <div className="text-xs text-[var(--mut)] mb-3 font-bold">
              {todayOcc.length > 0 ? `📅 متاح لديك ${todayOcc.length} حصة مجدولة اليوم في الجدول` : '📅 لا توجد حصص أسبوعية مجدولة اليوم.'}
            </div>

            {/* Class Chips with All Sections Option */}
            <div className="flex gap-1.5 overflow-x-auto pb-2.5 no-scrollbar mb-3 border-b border-[var(--brd)]/40" dir="rtl">
              <button
                onClick={() => {
                  setSelSecId('all');
                  setLastPulseKey(null);
                }}
                className={`flex-shrink-0 px-3.5 py-2 rounded-xl text-xs font-black whitespace-nowrap border transition-all cursor-pointer ${
                  selSecId === 'all' || !selSecId
                    ? 'bg-[var(--acc)] text-[var(--bg)] border-[var(--acc)] shadow-sm scale-[1.02]'
                    : 'bg-[var(--sur2)] border-[var(--brd)] text-[var(--mut)] hover:text-[var(--txt)]'
                }`}
              >
                🌐 جميع الأقسام ({activeSts.length})
              </button>
              {state.tafawwuq.sections.map(s => {
                const count = activeSts.filter(st => (st.sectionIds || []).includes(s.id)).length;
                return (
                  <button
                    key={s.id}
                    onClick={() => {
                      setSelSecId(s.id);
                      setLastPulseKey(null);
                    }}
                    className={`flex-shrink-0 px-3.5 py-2 rounded-xl text-xs font-black whitespace-nowrap border transition-all cursor-pointer ${
                      selSecId === s.id
                        ? 'bg-[var(--acc)] text-[var(--bg)] border-[var(--acc)] shadow-sm scale-[1.02]'
                        : 'bg-[var(--sur2)] border-[var(--brd)] text-[var(--mut)] hover:text-[var(--txt)]'
                    }`}
                  >
                    {secLabel(s)} ({count}) {todayOcc.some(o => o.slot.groupId === s.id) ? '⭐' : ''}
                  </button>
                );
              })}
            </div>

            {/* List students allocated to group */}
            <div className="space-y-2.5" dir="rtl">
              {(() => {
                const filteredSts = activeSts.filter(st => {
                  if (!selSecId || selSecId === 'all') return true;
                  return (st.sectionIds || []).includes(selSecId);
                });

                if (filteredSts.length === 0) {
                  return (
                    <div className="text-center text-xs text-[var(--mut)] py-6 font-bold">
                      لا يوجد تلاميذ مضافون في هذا القسم بعد.
                    </div>
                  );
                }

                return filteredSts.map(st => {
                  const targetSecId = (selSecId && selSecId !== 'all') 
                    ? selSecId 
                    : (st.sectionIds?.[0] || state.tafawwuq.sections[0]?.id || '');

                  const bal = balance(st.id, targetSecId, state.tafawwuq.sessions, state.tafawwuq.payments, state.tafawwuq.settings.sessionsPerPackage);
                  const due = isDue(st.id, targetSecId, state.tafawwuq.sessions, state.tafawwuq.payments, state.tafawwuq.settings.sessionsPerPackage);
                  const credit = creditOf(st.id, targetSecId, state.tafawwuq.sessions, state.tafawwuq.payments, state.tafawwuq.settings.sessionsPerPackage);
                  const isPulse = lastPulseKey === `${st.id}-${targetSecId}`;

                  return (
                    <div
                      key={st.id}
                      className={`flex items-center justify-between p-3 rounded-2xl transition-all duration-300 gap-2 shadow-2xs ${
                        isPulse
                          ? 'bg-emerald-500/25 border-2 border-emerald-400 ring-4 ring-emerald-500/40 scale-[1.02] shadow-xl shadow-emerald-500/30'
                          : due
                          ? 'bg-[var(--sur2)]/60 border border-[var(--brd)] border-r-4 border-r-rose-500 hover:border-[var(--acc)]/40'
                          : 'bg-[var(--sur2)]/60 border border-[var(--brd)] hover:border-[var(--acc)]/40'
                      }`}
                    >
                      {/* Name & Balance status (No section label) */}
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <div
                          className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-black flex-shrink-0 shadow-sm"
                          style={{ backgroundColor: avatarColor(st.name) }}
                        >
                          {st.name.slice(0, 1)}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-black text-xs sm:text-sm text-[var(--txt)] block truncate">{st.name}</span>
                            {isPulse && (
                              <span className="animate-bounce bg-emerald-500 text-slate-950 px-2 py-0.5 rounded-full text-[10px] font-black shadow-md border border-emerald-300">
                                ✨ تم تسجيل الحضور!
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5">
                            {due ? (
                              <span className="inline-block px-2 py-0.5 rounded-md text-[10px] font-black bg-rose-500/15 text-rose-400 border border-rose-500/30">
                                ⚠️ مستحق السداد ({bal}/{state.tafawwuq.settings.sessionsPerPackage})
                              </span>
                            ) : credit > 0 ? (
                              <span className="inline-block px-2 py-0.5 rounded-md text-[10px] font-black bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                                🎁 مدفوع مسبقاً (+{credit})
                              </span>
                            ) : (
                              <span className="text-[10px] font-bold text-[var(--mut)]">
                                الرصيد: <strong className="text-[var(--acc)]">{bal}/{state.tafawwuq.settings.sessionsPerPackage}</strong> حصص
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Practical Action Buttons */}
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        {/* Attendance Registration */}
                        <button
                          onClick={() => addSessionAttendance(st.id, targetSecId)}
                          className="px-3 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 flex items-center gap-1 font-black text-xs cursor-pointer active:scale-95 transition-all shadow-sm"
                          title="تسجيل حضور وحفظ حصة"
                        >
                          <span>✅</span>
                          <span className="hidden sm:inline">حضور</span>
                        </button>

                        {/* Payment */}
                        <button
                          onClick={() => openPayDialog(st.id, targetSecId)}
                          className="px-2.5 py-1.5 rounded-xl bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-500/40 text-indigo-300 flex items-center gap-1 font-black text-xs cursor-pointer active:scale-95 transition-all shadow-sm"
                          title="استلام دفعة سداد"
                        >
                          <span>💳</span>
                          <span className="hidden sm:inline">تسديد</span>
                        </button>

                        {/* Undo Session */}
                        <button
                          onClick={() => subSessionAttendance(st.id, targetSecId)}
                          id={`meta-${st.id}-${targetSecId}`}
                          className="p-1.5 px-2 rounded-xl bg-[var(--sur)] hover:bg-[var(--sur2)] border border-[var(--brd)] text-[var(--mut)] hover:text-rose-400 flex items-center justify-center font-black text-xs cursor-pointer active:scale-95 transition-all"
                          title="تراجع عن تسجيل حصة"
                        >
                          ↺
                        </button>
                      </div>
                    </div>
                  );
                });
              })()}
            </div>
          </Card>

          {/* Last 10 Sessions Logs */}
          {selSecId && (
            <Card>
              <div className="text-xs font-black text-[var(--txt)] mb-2 border-b border-[var(--brd)]/5 pb-1">
                🕘 آخر 10 حصص حضور للفوج المحدّد
              </div>
              <div className="space-y-1.5 max-h-[200px] overflow-y-auto no-scrollbar">
                {state.tafawwuq.sessions.filter(s => s.sectionId === selSecId).length === 0 ? (
                  <div className="text-center text-[10px] text-[var(--mut)] py-4">لا توجد حصص مسجلة بعد لهذا الفوج.</div>
                ) : (
                  state.tafawwuq.sessions
                    .filter(s => s.sectionId === selSecId)
                    .slice(-10)
                    .reverse()
                    .map(s => {
                      const st = state.tafawwuq.students.find(x => x.id === s.studentId);
                      return (
                        <div key={s.id} className="flex justify-between items-center text-[10px] p-2 bg-white/5 rounded-lg">
                          <span className="font-bold">{st ? st.name : '؟'}</span>
                          <div className="flex items-center gap-2">
                            <span className="text-[var(--mut)]">{s.date}</span>
                            <button onClick={() => deleteSessionLog(s.id)} className="text-[var(--red)]/60">
                              <Trash2 size={10} />
                            </button>
                          </div>
                        </div>
                      );
                    })
                )}
              </div>
            </Card>
          )}
        </div>
      )}

      {/* Subtab: Due Dues */}
      {activeSubTab === 'due' && (
        <div className="space-y-4">
          <Card>
            <div className="text-xs font-black text-[var(--txt)] mb-3">💰 خلاصة عائدات ومستحقات التدريس</div>
            <div className="grid grid-cols-2 gap-2 mb-2">
              <div className="bg-white/5 border border-[var(--brd)]/5 rounded-xl p-3 text-center">
                <div className="text-lg font-black text-[var(--acc)]">{totalExpected} دج</div>
                <div className="text-[10px] text-[var(--mut)] mt-1">الدخل المتوقع شهرياً</div>
              </div>
              <div className="bg-white/5 border border-[var(--brd)]/5 rounded-xl p-3 text-center">
                <div className="text-lg font-black text-[var(--grn)]">{collectedThisMonth} دج</div>
                <div className="text-[10px] text-[var(--mut)] mt-1">تم تحصيله هذا الشهر</div>
              </div>
              <div className="bg-white/5 border border-[var(--brd)]/5 rounded-xl p-3 text-center">
                <div className="text-lg font-black text-[var(--red)]">{totalDueAmt} دج</div>
                <div className="text-[10px] text-[var(--mut)] mt-1">مستحقات معلقة بالخارج</div>
              </div>
              <div className="bg-white/5 border border-[var(--brd)]/5 rounded-xl p-3 text-center">
                <div className="text-lg font-black text-[var(--txt)]">
                  {collectRate}% ({paidStudentsSet.size}/{activeSts.length})
                </div>
                <div className="text-[10px] text-[var(--mut)] mt-1">نسبة سداد الطلاب</div>
              </div>
            </div>
          </Card>

          {/* Quick link with main state card */}
          {collectedThisMonth > 0 && (
            <Card className="border-r-4 border-r-[var(--grn)]">
              <div className="text-xs font-black text-[var(--txt)] mb-1">💳 إرسال الأرباح المحصّلة إلى مصروفاتي</div>
              <div className="text-[10px] text-[var(--mut)] mb-2.5 leading-relaxed">
                تم استلام مبالغ الحصص بقيمة <span className="font-bold text-[var(--grn)]">{collectedThisMonth} دج</span> هذا الشهر. يمكنك بضغطة واحدة نقلها مباشرة كمداخيل في حاسبتك اليومية.
              </div>
              <button
                onClick={() => {
                  const sentMap = state.tafawwuq.settings.sentToHisab || {};
                  const alreadySent = Number(sentMap[currentMonth]) || 0;
                  const sendable = Math.max(0, collectedThisMonth - alreadySent);
                  if (sendable <= 0) {
                    toast('💡 تم تحويل كامل مدفوعات هذا الشهر مسبقاً');
                    return;
                  }
                  setSendMonth(currentMonth);
                  setSendAmount(sendable);
                  setIsSendHisabModalOpen(true);
                }}
                className="w-full py-2 bg-[var(--grn)]/10 text-[var(--grn)] border border-[var(--grn)]/20 text-xs font-bold rounded-xl cursor-pointer"
              >
                تحويل المداخيل إلى حساب
              </button>

              {/* Undo action */}
              {Number(state.tafawwuq.settings.sentToHisab?.[currentMonth]) > 0 && (
                <button
                  onClick={() => undoSendMonth(currentMonth)}
                  className="w-full py-1 text-[var(--mut)] text-[9px] hover:underline mt-2"
                >
                  ↺ تراجع عن عمليات الإرسال الحالية لشهر {monthLabel(currentMonth)}
                </button>
              )}
            </Card>
          )}

          {/* Expected Revenues by Groups */}
          <Card>
            <div className="text-xs font-black text-[var(--txt)] mb-2">📊 الدخل المتوقع حسب الأفواج</div>
            <div className="space-y-1.5 max-h-[220px] overflow-y-auto no-scrollbar">
              {state.tafawwuq.sections.length === 0 ? (
                <div className="text-center text-[10px] text-[var(--mut)] py-4">لم تنشئ أي فئة بعد.</div>
              ) : (
                state.tafawwuq.sections.map(sec => {
                  const count = activeSts.filter(s => (s.sectionIds || []).includes(sec.id)).length;
                  const price = sec.price || state.tafawwuq.settings.defaultPrice;
                  return (
                    <div key={sec.id} className="flex justify-between items-center text-[10px] p-2 bg-white/5 rounded-lg">
                      <div>
                        <div className="font-bold">{secLabel(sec)}</div>
                        <div className="text-[9px] text-[var(--mut)] mt-0.5">{count} تلميذ × {price} دج</div>
                      </div>
                      <span className="font-black text-[var(--acc)]">{count * price} دج</span>
                    </div>
                  );
                })
              )}
            </div>
          </Card>

          {/* Outstanding Dues Detail */}
          <Card>
            <div className="text-xs font-black text-[var(--txt)] mb-2 border-b border-[var(--brd)]/5 pb-1">
              ⚠️ تفاصيل المستحقات المعلقة للطلاب ({duePairs.length})
            </div>
            <div className="space-y-2.5 max-h-[350px] overflow-y-auto no-scrollbar">
              {duePairs.length === 0 ? (
                <div className="text-center text-xs text-[var(--mut)] py-4">لا توجد ديون خارجية معلقة حالياً! 🎉</div>
              ) : (
                duePairs.map(({ st, sec }, idx) => {
                  const bal = balance(st.id, sec.id, state.tafawwuq.sessions, state.tafawwuq.payments, state.tafawwuq.settings.sessionsPerPackage);
                  const amt = dueAmount(st, sec.id, state.tafawwuq.sessions, state.tafawwuq.payments, state.tafawwuq.settings.sessionsPerPackage, state.tafawwuq.sections, state.tafawwuq.settings.defaultPrice);
                  return (
                    <div key={idx} className="p-2.5 rounded-xl bg-white/5 border border-[var(--brd)]/5">
                      <div className="flex justify-between items-start mb-1.5">
                        <div>
                          <div className="text-xs font-bold text-[var(--txt)]">{st.name}</div>
                          <div className="text-[9px] text-[var(--mut)] mt-0.5">{secLabel(sec)}</div>
                          <div className="text-[9px] text-[var(--mut)] mt-0.5">رصيد الحصص: {bal}/{state.tafawwuq.settings.sessionsPerPackage}</div>
                        </div>

                        <div className="text-right">
                          <span className="text-xs font-black text-[var(--red)]">{amt} دج</span>
                        </div>
                      </div>

                      <div className="flex justify-end gap-2 border-t border-[var(--brd)]/5 pt-2 mt-1.5">
                        {st.phone && (
                          <a
                            href={`https://wa.me/${st.phone.replace(/[^0-9]/g, '')}`}
                            target="_blank"
                            rel="noreferrer"
                            className="px-2 py-0.5 rounded bg-[var(--grn)]/10 text-[var(--grn)] text-[10px] font-bold"
                          >
                            تنبيه واتساب
                          </a>
                        )}
                        <button
                          onClick={() => openPayDialog(st.id, sec.id)}
                          className="px-2.5 py-0.5 rounded bg-[var(--acc)]/10 text-[var(--acc)] text-[10px] font-bold"
                        >
                          سداد الدفعة
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </Card>

          {/* Payments log */}
          <Card>
            <div className="flex items-center justify-between mb-3 border-b border-[var(--brd)]/5 pb-1">
              <span className="text-xs font-black text-[var(--txt)]">🧾 سجل كل المستندات والمقبوضات</span>
              <select
                value={payLogMonth}
                onChange={e => setPayLogMonth(e.target.value)}
                className="bg-[var(--sur2)] border border-[var(--brd)] text-[10px] text-[var(--txt)] p-1 rounded-lg outline-none"
              >
                {monthOptions(state.tafawwuq.sessions, state.tafawwuq.payments).map(m => (
                  <option key={m} value={m}>{monthLabel(m)}</option>
                ))}
              </select>
            </div>

            <div className="space-y-2 max-h-[300px] overflow-y-auto no-scrollbar">
              {state.tafawwuq.payments.filter(p => p.date && p.date.startsWith(payLogMonth)).length === 0 ? (
                <div className="text-center text-[10px] text-[var(--mut)] py-4">لا توجد عمليات مقبوضات هذا الشهر.</div>
              ) : (
                state.tafawwuq.payments
                  .filter(p => p.date && p.date.startsWith(payLogMonth))
                  .slice()
                  .reverse()
                  .map(p => {
                    const st = state.tafawwuq.students.find(x => x.id === p.studentId);
                    const sec = state.tafawwuq.sections.find(x => x.id === p.sectionId);
                    return (
                      <div key={p.id} className="flex justify-between items-center text-[10px] p-2 bg-white/5 rounded-lg">
                        <div>
                          <div className="font-bold">
                            {st ? st.name : '؟'} <Badge type="ok">+{p.amount} دج</Badge>
                          </div>
                          <div className="text-[9px] text-[var(--mut)] mt-0.5">
                            {p.date} · {sec ? secLabel(sec) : p.note || 'وارد مقبوضات'}
                          </div>
                        </div>

                        <button
                          onClick={() => {
                            // print receipt
                            const w = window.open('', '_blank');
                            if (w) {
                              w.document.write(`<html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>إيصال دفع</title></head>
                                <body style="font-family:Tajawal,Arial;padding:30px;max-width:400px;margin:auto;border:2px solid #c9a86a;border-radius:10px;text-align:right;">
                                  <h2 style="text-align:center;color:#173A5E">إيصال دفع — التفوق</h2>
                                  <hr>
                                  <p><b>التلميذ:</b> ${st ? st.name : '؟'}</p>
                                  <p><b>التاريخ:</b> ${p.date}</p>
                                  <p><b>عدد الحصص:</b> ${p.sessions || 4}</p>
                                  <p><b>المبلغ:</b> ${p.amount} دج</p>
                                  <hr>
                                  <p style="text-align:center;color:#888;font-size:12px">شكراً لثقتكم</p>
                                </body></html>`);
                              w.document.close();
                            }
                          }}
                          className="px-2 py-0.5 rounded bg-white/5 text-[var(--mut)]"
                        >
                          إيصال 🖨️
                        </button>
                      </div>
                    );
                  })
              )}
            </div>
          </Card>
        </div>
      )}

      {/* Subtab: Schedule */}
      {activeSubTab === 'schedule' && (
        <div className="space-y-4">
          <div className="flex gap-1.5 mb-2">
            <button
              onClick={() => setSchedSub('sections')}
              className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all border ${
                schedSub === 'sections'
                  ? 'bg-gradient-to-r from-[var(--acc2)] to-[var(--acc)] text-[#12151c] border-[var(--acc)]'
                  : 'bg-white/5 border-[var(--brd)]/10 text-[var(--mut)]'
              }`}
            >
              🏷️ الأفواج والأقسام
            </button>
            <button
              onClick={() => setSchedSub('add')}
              className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all border ${
                schedSub === 'add'
                  ? 'bg-gradient-to-r from-[var(--acc2)] to-[var(--acc)] text-[#12151c] border-[var(--acc)]'
                  : 'bg-white/5 border-[var(--brd)]/10 text-[var(--mut)]'
              }`}
            >
              ➕ جدولة وتعديل الجدول
            </button>
          </div>

          {/* Subview: sections list */}
          {schedSub === 'sections' && (
            <Card>
              <div className="flex items-center justify-between mb-3 border-b border-[var(--brd)] pb-2">
                <span className="text-xs font-black text-[var(--txt)]">📋 الأفواج والأقسام الدراسية ({state.tafawwuq.sections.length})</span>
                <button
                  onClick={() => setIsSecModalOpen(true)}
                  className="px-3 py-1 rounded-lg bg-[var(--acc)]/10 text-[var(--acc)] border border-[var(--acc)]/20 text-xs font-bold cursor-pointer"
                >
                  + إضافة فوج
                </button>
              </div>

              <div className="space-y-2.5 max-h-[350px] overflow-y-auto no-scrollbar">
                {state.tafawwuq.sections.length === 0 ? (
                  <div className="text-center text-xs text-[var(--mut)] py-4">لا توجد أقسام مسجلة. اضغط + لإضافة فوجك الأول.</div>
                ) : (
                  state.tafawwuq.sections.map(sec => {
                    const count = activeSts.filter(s => (s.sectionIds || []).includes(sec.id)).length;
                    const price = sec.price || state.tafawwuq.settings.defaultPrice;
                    return (
                      <div key={sec.id} className="p-2.5 rounded-xl bg-white/5 border border-[var(--brd)]/5">
                        <div className="flex justify-between items-center mb-1">
                          <span className="text-xs font-bold text-[var(--txt)]">
                            {secLabel(sec)} <span className="text-[10px] text-[var(--mut)]">({sec.stage})</span>
                          </span>
                          <button onClick={() => deleteSection(sec.id)} className="text-[var(--red)]/60 hover:text-[var(--red)] p-1">
                            <Trash2 size={12} />
                          </button>
                        </div>
                        <div className="text-[9px] text-[var(--mut)] leading-relaxed">
                          سعر باقة {state.tafawwuq.settings.sessionsPerPackage} حصص: <span className="font-bold text-[var(--txt)]">{price} دج</span> · المقيدون: <span className="font-bold text-[var(--txt)]">{count} تلميذ</span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </Card>
          )}

          {/* Subview: slots & exceptions */}
          {schedSub === 'add' && (
            <div className="space-y-4">
              {/* Trigger Add Session Banner */}
              <div className="p-3.5 rounded-2xl bg-gradient-to-r from-[var(--acc)]/15 to-[var(--acc2)]/10 border border-[var(--acc)]/30 flex items-center justify-between gap-3 shadow-2xs">
                <div>
                  <div className="text-xs font-black text-[var(--txt)]">➕ إضافة حصة جديدة للجدول</div>
                  <div className="text-[10px] text-[var(--mut)] mt-0.5">يمكنك إضافة حصة أسبوعية دائمة أو حصة خاصة استثنائية</div>
                </div>
                <button
                  onClick={() => setIsAddSessionModalOpen(true)}
                  className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-[var(--acc2)] to-[var(--acc)] text-[#12151c] text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-sm hover:scale-105 active:scale-95 transition-all flex-shrink-0"
                >
                  <Plus size={16} />
                  <span>إضافة حصة</span>
                </button>
              </div>

              {/* Weekly Slots Display */}
              <Card>
                <div className="flex items-center justify-between mb-2 border-b border-[var(--brd)]/5 pb-1">
                  <span className="text-xs font-black text-[var(--txt)]">📅 الجدول الأسبوعي الحالي</span>
                  <button
                    onClick={() => {
                      setSessionType('weekly');
                      setIsAddSessionModalOpen(true);
                    }}
                    className="text-[10px] font-bold text-[var(--acc)] hover:underline flex items-center gap-0.5 cursor-pointer"
                  >
                    <Plus size={12} />
                    <span>موعد جديد</span>
                  </button>
                </div>
                <div className="space-y-3">
                  {DAYS.map((day, idx) => {
                    const slots = state.tafawwuq.scheduleSlots.filter(s => s.day === idx).sort((a, b) => a.time.localeCompare(b.time));
                    if (slots.length === 0) return null;
                    return (
                      <div key={idx} className="space-y-1.5">
                        <div className="text-[10px] font-bold text-[var(--acc)]">{day}</div>
                        <div className="space-y-1">
                          {slots.map(s => {
                            const sec = state.tafawwuq.sections.find(x => x.id === s.groupId);
                            return (
                              <div key={s.id} className="flex justify-between items-center text-[10px] p-2 bg-white/5 rounded-lg border border-[var(--brd)]/5">
                                <span>
                                  {s.time} <span className="text-[var(--mut)]">({s.duration} دقيقة)</span> — {secLabel(sec)}
                                </span>
                                <button onClick={() => deleteSlot(s.id)} className="text-[var(--red)]/60 hover:text-[var(--red)]">
                                  <Trash2 size={10} />
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                  {state.tafawwuq.scheduleSlots.length === 0 && (
                    <div className="text-center text-xs text-[var(--mut)] py-4">لم تضف أي موعد أسبوعي بعد.</div>
                  )}
                </div>
              </Card>

              {/* Upcoming Special Sessions */}
              <Card>
                <div className="flex items-center justify-between mb-2 border-b border-[var(--brd)]/5 pb-1">
                  <span className="text-xs font-black text-[var(--txt)]">⭐ الحصص الخاصة القادمة</span>
                  <button
                    onClick={() => {
                      setSessionType('special');
                      setIsAddSessionModalOpen(true);
                    }}
                    className="text-[10px] font-bold text-[var(--pur)] hover:underline flex items-center gap-0.5 cursor-pointer"
                  >
                    <Plus size={12} />
                    <span>حصة خاصة جديدة</span>
                  </button>
                </div>
                <div className="space-y-2 max-h-[220px] overflow-y-auto no-scrollbar">
                  {state.tafawwuq.specialSessions.filter(s => !s.done).length === 0 ? (
                    <div className="text-center text-[10px] text-[var(--mut)] py-4">لا توجد حصص خاصة مجدولة حالياً.</div>
                  ) : (
                    state.tafawwuq.specialSessions
                      .filter(s => !s.done)
                      .sort((a, b) => a.date.localeCompare(b.date))
                      .map(sp => {
                        const st = state.tafawwuq.students.find(x => x.id === sp.studentId);
                        return (
                          <div key={sp.id} className="p-2.5 rounded-xl bg-white/5 border border-[var(--brd)]/5">
                            <div className="flex justify-between items-start mb-2">
                              <div>
                                <div className="text-xs font-bold text-[var(--txt)]">{st ? st.name : '؟'}</div>
                                <div className="text-[9px] text-[var(--mut)] mt-0.5">
                                  📅 {sp.date} {sp.time ? `· ${sp.time}` : ''}
                                </div>
                                {sp.note && <div className="text-[9px] text-[var(--acc)] mt-0.5">💡 {sp.note}</div>}
                              </div>
                              <span className="text-xs font-black text-[var(--pur)]">{sp.price} دج</span>
                            </div>

                            <div className="flex justify-end gap-2 border-t border-[var(--brd)]/5 pt-2 mt-1.5">
                              <button
                                onClick={() => completeSpecialSession(sp)}
                                className="px-2.5 py-0.5 bg-[var(--grn)]/10 text-[var(--grn)] text-[9px] font-bold rounded"
                              >
                                ✅ تمت ودُفعت
                              </button>
                              <button onClick={() => deleteSpecialSession(sp.id)} className="text-[var(--red)]/60">
                                <Trash2 size={12} />
                              </button>
                            </div>
                          </div>
                        );
                      })
                  )}
                </div>
              </Card>

              {/* Holiday mass cancellations */}
              <Card>
                <div className="text-xs font-black text-[var(--txt)] mb-1">🏖️ تعطيل الجدول لظرف عام (عطلة جماعية)</div>
                <p className="text-[9px] text-[var(--mut)] mb-2.5 leading-relaxed">
                  يمكنك إلغاء جميع الحصص المدرجة خلال فترة زمنية دفعة واحدة، لتجنب إلغاء كل حصة بشكل مستقل.
                </p>
                <button
                  onClick={() => setIsHolidayModalOpen(true)}
                  className="w-full py-2 bg-purple-500/10 text-[var(--pur)] border border-purple-500/20 text-xs font-bold rounded-xl cursor-pointer"
                >
                  🏖️ تسجيل فترة عطلة جماعية
                </button>
              </Card>

              {/* Exceptions list */}
              <Card>
                <div className="text-xs font-black text-[var(--txt)] mb-2 border-b border-[var(--brd)]/5 pb-1">🏖️ الاستثناءات والتعطيلات المسجلة قريباً</div>
                <div className="space-y-2 max-h-[180px] overflow-y-auto no-scrollbar">
                  {state.tafawwuq.scheduleExceptions.filter(e => (e.newDate || e.originalDate) >= todayDate).length === 0 ? (
                    <div className="text-center text-[10px] text-[var(--mut)] py-4">لا توجد استثناءات مضافة قريباً.</div>
                  ) : (
                    state.tafawwuq.scheduleExceptions
                      .filter(e => (e.newDate || e.originalDate) >= todayDate)
                      .map(ex => {
                        const slot = state.tafawwuq.scheduleSlots.find(s => s.id === ex.slotId);
                        const sec = slot ? state.tafawwuq.sections.find(x => x.id === slot.groupId) : null;
                        return (
                          <div key={ex.id} className="flex justify-between items-center text-[10px] p-2 bg-white/5 rounded-lg border border-[var(--brd)]/5">
                            <div>
                              <span className="font-bold">{sec ? secLabel(sec) : 'فوج ملغي'}</span>
                              <span className="text-[var(--mut)] mr-1.5">
                                {ex.type === 'cancelled' ? '(ملغاة)' : '(مؤجلة)'}
                              </span>
                              <div className="text-[9px] text-[var(--mut)] mt-0.5">التاريخ الأصلي: {ex.originalDate}</div>
                            </div>

                            <button onClick={() => deleteException(ex.id)} className="text-[var(--red)]/60">
                              🗑
                            </button>
                          </div>
                        );
                      })
                  )}
                </div>
              </Card>

              {/* Full historical log list of session slots */}
              <Card>
                <div className="flex items-center justify-between mb-3 border-b border-[var(--brd)]/5 pb-1">
                  <span className="text-xs font-black text-[var(--txt)]">🕘 الأرشيف وسجل كافة الحصص</span>
                  <select
                    value={sessLogMonth}
                    onChange={e => setSessLogMonth(e.target.value)}
                    className="bg-[var(--sur2)] border border-[var(--brd)] text-[10px] text-[var(--txt)] p-1 rounded-lg outline-none"
                  >
                    {monthOptions(state.tafawwuq.sessions, state.tafawwuq.payments).map(m => (
                      <option key={m} value={m}>{monthLabel(m)}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5 max-h-[300px] overflow-y-auto no-scrollbar">
                  {state.tafawwuq.sessions.filter(s => s.date && s.date.startsWith(sessLogMonth)).length === 0 ? (
                    <div className="text-center text-[10px] text-[var(--mut)] py-4">لا توجد حصص مسجلة في هذا الشهر.</div>
                  ) : (
                    state.tafawwuq.sessions
                      .filter(s => s.date && s.date.startsWith(sessLogMonth))
                      .slice()
                      .reverse()
                      .map(s => {
                        const st = state.tafawwuq.students.find(x => x.id === s.studentId);
                        const sec = state.tafawwuq.sections.find(x => x.id === s.sectionId);
                        return (
                          <div key={s.id} className="flex justify-between items-center text-[10px] p-2 bg-white/5 rounded-lg border border-[var(--brd)]/5">
                            <div>
                              <div className="font-bold">
                                {st ? st.name : '؟'} {s.free && <span className="text-[var(--mut)] text-[9px]">(مجاني)</span>}
                              </div>
                              <div className="text-[9px] text-[var(--mut)] mt-0.5">
                                {s.date} {sec ? `· ${secLabel(sec)}` : ''}
                              </div>
                            </div>

                            <button onClick={() => deleteSessionLog(s.id)} className="text-[var(--red)]/60 hover:text-[var(--red)]">
                              🗑
                            </button>
                          </div>
                        );
                      })
                  )}
                </div>
              </Card>
            </div>
          )}

          {/* Floating FAB for schedule tab */}
          <button
            onClick={() => setIsAddSessionModalOpen(true)}
            className="fixed bottom-20 left-6 sm:left-10 z-40 bg-gradient-to-r from-[var(--acc2)] to-[var(--acc)] text-[#12151c] p-3.5 px-4 rounded-full shadow-2xl hover:scale-105 active:scale-95 transition-all font-black flex items-center gap-2 cursor-pointer border border-amber-300/40"
            title="إضافة حصة جديدة"
          >
            <Plus size={20} />
            <span className="text-xs font-black hidden sm:inline">إضافة حصة</span>
          </button>
        </div>
      )}

      {/* Pupil Creator Modal */}
      <Modal isOpen={isStuModalOpen} onClose={() => setIsStuModalOpen(false)} title="👤 إضافة تلميذ جديد">
        <div className="space-y-3">
          <div>
            <label className="text-xs text-[var(--mut)] mb-1 block">اسم التلميذ الكامل</label>
            <input
              type="text"
              placeholder="مثال: يوسف أحمد"
              value={stuName}
              onChange={e => setStuName(e.target.value)}
              className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] h-9 py-2 px-3 rounded-xl outline-none"
            />
          </div>
          <div>
            <label className="text-xs text-[var(--mut)] mb-1 block">رقم هاتف ولي الأمر (اختياري)</label>
            <input
              type="text"
              placeholder="مثال: 0555123456"
              value={stuPhone}
              onChange={e => setStuPhone(e.target.value)}
              className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] h-9 py-2 px-3 rounded-xl outline-none"
            />
          </div>
          <div>
            <label className="text-xs text-[var(--mut)] mb-1 block">الفوج / القسم التعليمي (اختياري)</label>
            <select
              value={stuSecId}
              onChange={e => setStuSecId(e.target.value)}
              className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] font-bold h-9 py-2 px-3 rounded-xl outline-none cursor-pointer"
            >
              <option value="">-- اختَر الفوج مباشرة --</option>
              {state.tafawwuq.sections.map(s => (
                <option key={s.id} value={s.id}>
                  {secLabel(s)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-[var(--mut)] mb-1 block">سعر خاص بالتلميذ للباقة (اختياري)</label>
            <input
              type="number"
              placeholder="اتركه فارغاً لاعتماد سعر الفوج"
              value={stuPrice}
              onChange={e => setStuPrice(e.target.value)}
              className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] h-9 py-2 px-3 rounded-xl outline-none"
            />
          </div>
          <button
            onClick={handleAddStudent}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-[var(--acc2)] to-[var(--acc)] text-[#12151c] text-xs font-bold cursor-pointer"
          >
            ➕ تسجيل التلميذ الجديد
          </button>
        </div>
      </Modal>

      {/* Section/Group Creator Modal */}
      <Modal isOpen={isSecModalOpen} onClose={() => setIsSecModalOpen(false)} title="➕ إضافة فوج دراسي جديد">
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs text-[var(--mut)] mb-1 block">الطور التعليمي</label>
              <select
                value={secStage}
                onChange={e => setSecStage(e.target.value)}
                className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] h-9 py-2 px-3 rounded-xl outline-none cursor-pointer"
              >
                <option value="ابتدائي">ابتدائي</option>
                <option value="متوسط">متوسط</option>
                <option value="ثانوي">ثانوي</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-[var(--mut)] mb-1 block">السنة الدراسية</label>
              <select
                value={secYear}
                onChange={e => setSecYear(e.target.value)}
                className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] h-9 py-2 px-3 rounded-xl outline-none cursor-pointer"
              >
                <option value="1">السنة الأولى</option>
                <option value="2">السنة الثانية</option>
                <option value="3">السنة الثالثة</option>
                <option value="4">السنة الرابعة</option>
                <option value="5">السنة الخامسة</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs text-[var(--mut)] mb-1 block">اسم الفوج</label>
              <input
                type="text"
                placeholder="مثال: الفوج أ"
                value={secName}
                onChange={e => setSecName(e.target.value)}
                className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] h-9 py-2 px-3 rounded-xl outline-none"
              />
            </div>
            <div>
              <label className="text-xs text-[var(--mut)] mb-1 block">المادة المخصصة</label>
              <input
                type="text"
                placeholder="مثال: رياضيات"
                value={secSubj}
                onChange={e => setSecSubj(e.target.value)}
                className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] h-9 py-2 px-3 rounded-xl outline-none"
              />
            </div>
          </div>

          <div>
            <label className="text-xs text-[var(--mut)] mb-1 block">سعر باقة {state.tafawwuq.settings.sessionsPerPackage} حصص (دج)</label>
            <input
              type="number"
              placeholder={`الافتراضي: ${state.tafawwuq.settings.defaultPrice}`}
              value={secPrice}
              onChange={e => setSecPrice(e.target.value)}
              className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] h-9 py-2 px-3 rounded-xl outline-none"
            />
          </div>

          <button
            onClick={handleAddSection}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-[var(--acc2)] to-[var(--acc)] text-[#12151c] text-xs font-bold cursor-pointer"
          >
            ➕ إنشاء الفوج
          </button>
        </div>
      </Modal>

      {/* Flexible pay modal */}
      <Modal isOpen={isPayModalOpen} onClose={() => setIsPayModalOpen(false)} title="💳 تسجيل دفعة مالية">
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs text-[var(--mut)] mb-1 block">عدد الحصص المدفوعة</label>
              <input
                type="number"
                value={paySessions}
                onChange={e => handlePayAmountChange(e.target.value)}
                className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] h-9 py-2 px-3 rounded-xl outline-none"
              />
            </div>
            <div>
              <label className="text-xs text-[var(--mut)] mb-1 block">المبلغ المدفوع (دج)</label>
              <input
                type="number"
                value={payAmount}
                onChange={e => setPayAmount(e.target.value)}
                className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] h-9 py-2 px-3 rounded-xl outline-none"
              />
            </div>
          </div>
          <button
            onClick={confirmPayment}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-[var(--acc2)] to-[var(--acc)] text-[#12151c] text-xs font-bold cursor-pointer"
          >
            💳 تسجيل الدفعة واستلام السند
          </button>
        </div>
      </Modal>

      {/* Student Personal History Modal */}
      <Modal isOpen={isHistoryModalOpen} onClose={() => setIsHistoryModalOpen(false)} title={histStudent ? `📋 كارت وحصيلة ${histStudent.name}` : ''}>
        {histStudent && (
          <div className="space-y-4">
            <div className="text-xs text-[var(--mut)] flex items-center gap-1.5 p-2 rounded-xl bg-white/5 leading-relaxed">
              <span>👤 المقيد: {histStudent.name}</span>
              {histStudent.phone && <span>· 📞 ولي الأمر: {histStudent.phone}</span>}
              {histStudent.customPrice && <span>· السعر الخاص: {histStudent.customPrice} دج</span>}
            </div>

            {/* List allocated classes */}
            <div className="space-y-1.5 pt-2 border-t border-[var(--brd)]/5">
              <div className="text-xs font-bold text-[var(--txt)] mb-1">🏷️ الأفواج المنتسب إليها</div>
              {histStudent.sectionIds?.map(secId => {
                const sec = state.tafawwuq.sections.find(s => s.id === secId);
                const bal = balance(histStudent.id, secId, state.tafawwuq.sessions, state.tafawwuq.payments, state.tafawwuq.settings.sessionsPerPackage);
                return (
                  <div key={secId} className="flex justify-between items-center text-[10px] p-2 bg-white/5 rounded-lg">
                    <span>{sec ? secLabel(sec) : 'فوج محذوف'}</span>
                    <span className="font-bold">رصيد الحصص المتبقي: {bal}</span>
                  </div>
                );
              })}
            </div>

            {/* Student Sessions List */}
            <div className="space-y-1.5 pt-2 border-t border-[var(--brd)]/5">
              <div className="text-xs font-bold text-[var(--txt)] mb-1">🕘 تاريخ الحضور المسجل</div>
              <div className="space-y-1 max-h-[120px] overflow-y-auto no-scrollbar">
                {state.tafawwuq.sessions.filter(s => s.studentId === histStudent.id).length === 0 ? (
                  <div className="text-center text-[9px] text-[var(--mut)] py-2">لا توجد حصص مسجلة.</div>
                ) : (
                  state.tafawwuq.sessions
                    .filter(s => s.studentId === histStudent.id)
                    .slice()
                    .reverse()
                    .map(s => {
                      const sec = state.tafawwuq.sections.find(x => x.id === s.sectionId);
                      return (
                        <div key={s.id} className="text-[9px] text-[var(--mut)] p-1 bg-white/5 rounded">
                          📅 {s.date} {sec ? `· ${secLabel(sec)}` : ''}
                        </div>
                      );
                    })
                )}
              </div>
            </div>

            {/* Student Payments List */}
            <div className="space-y-1.5 pt-2 border-t border-[var(--brd)]/5">
              <div className="text-xs font-bold text-[var(--txt)] mb-1">🧾 تاريخ السندات والمدفوعات</div>
              <div className="space-y-1 max-h-[120px] overflow-y-auto no-scrollbar">
                {state.tafawwuq.payments.filter(p => p.studentId === histStudent.id).length === 0 ? (
                  <div className="text-center text-[9px] text-[var(--mut)] py-2">لا توجد مدفوعات مسجلة.</div>
                ) : (
                  state.tafawwuq.payments
                    .filter(p => p.studentId === histStudent.id)
                    .slice()
                    .reverse()
                    .map(p => {
                      const sec = state.tafawwuq.sections.find(x => x.id === p.sectionId);
                      return (
                        <div key={p.id} className="flex justify-between items-center text-[9px] p-1.5 bg-white/5 rounded">
                          <span>+{p.amount} دج ({p.sessions} حصص)</span>
                          <span className="text-[var(--mut)]">📅 {p.date} {sec ? `· ${secLabel(sec)}` : ''}</span>
                        </div>
                      );
                    })
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Holiday Mass Cancellation Modal */}
      <Modal isOpen={isHolidayModalOpen} onClose={() => setIsHolidayModalOpen(false)} title="🏖️ تعطيل الجدول لظرف عطلة">
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs text-[var(--mut)] mb-1 block">من تاريخ</label>
              <input
                type="date"
                value={holStart}
                onChange={e => setHolStart(e.target.value)}
                className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] p-1.5 rounded-xl outline-none"
              />
            </div>
            <div>
              <label className="text-xs text-[var(--mut)] mb-1 block">إلى تاريخ</label>
              <input
                type="date"
                value={holEnd}
                onChange={e => setHolEnd(e.target.value)}
                className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] p-1.5 rounded-xl outline-none"
              />
            </div>
          </div>

          <button
            onClick={handleHolidayMassCancellation}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-purple-400 to-[var(--pur)] text-[#12151c] text-xs font-bold cursor-pointer"
          >
            🏖️ إلغاء كافة الحصص المدرجة
          </button>
        </div>
      </Modal>

      {/* Send revenues to Hisab Modal */}
      <Modal isOpen={isSendHisabModalOpen} onClose={() => setIsSendHisabModalOpen(false)} title="💳 تحويل المداخيل إلى حساب">
        <div className="space-y-3">
          <div className="text-xs text-[var(--mut)] p-2 rounded-xl bg-white/5 text-center leading-relaxed">
            سيتم تحويل مبلغ <span className="font-bold text-[var(--grn)]">{sendAmount} دج</span> الخاص بدخل التدريس لشهر {monthLabel(sendMonth)}.
          </div>
          <div>
            <label className="text-xs text-[var(--mut)] mb-1.5 block">الوجهة المالية داخل تطبيق حساب</label>
            <select
              value={sendDest}
              onChange={e => setSendDest(e.target.value as any)}
              className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] h-9 py-2 px-3 rounded-xl outline-none cursor-pointer"
            >
              <option value="income">💵 المداخيل الحالية (مصروف الشهور)</option>
              <option value="vault">🔒 الخزانة (ادخار آمن)</option>
              <option value="bank">🏦 الحساب البنكي (محافظ رقمية)</option>
              <option value="other">🗂️ مكان آخر خارج التطبيق (بلا أثر مالي)</option>
            </select>
          </div>

          <button
            onClick={handleTransferToHisab}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-[var(--acc2)] to-[var(--acc)] text-[#12151c] text-xs font-bold cursor-pointer"
          >
            ✅ تأكيد تحويل الأرباح
          </button>
        </div>
      </Modal>

      {/* Assign Student to Section Modal */}
      <Modal
        isOpen={isAssignModalOpen}
        onClose={() => setIsAssignModalOpen(false)}
        title={currentAssigningStudent ? `➕ تسجيل التلميذ: ${currentAssigningStudent.name}` : '➕ إضافة إلى فوج'}
      >
        <div className="space-y-4" dir="rtl">
          <div>
            <label className="text-xs text-[var(--mut)] mb-1.5 block">اختر الفوج المراد إضافة التلميذ إليه</label>
            <select
              value={assignSecId}
              onChange={e => setAssignSecId(e.target.value)}
              className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] font-bold h-9 py-2 px-3 rounded-xl outline-none cursor-pointer"
            >
              <option value="">اختر الفوج...</option>
              {currentAssigningStudent &&
                state.tafawwuq.sections
                  .filter(x => !(currentAssigningStudent.sectionIds || []).includes(x.id))
                  .map(s => (
                    <option key={s.id} value={s.id}>
                      {secLabel(s)} ({s.stage || 'عام'})
                    </option>
                  ))}
            </select>
            {state.tafawwuq.sections.length === 0 && (
              <div className="text-[11px] text-rose-400 mt-2 font-bold">
                ⚠️ لا توجد أقواج دراسية مضافة بعد. يرجى إنشاء فوج جديد من تبويب &quot;الأقسام والجدول&quot;.
              </div>
            )}
            {currentAssigningStudent &&
              state.tafawwuq.sections.length > 0 &&
              state.tafawwuq.sections.filter(x => !(currentAssigningStudent.sectionIds || []).includes(x.id)).length === 0 && (
                <div className="text-[11px] text-amber-400 mt-2 font-bold">
                  ⚠️ التلميذ مسجل بالفعل في جميع الأفواج المتاحة.
                </div>
              )}
          </div>

          <button
            onClick={() => {
              if (!currentAssigningStudent || !assignSecId) {
                toast('⚠️ يرجى اختيار الفوج أولاً');
                return;
              }
              assignSection(currentAssigningStudent.id, assignSecId);
              setIsAssignModalOpen(false);
            }}
            disabled={!assignSecId}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-[var(--acc2)] to-[var(--acc)] text-[#12151c] text-xs font-black cursor-pointer disabled:opacity-50"
          >
            ➕ تأكيد إضافة التلميذ للفوج
          </button>
        </div>
      </Modal>

      {/* Add Session Modal (Weekly or Special) */}
      <Modal
        isOpen={isAddSessionModalOpen}
        onClose={() => setIsAddSessionModalOpen(false)}
        title="➕ إضافة حصة دراسية جديدة"
      >
        <div className="space-y-4" dir="rtl">
          {/* Segmented Switch */}
          <div className="flex bg-[var(--sur2)] p-1 rounded-xl border border-[var(--brd)] gap-1">
            <button
              type="button"
              onClick={() => setSessionType('weekly')}
              className={`flex-1 py-2 rounded-lg text-xs font-black transition-all cursor-pointer ${
                sessionType === 'weekly'
                  ? 'bg-gradient-to-r from-[var(--acc2)] to-[var(--acc)] text-[#12151c] shadow-xs'
                  : 'text-[var(--mut)] hover:text-[var(--txt)]'
              }`}
            >
              📅 حصة أسبوعية دائمة
            </button>
            <button
              type="button"
              onClick={() => setSessionType('special')}
              className={`flex-1 py-2 rounded-lg text-xs font-black transition-all cursor-pointer ${
                sessionType === 'special'
                  ? 'bg-gradient-to-r from-purple-400 to-[var(--pur)] text-[#12151c] shadow-xs'
                  : 'text-[var(--mut)] hover:text-[var(--txt)]'
              }`}
            >
              ⭐ حصة خاصة استثنائية
            </button>
          </div>

          {sessionType === 'weekly' ? (
            <form onSubmit={saveWeeklySlot} className="space-y-3">
              <div>
                <label className="text-xs text-[var(--mut)] mb-1 block">الفوج / القسم</label>
                <select
                  value={slotGroupId}
                  onChange={e => setSlotGroupId(e.target.value)}
                  className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] h-9 py-2 px-3 rounded-xl outline-none cursor-pointer"
                  required
                >
                  <option value="">اختر الفوج...</option>
                  {state.tafawwuq.sections.map(s => (
                    <option key={s.id} value={s.id}>
                      {secLabel(s)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs text-[var(--mut)] mb-1 block">اليوم</label>
                  <select
                    value={slotDay}
                    onChange={e => setSlotDay(e.target.value)}
                    className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] h-9 py-2 px-3 rounded-xl outline-none cursor-pointer"
                  >
                    {DAYS.map((d, i) => (
                      <option key={i} value={i}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs text-[var(--mut)] mb-1 block">وقت البداية</label>
                  <input
                    type="time"
                    value={slotTime}
                    onChange={e => setSlotTime(e.target.value)}
                    required
                    className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] h-9 py-2 px-3 rounded-xl outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs text-[var(--mut)] mb-1 block">المدة (دقيقة)</label>
                <input
                  type="number"
                  placeholder="90"
                  value={slotDuration}
                  onChange={e => setSlotDuration(e.target.value)}
                  className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] h-9 py-2 px-3 rounded-xl outline-none"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-gradient-to-r from-[var(--acc2)] to-[var(--acc)] text-[#12151c] text-xs font-black cursor-pointer shadow-sm"
              >
                ➕ تثبيت الموعد الأسبوعي
              </button>
            </form>
          ) : (
            <form onSubmit={saveSpecialSession} className="space-y-3">
              <div>
                <label className="text-xs text-[var(--mut)] mb-1 block">التلميذ المستفيد</label>
                <select
                  value={specStudentId}
                  onChange={e => setSpecStudentId(e.target.value)}
                  className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] h-9 py-2 px-3 rounded-xl outline-none cursor-pointer"
                  required
                >
                  <option value="">اختر التلميذ...</option>
                  {activeSts.map(s => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs text-[var(--mut)] mb-1 block">التاريخ</label>
                  <input
                    type="date"
                    value={specDate}
                    onChange={e => setSpecDate(e.target.value)}
                    required
                    className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] h-9 py-2 px-3 rounded-xl outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs text-[var(--mut)] mb-1 block">وقت البداية (اختياري)</label>
                  <input
                    type="time"
                    value={specTime}
                    onChange={e => setSpecTime(e.target.value)}
                    className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] h-9 py-2 px-3 rounded-xl outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs text-[var(--mut)] mb-1 block">سعر الحصة (دج)</label>
                  <input
                    type="number"
                    placeholder="500"
                    value={specPrice}
                    onChange={e => setSpecPrice(e.target.value)}
                    required
                    className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] h-9 py-2 px-3 rounded-xl outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] sm:text-xs text-[var(--mut)] mb-1 block">ملاحظة</label>
                  <input
                    type="text"
                    placeholder="مراجعة، مكثف..."
                    value={specNote}
                    onChange={e => setSpecNote(e.target.value)}
                    className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] h-9 py-2 px-3 rounded-xl outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-gradient-to-r from-purple-400 to-[var(--pur)] text-[#12151c] text-xs font-black cursor-pointer shadow-sm"
              >
                ⭐ إضافة الحصة الخاصة
              </button>
            </form>
          )}
        </div>
      </Modal>
    </div>
  );
};
