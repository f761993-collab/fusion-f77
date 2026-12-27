/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { Card, Badge, TabBar, Modal, Toggle } from './CommonUI';
import { AppState, PasswordAccount, Task, PersonalNote } from '../types';
import { todayStr, dateStr, avatarColor } from '../utils';
import { isEncrypted, hashPin, deriveKey, decryptText, encryptText, setupPin, generatePassword, cryptoAvailable } from '../secure';
import { Lock, Search, Eye, EyeOff, Copy, Check, Trash2, Edit2, Pin, Archive, CheckSquare, Plus, ArrowLeft } from 'lucide-react';

interface PersonalTabProps {
  state: AppState;
  onChangeState: (updater: (prev: AppState) => AppState) => void;
  toast: (msg: string, undo?: () => void) => void;
  personalUnlocked: boolean;
  onSetPersonalUnlocked: (unlocked: boolean) => void;
  personalKey: CryptoKey | null;
  onSetPersonalKey: (key: CryptoKey | null) => void;
  activeSub: 'accounts' | 'tasks' | 'notes';
  onSetPersonalSub: (sub: 'accounts' | 'tasks' | 'notes') => void;
}

export const PersonalTab: React.FC<PersonalTabProps> = ({
  state,
  onChangeState,
  toast,
  personalUnlocked,
  onSetPersonalUnlocked,
  personalKey,
  onSetPersonalKey,
  activeSub,
  onSetPersonalSub
}) => {
  const [pinInput, setPinInput] = useState('');
  const [acctQuery, setAcctQuery] = useState('');
  const [taskRepeat, setTaskRepeat] = useState<'none' | 'daily' | 'weekly'>('none');
  const [plainMap, setPlainMap] = useState<Record<string, string>>({});

  // كلمات المرور المشفّرة تُفك في الذاكرة فقط ما دام الرمز مُدخَلاً
  useEffect(() => {
    let alive = true;
    (async () => {
      if (!personalKey) { setPlainMap({}); return; }
      const m: Record<string, string> = {};
      for (const a of state.personal.accounts) {
        if (a.password && isEncrypted(a.password)) {
          try { m[a.id] = await decryptText(a.password, personalKey); } catch (e) { m[a.id] = ''; }
        }
      }
      if (alive) setPlainMap(m);
    })();
    return () => { alive = false; };
  }, [personalKey, state.personal.accounts]);

  const pwOf = (a: PasswordAccount): string =>
    !a.password ? '' : isEncrypted(a.password) ? (plainMap[a.id] ?? '') : a.password;

  const insertAt = <T,>(arr: T[], idx: number, item: T): T[] => {
    const copy = [...arr];
    copy.splice(Math.min(Math.max(idx, 0), copy.length), 0, item);
    return copy;
  };
  const [taskFilter, setTaskFilter] = useState<'all' | 'pending' | 'done'>('all');
  const [taskSortBy, setTaskSortBy] = useState<'priority' | 'due' | 'createdAt'>('priority');
  const [noteShowArchived, setNoteShowArchived] = useState(false);
  
  // Selection states for notes
  const [noteSelectMode, setNoteSelectMode] = useState(false);
  const [noteSelectedIds, setNoteSelected] = useState<Set<string>>(new Set());
  const longPressTimer = useRef<NodeJS.Timeout | null>(null);
  const longPressFired = useRef(false);

  // Modal dialog states
  const [isAcctModalOpen, setIsAcctModalOpen] = useState(false);
  const [acctName, setAcctName] = useState('');
  const [acctEmail, setAcctEmail] = useState('');
  const [acctPass, setAcctPass] = useState('');
  const [editAcctId, setEditAcctId] = useState<string | null>(null);

  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDue, setTaskDue] = useState('');
  const [taskPriority, setTaskPriority] = useState<'high' | 'medium' | 'low'>('medium');
  const [taskReminder, setTaskReminder] = useState('');
  const [editTaskId, setEditTaskId] = useState<string | null>(null);

  const [isNoteModalOpen, setIsNoteModalOpen] = useState(false);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteBody, setNoteBody] = useState('');
  const [editNoteId, setEditNoteId] = useState<string | null>(null);

  const [isAcctDetailOpen, setIsAcctDetailOpen] = useState(false);
  const [detailAcct, setDetailAcct] = useState<PasswordAccount | null>(null);
  const [showDetailPass, setShowDetailPass] = useState(false);

  const [isGroupModalOpen, setIsGroupModalOpen] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [groupAcctIds, setGroupAcctIds] = useState<string[]>([]);

  const [copiedField, setCopiedField] = useState<'email' | 'pass' | null>(null);
  const [visiblePassIds, setVisiblePassIds] = useState<Record<string, boolean>>({});

  const togglePassShow = (id: string) => {
    setVisiblePassIds(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const addSubAccountForSite = (siteName: string) => {
    setIsAcctDetailOpen(false);
    setIsGroupModalOpen(false);
    setEditAcctId(null);
    setAcctName(siteName);
    setAcctEmail('');
    setAcctPass('');
    setIsAcctModalOpen(true);
  };

  const getSiteLogoBadge = (name: string) => {
    const n = name.toLowerCase();
    if (n.includes('gmail') || n.includes('google')) return { bg: 'bg-rose-500/15 border-rose-500/30 text-rose-400', icon: '🌐' };
    if (n.includes('facebook') || n.includes('fb')) return { bg: 'bg-blue-500/15 border-blue-500/30 text-blue-400', icon: '📘' };
    if (n.includes('insta') || n.includes('instagram')) return { bg: 'bg-pink-500/15 border-pink-500/30 text-pink-400', icon: '📸' };
    if (n.includes('bank') || n.includes('ccp') || n.includes('post') || n.includes('بنك') || n.includes('بريد')) return { bg: 'bg-amber-500/15 border-amber-500/30 text-amber-400', icon: '🏦' };
    if (n.includes('wifi') || n.includes('مودم') || n.includes('شبكة') || n.includes('ربط')) return { bg: 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400', icon: '📶' };
    if (n.includes('steam') || n.includes('game') || n.includes('لعب')) return { bg: 'bg-indigo-500/15 border-indigo-500/30 text-indigo-400', icon: '🎮' };
    return { bg: 'bg-[var(--acc)]/15 border-[var(--acc)]/30 text-[var(--acc)]', icon: '🔐' };
  };

  // Validate PIN code (بصمة مشفّرة + مهلة متصاعدة بعد المحاولات الخاطئة)
  const checkPinGate = async () => {
    let lk: { fails?: number; until?: number } = {};
    try { lk = JSON.parse(localStorage.getItem('f7_pin_lock') || '{}'); } catch (e) { lk = {}; }
    const left = Math.ceil(((lk.until || 0) - Date.now()) / 1000);
    if (left > 0) { toast(`⏳ حاول بعد ${left} ثانية`); return; }

    const s = state.personal.settings;
    let ok = false;
    let key: CryptoKey | null = null;
    try {
      if (s.pinHash && s.pinSalt && s.keySalt) {
        ok = (await hashPin(pinInput, s.pinSalt)) === s.pinHash;
        if (ok) key = await deriveKey(pinInput, s.keySalt);
      } else if (s.lockPin) {
        // رمز قديم بنص صريح: نتحقق منه ثم نرحّله فوراً إلى بصمة + تشفير الحسابات
        ok = pinInput === s.lockPin;
        if (ok) {
          const r = await setupPin(pinInput, state.personal.accounts, null);
          key = r.key;
          onChangeState(prev => ({
            ...prev,
            personal: {
              ...prev.personal,
              accounts: r.accounts,
              settings: { ...prev.personal.settings, lockPin: undefined, pinHash: r.pinHash, pinSalt: r.pinSalt, keySalt: r.keySalt }
            }
          }));
        }
      }
    } catch (e) {
      toast('⚠️ التشفير يتطلب اتصالاً آمناً (HTTPS)');
      return;
    }

    if (ok) {
      localStorage.removeItem('f7_pin_lock');
      onSetPersonalKey(key);
      onSetPersonalUnlocked(true);
      setPinInput('');
    } else {
      const fails = (lk.fails || 0) + 1;
      const wait = fails >= 3 ? Math.min(900, 30 * Math.pow(2, fails - 3)) : 0;
      localStorage.setItem('f7_pin_lock', JSON.stringify({ fails, until: wait ? Date.now() + wait * 1000 : 0 }));
      toast(wait ? `❌ رمز PIN خاطئ — حاول بعد ${wait} ثانية` : `❌ رمز PIN خاطئ (${fails})`);
    }
  };

  // Copy text helper
  const copyToClipboard = (text: string, field: 'email' | 'pass') => {
    navigator.clipboard.writeText(text)
      .then(() => {
        setCopiedField(field);
        toast(field === 'pass' ? '📋 تم النسخ — تُمسح من الحافظة بعد 30 ثانية' : '📋 تم النسخ بنجاح');
        setTimeout(() => setCopiedField(null), 1500);
        if (field === 'pass') setTimeout(() => navigator.clipboard.writeText(' ').catch(() => {}), 30000);
      })
      .catch(() => {
        toast('⚠️ فشل النسخ التلقائي');
      });
  };

  // Group Accounts by site name
  const getGroupedAccounts = () => {
    const q = acctQuery.trim().toLowerCase();
    const list = state.personal.accounts.filter(a =>
      a.name.toLowerCase().includes(q) ||
      (a.email && a.email.toLowerCase().includes(q))
    );
    
    const groups: Record<string, PasswordAccount[]> = {};
    list.forEach(a => {
      const key = a.name.trim();
      if (!groups[key]) groups[key] = [];
      groups[key].push(a);
    });
    return groups;
  };

  // Save Account CRUD
  const saveAccount = async () => {
    if (!acctName.trim()) {
      toast('⚠️ يرجى إدخال اسم الموقع أو الخدمة');
      return;
    }
    let storedPass: string | undefined = acctPass || undefined;
    if (storedPass && state.personal.settings.lockMode === 'pin') {
      if (!personalKey) { toast('🔒 افتح المساحة بالرمز أولاً'); return; }
      storedPass = await encryptText(storedPass, personalKey);
    }
    onChangeState(prev => {
      const accounts = [...prev.personal.accounts];
      if (editAcctId) {
        const idx = accounts.findIndex(x => x.id === editAcctId);
        if (idx !== -1) accounts[idx] = { id: editAcctId, name: acctName.trim(), email: acctEmail.trim() || undefined, password: storedPass };
      } else {
        accounts.push({ id: 'a_' + Date.now(), name: acctName.trim(), email: acctEmail.trim() || undefined, password: storedPass });
      }
      return {
        ...prev,
        personal: { ...prev.personal, accounts }
      };
    });
    setIsAcctModalOpen(false);
    setIsAcctDetailOpen(false);
    setIsGroupModalOpen(false);
    setAcctName('');
    setAcctEmail('');
    setAcctPass('');
    setEditAcctId(null);
    toast('✅ تم حفظ الحساب بأمان');
  };

  const deleteAccount = (id: string) => {
    const idx = state.personal.accounts.findIndex(x => x.id === id);
    const item = state.personal.accounts[idx];
    onChangeState(prev => ({
      ...prev,
      personal: {
        ...prev.personal,
        accounts: prev.personal.accounts.filter(x => x.id !== id)
      }
    }));
    setIsAcctDetailOpen(false);
    setIsGroupModalOpen(false);
    toast('🗑️ تم حذف الحساب', item ? () => onChangeState(prev =>
      prev.personal.accounts.some(x => x.id === id) ? prev
        : { ...prev, personal: { ...prev.personal, accounts: insertAt(prev.personal.accounts, idx, item) } }
    ) : undefined);
  };

  // Tasks CRUD
  const toggleTaskCompletion = (id: string) => {
    const cur = state.personal.tasks.find(t => t.id === id);
    if (cur && !cur.done && cur.repeat && cur.repeat !== 'none') {
      // مهمة متكررة: لا تُغلق، بل ينتقل موعدها (وتذكيرها) إلى الدورة التالية
      const days = cur.repeat === 'daily' ? 1 : 7;
      const base = cur.due && cur.due > todayStr() ? cur.due : todayStr();
      const shift = (s: string) => {
        const d = new Date(s.slice(0, 10) + 'T12:00');
        d.setDate(d.getDate() + days);
        const day = dateStr(d);
        return s.length > 10 ? day + s.slice(10) : day;
      };
      onChangeState(prev => ({
        ...prev,
        personal: {
          ...prev.personal,
          tasks: prev.personal.tasks.map(t => t.id === id
            ? { ...t, due: shift(base), reminderAt: t.reminderAt ? shift(t.reminderAt) : undefined, reminderFired: false }
            : t)
        }
      }));
      toast(`🔁 أُنجزت — المهمة التالية بعد ${days === 1 ? 'يوم' : 'أسبوع'}`);
      return;
    }
    onChangeState(prev => {
      const tasks = prev.personal.tasks.map(t => {
        if (t.id === id) return { ...t, done: !t.done };
        return t;
      });
      return {
        ...prev,
        personal: { ...prev.personal, tasks }
      };
    });
  };

  const saveTask = () => {
    if (!taskTitle.trim()) {
      toast('⚠️ يرجى تعبئة عنوان المهمة');
      return;
    }
    onChangeState(prev => {
      const tasks = [...prev.personal.tasks];
      if (editTaskId) {
        const idx = tasks.findIndex(x => x.id === editTaskId);
        if (idx !== -1) {
          tasks[idx] = {
            ...tasks[idx],
            title: taskTitle.trim(),
            due: taskDue || undefined,
            priority: taskPriority,
            reminderAt: taskReminder || undefined,
            repeat: taskRepeat,
            reminderFired: false
          };
        }
      } else {
        tasks.push({
          id: 't_' + Date.now(),
          title: taskTitle.trim(),
          due: taskDue || undefined,
          priority: taskPriority,
          reminderAt: taskReminder || undefined,
          repeat: taskRepeat,
          done: false,
          reminderFired: false,
          createdAt: new Date().toISOString()
        });
      }
      return {
        ...prev,
        personal: { ...prev.personal, tasks }
      };
    });
    setIsTaskModalOpen(false);
    setTaskTitle('');
    setTaskDue('');
    setTaskPriority('medium');
    setTaskReminder('');
    setTaskRepeat('none');
    setEditTaskId(null);
    toast('✅ تم حفظ المهمة');
  };

  const deleteTask = (id: string) => {
    const idx = state.personal.tasks.findIndex(x => x.id === id);
    const item = state.personal.tasks[idx];
    onChangeState(prev => ({
      ...prev,
      personal: {
        ...prev.personal,
        tasks: prev.personal.tasks.filter(x => x.id !== id)
      }
    }));
    setIsTaskModalOpen(false);
    toast('🗑️ تم حذف المهمة', item ? () => onChangeState(prev =>
      prev.personal.tasks.some(x => x.id === id) ? prev
        : { ...prev, personal: { ...prev.personal, tasks: insertAt(prev.personal.tasks, idx, item) } }
    ) : undefined);
  };

  // Notes CRUD
  const togglePinNote = (id: string) => {
    onChangeState(prev => {
      const notes = prev.personal.notes.map(n => {
        if (n.id === id) return { ...n, pinned: !n.pinned };
        return n;
      });
      return {
        ...prev,
        personal: { ...prev.personal, notes }
      };
    });
  };

  const toggleArchiveNote = (id: string) => {
    onChangeState(prev => {
      const notes = prev.personal.notes.map(n => {
        if (n.id === id) return { ...n, archived: !n.archived, pinned: false };
        return n;
      });
      return {
        ...prev,
        personal: { ...prev.personal, notes }
      };
    });
    toast('🗄️ تم نقل الملاحظة');
  };

  const saveNote = () => {
    if (!noteTitle.trim()) {
      toast('⚠️ يرجى إدخال عنوان الملاحظة');
      return;
    }
    onChangeState(prev => {
      const notes = [...prev.personal.notes];
      if (editNoteId) {
        const idx = notes.findIndex(x => x.id === editNoteId);
        if (idx !== -1) {
          notes[idx] = {
            ...notes[idx],
            title: noteTitle.trim(),
            body: noteBody,
            updatedAt: todayStr()
          };
        }
      } else {
        notes.push({
          id: 'n_' + Date.now(),
          title: noteTitle.trim(),
          body: noteBody,
          pinned: false,
          archived: false,
          updatedAt: todayStr()
        });
      }
      return {
        ...prev,
        personal: { ...prev.personal, notes }
      };
    });
    setIsNoteModalOpen(false);
    setNoteTitle('');
    setNoteBody('');
    setEditNoteId(null);
    toast('✅ تم حفظ الملاحظة');
  };

  const deleteNote = (id: string) => {
    const idx = state.personal.notes.findIndex(x => x.id === id);
    const item = state.personal.notes[idx];
    onChangeState(prev => ({
      ...prev,
      personal: {
        ...prev.personal,
        notes: prev.personal.notes.filter(x => x.id !== id)
      }
    }));
    toast('🗑️ تم حذف الملاحظة', item ? () => onChangeState(prev =>
      prev.personal.notes.some(x => x.id === id) ? prev
        : { ...prev, personal: { ...prev.personal, notes: insertAt(prev.personal.notes, idx, item) } }
    ) : undefined);
  };

  // Selection Mode Multi-choice handlers
  const handleNoteTouchStart = (id: string) => {
    longPressFired.current = false;
    longPressTimer.current = setTimeout(() => {
      longPressFired.current = true;
      setNoteSelectMode(true);
      setNoteSelected(prev => {
        const next = new Set(prev);
        next.add(id);
        return next;
      });
    }, 500);
  };

  const handleNoteTouchEnd = () => {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
  };

  const handleNoteClick = (n: PersonalNote, idx: number) => {
    if (longPressFired.current) {
      longPressFired.current = false;
      return;
    }

    if (noteSelectMode) {
      setNoteSelected(prev => {
        const next = new Set(prev);
        if (next.has(n.id)) {
          next.delete(n.id);
        } else {
          next.add(n.id);
        }
        if (next.size === 0) setNoteSelectMode(false);
        return next;
      });
    } else {
      setEditNoteId(n.id);
      setNoteTitle(n.title);
      setNoteBody(n.body);
      setIsNoteModalOpen(true);
    }
  };

  const exitNoteSelectMode = () => {
    setNoteSelectMode(false);
    setNoteSelected(new Set());
  };

  const bulkArchiveNotes = () => {
    onChangeState(prev => {
      const notes = prev.personal.notes.map(n => {
        if (noteSelectedIds.has(n.id)) return { ...n, archived: !noteShowArchived, pinned: false };
        return n;
      });
      return {
        ...prev,
        personal: { ...prev.personal, notes }
      };
    });
    exitNoteSelectMode();
    toast('🗄️ تم نقل الملاحظات المحددة');
  };

  const bulkDeleteNotes = () => {
    if (!confirm('حذف الملاحظات المحددة نهائياً؟')) return;
    onChangeState(prev => ({
      ...prev,
      personal: {
        ...prev.personal,
        notes: prev.personal.notes.filter(n => !noteSelectedIds.has(n.id))
      }
    }));
    exitNoteSelectMode();
    toast('🗑️ تم الحذف الكلي للملاحظات المحددة');
  };

  // Floating Action Button Handler for current subtab
  const handleFabClick = () => {
    if (activeSub === 'accounts') {
      setEditAcctId(null);
      setAcctName('');
      setAcctEmail('');
      setAcctPass('');
      setIsAcctModalOpen(true);
    } else if (activeSub === 'tasks') {
      setEditTaskId(null);
      setTaskTitle('');
      setTaskDue('');
      setTaskPriority('medium');
      setTaskReminder('');
      setTaskRepeat('none');
      setIsTaskModalOpen(true);
    } else if (activeSub === 'notes') {
      setEditNoteId(null);
      setNoteTitle('');
      setNoteBody('');
      setIsNoteModalOpen(true);
    }
  };

  // Filter and Sort Tasks list
  const getFilteredTasks = () => {
    const list = state.personal.tasks.map((t, idx) => ({ ...t, _idx: idx }));
    let filtered = list;
    if (taskFilter === 'pending') filtered = list.filter(t => !t.done);
    if (taskFilter === 'done') filtered = list.filter(t => t.done);

    const PRI_RANK = { high: 0, medium: 1, low: 2 };
    return filtered.sort((a, b) => {
      if (a.done !== b.done) return a.done ? 1 : -1;

      if (taskSortBy === 'priority') {
        if (PRI_RANK[a.priority] !== PRI_RANK[b.priority]) return PRI_RANK[a.priority] - PRI_RANK[b.priority];
        if (a.due && b.due) return a.due.localeCompare(b.due);
        if (a.due) return -1;
        if (b.due) return 1;
        return (b.createdAt || '').localeCompare(a.createdAt || '');
      } else if (taskSortBy === 'due') {
        if (a.due && b.due) return a.due.localeCompare(b.due);
        if (a.due) return -1;
        if (b.due) return 1;
        return PRI_RANK[a.priority] - PRI_RANK[b.priority];
      } else {
        // createdAt (newest first)
        return (b.createdAt || '').localeCompare(a.createdAt || '');
      }
    });
  };

  // Locked Gate Render
  if (state.personal.settings.lockMode === 'pin' && !personalUnlocked) {
    return (
      <div className="flex flex-col items-center justify-center py-10 text-center" dir="rtl">
        <div className="w-20 h-20 rounded-full bg-yellow-500/10 text-[var(--acc)] flex items-center justify-center mb-4">
          <Lock size={36} />
        </div>
        <h2 className="text-lg font-black mb-1.5 text-[var(--txt)]">مساحتي الخاصة مقفلة</h2>
        <p className="text-xs text-[var(--mut)] mb-4">يرجى كتابة رمز المرور PIN للمتابعة</p>

        <div className="w-full max-w-[240px] space-y-3">
          <input
            type="password"
            inputMode="numeric"
            maxLength={8}
            placeholder="الرمز السري..."
            value={pinInput}
            onChange={e => setPinInput(e.target.value.replace(/\D/g, ''))}
            onKeyDown={e => {
              if (e.key === 'Enter') checkPinGate();
            }}
            className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-center text-lg p-2.5 rounded-xl outline-none font-bold tracking-widest"
          />
          <button
            onClick={checkPinGate}
            className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[var(--acc2)] to-[var(--acc)] text-[#12151c] text-xs font-bold cursor-pointer"
          >
            🔓 إلغاء قفل مساحتي
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4" dir="rtl">
      {/* Subtab Navigation */}
      <TabBar
        tabs={[
          { id: 'accounts', label: '🔐 حساباتي السرية' },
          { id: 'tasks', label: '📝 مهام ومواعيد' },
          { id: 'notes', label: '🗒️ ملاحظات وسجلات' }
        ]}
        activeTab={activeSub}
        onChange={onSetPersonalSub as any}
        className="mb-1 bg-white/5 p-1 rounded-xl"
      />

      {/* SubTab: Accounts */}
      {activeSub === 'accounts' && (
        <div className="space-y-4">
          <Card>
            <div className="mb-2.5">
              <span className="text-xs font-black text-[var(--txt)] flex items-center gap-1.5">
                <Search size={14} className="text-[var(--acc)]" />
                بحث سريع في الحسابات والمواقع المخزنة
              </span>
            </div>
            <div className="relative">
              <input
                type="text"
                placeholder="ابحث باسم الموقع، البريد، أو اليوزر..."
                value={acctQuery}
                onChange={e => setAcctQuery(e.target.value)}
                className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] pr-9 p-2.5 rounded-xl outline-none focus:border-[var(--acc)]/50 transition-all"
              />
              <Search size={14} className="absolute right-3.5 top-3.5 text-[var(--mut)]" />
            </div>
          </Card>

          {/* Grouped Accounts Cards */}
          <div className="space-y-3">
            {Object.keys(getGroupedAccounts()).length === 0 ? (
              <Card>
                <div className="text-center py-6 space-y-2">
                  <div className="w-12 h-12 rounded-full bg-white/5 border border-[var(--brd)]/10 text-2xl flex items-center justify-center mx-auto text-[var(--mut)]">
                    🔐
                  </div>
                  <p className="text-xs font-bold text-[var(--txt)]">لا توجد حسابات مسجلة مطابقة للبحث</p>
                  <p className="text-[10px] text-[var(--mut)]">استخدم الزر العائم (+) في أسفل الشاشة لإضافة حساب جديد بأمان.</p>
                </div>
              </Card>
            ) : (
              Object.entries(getGroupedAccounts()).map(([siteKey, acctList]) => {
                const siteName = acctList[0]?.name || siteKey;
                const logoInfo = getSiteLogoBadge(siteName);

                return (
                  <Card key={siteKey} className="overflow-hidden border border-[var(--brd)]/15 hover:border-[var(--acc)]/30 transition-all">
                    {/* Group Header */}
                    <div className="flex items-center justify-between border-b border-[var(--brd)]/10 pb-3 mb-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className={`w-9 h-9 rounded-2xl ${logoInfo.bg} border flex items-center justify-center text-base font-black flex-shrink-0 shadow-sm`}>
                          {logoInfo.icon}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-black text-[var(--txt)] min-w-0 break-words leading-snug">{siteName}</span>
                            <span
                              className="px-1.5 py-0.5 rounded-full bg-white/5 border border-[var(--brd)]/10 text-[10px] text-[var(--mut)] font-bold flex-shrink-0"
                              title={`${acctList.length} ${acctList.length === 1 ? 'حساب' : 'حسابات'}`}
                            >
                              👤{acctList.length}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Add another account for this site */}
                      <button
                        onClick={() => addSubAccountForSite(siteName)}
                        className="w-7 h-7 rounded-xl bg-[var(--acc)]/10 hover:bg-[var(--acc)]/20 border border-[var(--acc)]/30 text-xs cursor-pointer flex items-center justify-center transition-all active:scale-95 flex-shrink-0 mr-2"
                        title={`إضافة حساب فرعي جديد لموقع ${siteName}`}
                        aria-label={`إضافة حساب آخر لموقع ${siteName}`}
                      >
                        ➕
                      </button>
                    </div>

                    {/* Group Account Cards */}
                    <div className="space-y-2.5">
                      {acctList.map(a => {
                        const isPassShow = !!visiblePassIds[a.id];
                        return (
                          <div
                            key={a.id}
                            className="p-3 rounded-2xl bg-white/5 border border-[var(--brd)]/10 hover:border-white/20 transition-all space-y-2"
                          >
                            {/* Username / Email row */}
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="text-[11px] text-[var(--mut)] font-bold flex-shrink-0">👤 اليوزر:</span>
                                <span className="text-xs font-black text-[var(--txt)] break-all select-all">
                                  {a.email || '(بدون بريد/يوزر)'}
                                </span>
                              </div>
                              {a.email && (
                                <button
                                  onClick={() => copyToClipboard(a.email!, 'email')}
                                  className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-[var(--mut)] hover:text-[var(--txt)] border border-[var(--brd)]/10 text-[10px] font-bold flex items-center gap-1 cursor-pointer transition-all flex-shrink-0"
                                  title="نسخ البريد الإلكتروني/اسم المستخدم"
                                >
                                  {copiedField === 'email' ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                                </button>
                              )}
                            </div>

                            {/* Password row */}
                            {a.password && (
                              <div className="flex items-center justify-between gap-2 pt-1 border-t border-[var(--brd)]/5">
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className="text-[11px] text-[var(--mut)] font-bold flex-shrink-0">🔑 كلمة السر:</span>
                                  <span className="text-xs font-mono font-bold text-[var(--txt)] tracking-widest break-all">
                                    {isPassShow ? pwOf(a) : '••••••••'}
                                  </span>
                                </div>
                                <div className="flex items-center gap-1 flex-shrink-0">
                                  <button
                                    onClick={() => togglePassShow(a.id)}
                                    className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-[var(--mut)] hover:text-[var(--txt)] border border-[var(--brd)]/10 cursor-pointer transition-all"
                                    title={isPassShow ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                                  >
                                    {isPassShow ? <EyeOff size={13} /> : <Eye size={13} />}
                                  </button>
                                  <button
                                    onClick={() => copyToClipboard(pwOf(a), 'pass')}
                                    className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-[var(--mut)] hover:text-[var(--txt)] border border-[var(--brd)]/10 text-[10px] font-bold flex items-center gap-1 cursor-pointer transition-all"
                                    title="نسخ كلمة السر"
                                  >
                                    {copiedField === 'pass' ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                                  </button>
                                </div>
                              </div>
                            )}

                            {/* Actions bar */}
                            <div className="flex items-center justify-end gap-1.5 pt-1.5 border-t border-[var(--brd)]/5">
                              <button
                                onClick={() => {
                                  setEditAcctId(a.id);
                                  setAcctName(a.name);
                                  setAcctEmail(a.email || '');
                                  setAcctPass(pwOf(a));
                                  setIsAcctModalOpen(true);
                                }}
                                className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-[var(--txt)] text-[10px] font-bold flex items-center gap-1 border border-[var(--brd)]/10 cursor-pointer transition-all"
                              >
                                <Edit2 size={12} />
                                <span>تعديل</span>
                              </button>
                              <button
                                onClick={() => deleteAccount(a.id)}
                                className="px-2.5 py-1 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-rose-400 text-[10px] font-bold flex items-center gap-1 border border-red-500/20 cursor-pointer transition-all"
                              >
                                <Trash2 size={12} />
                                <span>حذف</span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </Card>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* SubTab: Tasks */}
      {activeSub === 'tasks' && (
        <div className="space-y-4">
          <Card>
            <div className="flex flex-col sm:flex-row gap-2 justify-between items-start sm:items-center">
              <div className="flex gap-1.5 no-scrollbar overflow-x-auto w-full sm:w-auto">
                {(['all', 'pending', 'done'] as const).map(f => (
                  <button
                    key={f}
                    onClick={() => setTaskFilter(f)}
                    className={`flex-shrink-0 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                      taskFilter === f
                        ? 'bg-[var(--acc)] text-black font-black shadow-sm'
                        : 'bg-white/5 border border-[var(--brd)]/5 text-[var(--mut)] hover:text-[var(--txt)]'
                    }`}
                  >
                    {f === 'all' ? 'الكل' : f === 'pending' ? '⏳ قيد الانتظار' : '✅ منجزة'}
                  </button>
                ))}
              </div>

              {/* Sorting options */}
              <div className="flex items-center gap-1 bg-white/5 p-1 rounded-xl border border-[var(--brd)]/10 text-[11px] w-full sm:w-auto justify-end">
                <span className="text-[var(--mut)] font-bold px-1">ترتيب:</span>
                <button
                  onClick={() => setTaskSortBy('priority')}
                  className={`px-2 py-1 rounded-lg font-bold transition-all ${
                    taskSortBy === 'priority' ? 'bg-rose-500/20 text-rose-400 font-black border border-rose-500/30' : 'text-[var(--mut)]'
                  }`}
                >
                  🔴 الأهمية
                </button>
                <button
                  onClick={() => setTaskSortBy('due')}
                  className={`px-2 py-1 rounded-lg font-bold transition-all ${
                    taskSortBy === 'due' ? 'bg-[var(--acc)]/20 text-[var(--acc)] font-black border border-[var(--acc)]/30' : 'text-[var(--mut)]'
                  }`}
                >
                  📅 الموعد
                </button>
                <button
                  onClick={() => setTaskSortBy('createdAt')}
                  className={`px-2 py-1 rounded-lg font-bold transition-all ${
                    taskSortBy === 'createdAt' ? 'bg-indigo-500/20 text-indigo-300 font-black border border-indigo-500/30' : 'text-[var(--mut)]'
                  }`}
                >
                  🆕 الأحدث
                </button>
              </div>
            </div>
          </Card>

          {/* Tasks List Board */}
          <Card>
            <div className="text-xs font-black text-[var(--txt)] mb-2.5">📋 مهامي المجدولة ({getFilteredTasks().length})</div>
            <div className="space-y-2 max-h-[400px] overflow-y-auto no-scrollbar">
              {getFilteredTasks().length === 0 ? (
                <div className="text-center text-xs text-[var(--mut)] py-4">لا توجد مهام مطابقة للفلتر.</div>
              ) : (
                getFilteredTasks().map(t => {
                  const overdue = t.due && t.due < todayStr() && !t.done;
                  return (
                    <div key={t.id} className="p-3 rounded-2xl bg-white/5 border border-[var(--brd)]/10 space-y-2 hover:border-[var(--acc)]/30 transition-all">
                      <div className="flex justify-between items-center">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className={`w-3 h-3 rounded-full flex-shrink-0 shadow-sm ${
                            t.priority === 'high' ? 'bg-rose-500 ring-2 ring-rose-500/30' : t.priority === 'medium' ? 'bg-amber-500 ring-2 ring-amber-500/30' : 'bg-emerald-500 ring-2 ring-emerald-500/30'
                          }`} title={t.priority === 'high' ? 'أولوية عالية' : t.priority === 'medium' ? 'أولوية متوسطة' : 'أولوية منخفضة'} />
                          <div
                            onClick={() => toggleTaskCompletion(t.id)}
                            className={`w-6 h-6 rounded-lg border border-[var(--brd)] flex items-center justify-center cursor-pointer text-xs font-black transition-all ${
                              t.done ? 'bg-[var(--acc)] border-[var(--acc)] text-black' : 'bg-white/5 hover:bg-white/10'
                            }`}
                          >
                            {t.done && '✓'}
                          </div>
                          <span className={`text-xs sm:text-sm font-bold truncate ${t.done ? 'text-[var(--mut)] line-through' : 'text-[var(--txt)]'}`}>
                            {t.title}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5 flex-shrink-0">
                          <button
                            onClick={() => {
                              setEditTaskId(t.id);
                              setTaskTitle(t.title);
                              setTaskDue(t.due || '');
                              setTaskPriority(t.priority);
                              setTaskReminder(t.reminderAt || '');
                              setTaskRepeat(t.repeat || 'none');
                              setIsTaskModalOpen(true);
                            }}
                            className="w-8 h-8 rounded-xl bg-white/5 hover:bg-white/10 text-[var(--txt)] flex items-center justify-center transition-all border border-[var(--brd)]/10 cursor-pointer"
                            title="تعديل المهمة"
                          >
                            <Edit2 size={15} />
                          </button>
                          <button
                            onClick={() => deleteTask(t.id)}
                            className="w-8 h-8 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-rose-400 flex items-center justify-center transition-all border border-red-500/20 cursor-pointer"
                            title="حذف المهمة"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>

                      {(t.due || t.reminderAt || (t.repeat && t.repeat !== 'none')) && (
                        <div className="flex gap-2 text-[10px] text-[var(--mut)] pr-7">
                          {t.due && (
                            <span className={overdue ? 'text-rose-400 font-black bg-rose-500/10 px-2 py-0.5 rounded-md border border-rose-500/20' : 'bg-white/5 px-2 py-0.5 rounded-md'}>
                              📅 {t.due} {overdue && '(متأخرة)'}
                            </span>
                          )}
                          {t.reminderAt && (
                            <span className="bg-white/5 px-2 py-0.5 rounded-md">🔔 {t.reminderAt.replace('T', ' ')}</span>
                          )}
                          {t.repeat && t.repeat !== 'none' && (
                            <span className="bg-white/5 px-2 py-0.5 rounded-md">🔁 {t.repeat === 'daily' ? 'يومي' : 'أسبوعي'}</span>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </Card>
        </div>
      )}

      {/* SubTab: Notes */}
      {activeSub === 'notes' && (
        <div className="space-y-4">
          <div className="flex gap-1.5 mb-2">
            <button
              onClick={() => {
                setNoteShowArchived(false);
                exitNoteSelectMode();
              }}
              className={`flex-1 py-2.5 rounded-xl text-xs font-black transition-all border cursor-pointer ${
                !noteShowArchived
                  ? 'bg-gradient-to-r from-[var(--acc2)] to-[var(--acc)] text-[#12151c] border-[var(--acc)] shadow-sm'
                  : 'bg-white/5 border-[var(--brd)]/10 text-[var(--mut)]'
              }`}
            >
              🗒️ المفكرة الحالية
            </button>
            <button
              onClick={() => {
                setNoteShowArchived(true);
                exitNoteSelectMode();
              }}
              className={`flex-1 py-2.5 rounded-xl text-xs font-black transition-all border cursor-pointer ${
                noteShowArchived
                  ? 'bg-gradient-to-r from-[var(--acc2)] to-[var(--acc)] text-[#12151c] border-[var(--acc)] shadow-sm'
                  : 'bg-white/5 border-[var(--brd)]/10 text-[var(--mut)]'
              }`}
            >
              🗄️ الأرشيف والمؤرشفة
            </button>
          </div>

          {noteSelectMode && (
            <div className="bg-white/5 p-2.5 rounded-2xl flex items-center justify-between border border-[var(--brd)]/10 text-xs">
              <span className="font-bold text-[var(--txt)]">{noteSelectedIds.size} ملاحظات محدّدة</span>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={bulkArchiveNotes}
                  className="px-2.5 py-1 rounded-xl bg-[var(--acc)]/10 text-[var(--acc)] font-bold cursor-pointer"
                >
                  🗄️ أرشفة/تراجع
                </button>
                <button
                  onClick={bulkDeleteNotes}
                  className="px-2.5 py-1 rounded-xl bg-red-500/10 text-rose-400 font-bold cursor-pointer"
                >
                  🗑 حذف كلي
                </button>
                <button
                  onClick={exitNoteSelectMode}
                  className="px-2.5 py-1 rounded-xl bg-white/5 text-[var(--mut)] font-bold cursor-pointer"
                >
                  إلغاء
                </button>
              </div>
            </div>
          )}

          {/* Notes display */}
          <Card>
            <div className="flex justify-between items-center mb-3 border-b border-[var(--brd)]/5 pb-2">
              <span className="text-xs font-black text-[var(--txt)]">🗒️ ملاحظاتي المدونة ({state.personal.notes.filter(n => !!n.archived === noteShowArchived).length})</span>
            </div>

            <div className="space-y-2.5 max-h-[400px] overflow-y-auto no-scrollbar">
              {state.personal.notes.filter(n => !!n.archived === noteShowArchived).length === 0 ? (
                <div className="text-center text-xs text-[var(--mut)] py-4">
                  {noteShowArchived ? 'لا توجد ملاحظات مؤرشفة.' : 'لا توجد ملاحظات حالية. استخدم زر + العائم لإضافة ملاحظة جديدة.'}
                </div>
              ) : (
                state.personal.notes
                  .map((n, idx) => ({ ...n, _idx: idx }))
                  .filter(n => !!n.archived === noteShowArchived)
                  .sort((a, b) => {
                    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
                    return b.updatedAt.localeCompare(a.updatedAt);
                  })
                  .map(n => {
                    const isSelected = noteSelectedIds.has(n.id);
                    return (
                      <div
                        key={n.id}
                        onMouseDown={() => handleNoteTouchStart(n.id)}
                        onMouseUp={handleNoteTouchEnd}
                        onMouseLeave={handleNoteTouchEnd}
                        onTouchStart={() => handleNoteTouchStart(n.id)}
                        onTouchEnd={handleNoteTouchEnd}
                        onClick={() => handleNoteClick(n, n._idx)}
                        className={`p-3 rounded-2xl bg-white/5 border transition-all cursor-pointer ${
                          isSelected ? 'border-[var(--acc)] bg-[var(--acc)]/10 ring-2 ring-[var(--acc)]/30' : 'border-[var(--brd)]/10 hover:border-[var(--acc)]/30'
                        }`}
                      >
                        <div className="flex justify-between items-center mb-1.5">
                          <div className="flex items-center gap-2 min-w-0">
                            {noteSelectMode && (
                              <div className={`w-5 h-5 rounded-md border flex items-center justify-center text-xs ${
                                isSelected ? 'bg-[var(--acc)] border-[var(--acc)] text-black font-black' : 'border-[var(--brd)]'
                              }`}>
                                {isSelected && '✓'}
                              </div>
                            )}
                            <span className="text-xs sm:text-sm font-black text-[var(--txt)] truncate">
                              {n.pinned && '📌 '} {n.title}
                            </span>
                          </div>

                          {!noteSelectMode && (
                            <div className="flex items-center gap-1.5 flex-shrink-0" onClick={e => e.stopPropagation()}>
                              <button
                                onClick={() => togglePinNote(n.id)}
                                className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all border cursor-pointer ${
                                  n.pinned
                                    ? 'bg-amber-500/20 text-amber-400 border-amber-500/40 shadow-sm'
                                    : 'bg-white/5 hover:bg-white/10 text-[var(--mut)] border-[var(--brd)]/10'
                                }`}
                                title={n.pinned ? 'إلغاء التثبيت' : 'تثبيت الملاحظة بالرئيسية'}
                              >
                                <Pin size={15} className={n.pinned ? 'fill-amber-400 text-amber-400' : ''} />
                              </button>
                              <button
                                onClick={() => toggleArchiveNote(n.id)}
                                className="w-8 h-8 rounded-xl bg-white/5 hover:bg-white/10 text-[var(--mut)] flex items-center justify-center transition-all border border-[var(--brd)]/10 cursor-pointer"
                                title={n.archived ? 'استرجاع من الأرشيف' : 'أرشفة الملاحظة'}
                              >
                                <Archive size={15} />
                              </button>
                              <button
                                onClick={() => deleteNote(n.id)}
                                className="w-8 h-8 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-rose-400 flex items-center justify-center transition-all border border-red-500/20 cursor-pointer"
                                title="حذف الملاحظة"
                              >
                                <Trash2 size={15} />
                              </button>
                            </div>
                          )}
                        </div>

                        {n.body && (
                          <div className="text-xs text-[var(--mut)] line-clamp-2 leading-relaxed mt-1">
                            {n.body}
                          </div>
                        )}
                      </div>
                    );
                  })
              )}
            </div>
          </Card>
        </div>
      )}

      {/* Account password add/edit Modal */}
      <Modal isOpen={isAcctModalOpen} onClose={() => setIsAcctModalOpen(false)} title={editAcctId ? '✏️ تعديل الحساب' : '🔐 إضافة حساب سري جديد'}>
        <div className="space-y-3">
          <div>
            <label className="text-xs text-[var(--mut)] mb-1 block">اسم الموقع أو الخدمة</label>
            <input
              type="text"
              placeholder="مثال: Gmail, Facebook, Steam..."
              value={acctName}
              onChange={e => setAcctName(e.target.value)}
              className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] p-2.5 rounded-xl outline-none"
            />
          </div>
          <div>
            <label className="text-xs text-[var(--mut)] mb-1 block">البريد الإلكتروني أو اسم المستخدم</label>
            <input
              type="text"
              placeholder="البريد أو اليوزر..."
              value={acctEmail}
              onChange={e => setAcctEmail(e.target.value)}
              className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] p-2.5 rounded-xl outline-none"
            />
          </div>
          <div>
            <label className="text-xs text-[var(--mut)] mb-1 block">كلمة المرور السرية</label>
            <input
              type="text"
              placeholder="كلمة السر..."
              value={acctPass}
              onChange={e => setAcctPass(e.target.value)}
              className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] p-2.5 rounded-xl outline-none"
            />
            <button
              type="button"
              onClick={() => setAcctPass(generatePassword())}
              className="mt-1.5 text-[10px] font-bold text-[var(--acc)] cursor-pointer"
            >
              🎲 توليد كلمة مرور قوية
            </button>
          </div>

          <button
            onClick={saveAccount}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-[var(--acc2)] to-[var(--acc)] text-[#12151c] text-xs font-bold cursor-pointer"
          >
            {editAcctId ? '💾 حفظ التعديل' : '➕ حفظ الحساب بأمان'}
          </button>
        </div>
      </Modal>

      {/* Account details modal */}
      <Modal isOpen={isAcctDetailOpen} onClose={() => setIsAcctDetailOpen(false)} title={detailAcct ? `🔐 تفاصيل حساب: ${detailAcct.name}` : ''}>
        {detailAcct && (
          <div className="space-y-3.5">
            <div>
              <label className="text-xs text-[var(--mut)] mb-1 block">اسم المستخدم أو البريد الإلكتروني</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  readOnly
                  value={detailAcct.email || ''}
                  className="flex-1 bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] p-2.5 rounded-xl outline-none"
                />
                <button
                  onClick={() => copyToClipboard(detailAcct.email || '', 'email')}
                  className="p-2.5 rounded-xl bg-white/5 border border-[var(--brd)] text-[var(--mut)] font-bold flex items-center justify-center"
                >
                  {copiedField === 'email' ? <Check size={14} className="text-[var(--grn)]" /> : <Copy size={14} />}
                </button>
              </div>
            </div>

            <div>
              <label className="text-xs text-[var(--mut)] mb-1 block">كلمة المرور</label>
              <div className="flex gap-2">
                <input
                  type={showDetailPass ? 'text' : 'password'}
                  readOnly
                  value={pwOf(detailAcct)}
                  className="flex-1 bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] p-2.5 rounded-xl outline-none font-sans tracking-wider"
                />
                <button
                  onClick={() => setShowDetailPass(!showDetailPass)}
                  className="p-2.5 rounded-xl bg-white/5 border border-[var(--brd)] text-[var(--mut)] font-bold flex items-center justify-center"
                >
                  {showDetailPass ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
                <button
                  onClick={() => copyToClipboard(pwOf(detailAcct), 'pass')}
                  className="p-2.5 rounded-xl bg-white/5 border border-[var(--brd)] text-[var(--mut)] font-bold flex items-center justify-center"
                >
                  {copiedField === 'pass' ? <Check size={14} className="text-[var(--grn)]" /> : <Copy size={14} />}
                </button>
              </div>
            </div>

            <button
              onClick={() => addSubAccountForSite(detailAcct.name)}
              className="w-full py-2.5 rounded-xl bg-[var(--acc)]/10 hover:bg-[var(--acc)]/20 text-[var(--acc)] border border-[var(--acc)]/30 text-xs font-bold cursor-pointer transition-all"
            >
              ➕ إضافة حساب آخر لموقع {detailAcct.name}
            </button>

            <div className="flex gap-2 border-t border-[var(--brd)]/10 pt-3.5">
              <button
                onClick={() => {
                  setEditAcctId(detailAcct.id);
                  setAcctName(detailAcct.name);
                  setAcctEmail(detailAcct.email || '');
                  setAcctPass(pwOf(detailAcct));
                  setIsAcctModalOpen(true);
                }}
                className="flex-1 py-2 bg-white/5 text-[var(--txt)] border border-[var(--brd)] text-xs font-bold rounded-xl"
              >
                ✏️ تعديل الحساب
              </button>
              <button
                onClick={() => deleteAccount(detailAcct.id)}
                className="flex-1 py-2 bg-red-500/10 text-[var(--red)] border border-red-500/20 text-xs font-bold rounded-xl"
              >
                🗑 حذف كلي
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Account Group listing modal */}
      <Modal isOpen={isGroupModalOpen} onClose={() => setIsGroupModalOpen(false)} title={`🔐 حسابات موقع: ${groupName}`}>
        <div className="space-y-3">
          <div className="space-y-1.5 max-h-[250px] overflow-y-auto no-scrollbar">
            {groupAcctIds.map(id => {
              const a = state.personal.accounts.find(x => x.id === id);
              if (!a) return null;
              return (
                <div
                  key={a.id}
                  onClick={() => {
                    setDetailAcct(a);
                    setShowDetailPass(false);
                    setIsAcctDetailOpen(true);
                  }}
                  className="flex justify-between items-center p-2 rounded-xl bg-white/5 border border-[var(--brd)]/5 cursor-pointer hover:bg-white/10"
                >
                  <span className="text-xs text-[var(--txt)]">{a.email || '(بدون بريد)'}</span>
                  <ArrowLeft size={12} className="text-[var(--mut)]" />
                </div>
              );
            })}
          </div>

          <button
            onClick={() => {
              setEditAcctId(null);
              setAcctName(groupName);
              setAcctEmail('');
              setAcctPass('');
              setIsAcctModalOpen(true);
            }}
            className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[var(--acc2)] to-[var(--acc)] text-[#12151c] text-xs font-bold"
          >
            ➕ إضافة يوزر آخر لنفس الخدمة
          </button>
        </div>
      </Modal>

      {/* Task Creation Modal */}
      <Modal isOpen={isTaskModalOpen} onClose={() => setIsTaskModalOpen(false)} title={editTaskId ? '✏️ تعديل المهمة' : '📝 إضافة مهمة جديدة'}>
        <div className="space-y-3">
          <div>
            <label className="text-xs text-[var(--mut)] mb-1 block">عنوان المهمة</label>
            <input
              type="text"
              placeholder="مثال: مراجعة اختبار الرياضيات..."
              value={taskTitle}
              onChange={e => setTaskTitle(e.target.value)}
              className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] p-2.5 rounded-xl outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs text-[var(--mut)] mb-1 block font-bold">🎯 تحديد درجة الأولوية</label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setTaskPriority('high')}
                className={`py-2.5 px-2 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 border cursor-pointer ${
                  taskPriority === 'high'
                    ? 'bg-rose-500 text-white border-rose-400 ring-2 ring-rose-500/40 shadow-md'
                    : 'bg-rose-500/10 text-rose-400 border-rose-500/20 hover:bg-rose-500/20'
                }`}
              >
                <span>🔴</span>
                <span>مهم جداً</span>
              </button>

              <button
                type="button"
                onClick={() => setTaskPriority('medium')}
                className={`py-2.5 px-2 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 border cursor-pointer ${
                  taskPriority === 'medium'
                    ? 'bg-amber-500 text-slate-950 border-amber-400 ring-2 ring-amber-500/40 shadow-md'
                    : 'bg-amber-500/10 text-amber-400 border-amber-500/20 hover:bg-amber-500/20'
                }`}
              >
                <span>🟠</span>
                <span>متوسط</span>
              </button>

              <button
                type="button"
                onClick={() => setTaskPriority('low')}
                className={`py-2.5 px-2 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 border cursor-pointer ${
                  taskPriority === 'low'
                    ? 'bg-emerald-500 text-slate-950 border-emerald-400 ring-2 ring-emerald-500/40 shadow-md'
                    : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/20'
                }`}
              >
                <span>🟢</span>
                <span>عادي</span>
              </button>
            </div>
          </div>

          <div>
            <label className="text-xs text-[var(--mut)] mb-1 block">🔔 تذكير التنبيهات (اختياري)</label>
            <input
              type="datetime-local"
              value={taskReminder}
              onChange={e => setTaskReminder(e.target.value)}
              className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] p-2 rounded-xl outline-none"
            />
          </div>

          <div>
            <label className="text-xs text-[var(--mut)] mb-1 block">🔁 التكرار (اختياري)</label>
            <select
              value={taskRepeat}
              onChange={e => setTaskRepeat(e.target.value as 'none' | 'daily' | 'weekly')}
              className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] h-9 py-2 px-3 rounded-xl outline-none cursor-pointer"
            >
              <option value="none">بدون تكرار</option>
              <option value="daily">يومياً</option>
              <option value="weekly">أسبوعياً</option>
            </select>
          </div>

          <button
            onClick={saveTask}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-[var(--acc2)] to-[var(--acc)] text-[#12151c] text-xs font-bold cursor-pointer"
          >
            {editTaskId ? '💾 حفظ التعديل' : '➕ إضافة المهمة'}
          </button>
        </div>
      </Modal>

      {/* Note Edit Modal */}
      <Modal isOpen={isNoteModalOpen} onClose={() => setIsNoteModalOpen(false)} title={editNoteId ? '✏️ تعديل الملاحظة' : '🗒️ إضافة ملاحظة جديدة'}>
        <div className="space-y-3">
          <div>
            <label className="text-xs text-[var(--mut)] mb-1 block">عنوان الملاحظة</label>
            <input
              type="text"
              placeholder="العنوان المساعد..."
              value={noteTitle}
              onChange={e => setNoteTitle(e.target.value)}
              className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] p-2.5 rounded-xl outline-none"
            />
          </div>
          <div>
            <label className="text-xs text-[var(--mut)] mb-1 block">نص ومضمون التدوين</label>
            <textarea
              rows={6}
              placeholder="اكتب هنا..."
              value={noteBody}
              onChange={e => setNoteBody(e.target.value)}
              className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] p-2.5 rounded-xl outline-none"
              style={{ resize: 'vertical' }}
            />
          </div>

          <button
            onClick={saveNote}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-[var(--acc2)] to-[var(--acc)] text-[#12151c] text-xs font-bold cursor-pointer"
          >
            💾 حفظ الملاحظة
          </button>
        </div>
      </Modal>

      {/* Floating Action Button (+ FAB) */}
      <button
        onClick={handleFabClick}
        className="fixed bottom-24 left-6 z-40 w-14 h-14 rounded-full bg-gradient-to-r from-[var(--acc2)] to-[var(--acc)] text-[#12151c] flex items-center justify-center shadow-2xl hover:scale-105 active:scale-95 transition-all cursor-pointer font-black border-2 border-white/30 group"
        title={activeSub === 'accounts' ? 'إضافة حساب جديد' : activeSub === 'tasks' ? 'إضافة مهمة جديدة' : 'إضافة ملاحظة جديدة'}
      >
        <Plus size={28} className="stroke-[3] group-hover:rotate-90 transition-transform duration-300" />
      </button>
    </div>
  );
};
