/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { loadInitialState, saveStateToLocalStorage, DEFAULT_STATE, INITIAL_EMPTY_TAFAWWUQ, INITIAL_EMPTY_PERSONAL } from './defaultState';
import { AppState } from './types';
import { applyBankAutoRules, dateStr } from './utils';
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { Badge } from './components/CommonUI';
import { HomeTab } from './components/HomeTab';
import { FinanceTab } from './components/FinanceTab';
import { TafawwuqTab } from './components/TafawwuqTab';
import { PersonalTab } from './components/PersonalTab';
import { SettingsTab } from './components/SettingsTab';
import { Home, Wallet, GraduationCap, Lock, Settings, ChevronDown, ChevronUp, Sun, Moon, Camera } from 'lucide-react';

export default function App() {
  const [state, setState] = useState<AppState>(loadInitialState);
  const [activeTab, setActiveTab] = useState<'home' | 'finance' | 'tafawwuq' | 'personal' | 'settings'>('home');
  const [isNavExpanded, setIsNavExpanded] = useState(false);
  const [personalUnlocked, setPersonalUnlocked] = useState(false);
  // مفتاح فك التشفير: في الذاكرة فقط ويُمحى عند القفل
  const [personalKey, setPersonalKey] = useState<CryptoKey | null>(null);
  const [personalSub, setPersonalSub] = useState<'accounts' | 'tasks' | 'notes'>('accounts');

  const avatarInputRef = React.useRef<HTMLInputElement>(null);

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (reader.result) {
        const rawUrl = reader.result as string;
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const maxDim = 200;
          let w = img.width;
          let h = img.height;
          if (w > maxDim || h > maxDim) {
            if (w > h) {
              h = Math.round((h * maxDim) / w);
              w = maxDim;
            } else {
              w = Math.round((w * maxDim) / h);
              h = maxDim;
            }
          }
          canvas.width = Math.max(1, w);
          canvas.height = Math.max(1, h);
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            const compressedUrl = canvas.toDataURL('image/jpeg', 0.75);
            handleStateChange(prev => ({
              ...prev,
              profile: { ...prev.profile, avatar: compressedUrl }
            }));
            triggerToast('📸 تم تحديث الصورة الشخصية بأسلوب مضغوط وخفيف!');
          }
        };
        img.src = rawUrl;
      }
    };
    reader.readAsDataURL(file);
  };

  // Custom toast notification state
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastUndo, setToastUndo] = useState<(() => void) | null>(null);
  const toastTimer = React.useRef<any>(null);
  const stateRef = React.useRef<AppState>(state);
  stateRef.current = state;
  
  // Custom action confirmation modal state
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    description: string;
    onConfirm: () => void;
  } | null>(null);

  // Auto-save to localStorage + Apply theme
  useEffect(() => {
    saveStateToLocalStorage(state);

    // Apply specific theme color to html/body
    document.body.className = '';
    if (state.theme === 'light') {
      document.body.classList.add('light');
    } else if (state.theme !== 'dark') {
      document.body.classList.add(`theme-${state.theme}`);
    }
  }, [state]);

  // Lock personal space when switching tabs to prevent leaks
  useEffect(() => {
    if (activeTab !== 'personal') {
      setPersonalUnlocked(false);
      setPersonalKey(null);
    }
  }, [activeTab]);

  const triggerToast = (msg: string, undo?: () => void) => {
    clearTimeout(toastTimer.current);
    setToastMessage(msg);
    setToastUndo(undo ? () => undo : null);
    toastTimer.current = setTimeout(() => {
      setToastMessage(null);
      setToastUndo(null);
    }, undo ? 6000 : 2500);
  };

  // تنفيذ المداخيل التلقائية المستحقة (وتعويض الفائت) عند فتح التطبيق
  useEffect(() => {
    const r = applyBankAutoRules(stateRef.current);
    if (r.state !== stateRef.current) setState(r.state);
    if (r.count > 0) triggerToast(`🔁 سُجّل ${r.count} مدخول تلقائي في الحساب البنكي`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // قفل المساحة الشخصية تلقائياً عند مغادرة التطبيق أو بعد دقيقتين من الخمول
  useEffect(() => {
    const lockNow = () => {
      setPersonalUnlocked(false);
      setPersonalKey(null);
    };
    let last = Date.now();
    const bump = () => { last = Date.now(); };
    const onVisibility = () => { if (document.hidden) lockNow(); };
    const iv = setInterval(() => { if (Date.now() - last > 120000) lockNow(); }, 10000);
    document.addEventListener('visibilitychange', onVisibility);
    ['click', 'keydown', 'touchstart'].forEach(ev => document.addEventListener(ev, bump, { passive: true }));
    return () => {
      clearInterval(iv);
      document.removeEventListener('visibilitychange', onVisibility);
      ['click', 'keydown', 'touchstart'].forEach(ev => document.removeEventListener(ev, bump));
    };
  }, []);

  // تذكيرات المهام (تعمل ما دام التطبيق مفتوحاً)
  useEffect(() => {
    const tick = () => {
      const s = stateRef.current;
      const now = new Date();
      const due = s.personal.tasks.filter(t => t.reminderAt && !t.reminderFired && !t.done && new Date(t.reminderAt) <= now);
      if (due.length === 0) return;
      const hidden = s.personal.settings.lockMode === 'pin';
      const text = hidden ? `🔔 لديك ${due.length} تذكير مستحق` : `🔔 ${due[0].title}${due.length > 1 ? ` (+${due.length - 1})` : ''}`;
      try {
        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification('F7 Fusion', { body: text });
        }
      } catch (err) { /* بعض الهواتف لا تسمح بالإشعار المباشر */ }
      triggerToast(text);
      const ids = new Set(due.map(t => t.id));
      setState(prev => ({
        ...prev,
        personal: {
          ...prev.personal,
          tasks: prev.personal.tasks.map(t => (ids.has(t.id) ? { ...t, reminderFired: true } : t))
        }
      }));
    };
    tick();
    const iv = setInterval(tick, 15000);
    return () => clearInterval(iv);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // تذكير بالنسخة الاحتياطية الأسبوعية
  useEffect(() => {
    const s = stateRef.current;
    const hasData =
      Object.keys(s.spendingLog || {}).length + (s.incomeLog || []).length + s.tafawwuq.students.length +
      s.personal.accounts.length + s.personal.tasks.length + s.personal.notes.length > 0;
    if (!hasData) return;
    const last = s.lastBackupAt ? new Date(s.lastBackupAt).getTime() : 0;
    if (Date.now() - last > 7 * 24 * 3600 * 1000) {
      const t = setTimeout(() => triggerToast('💾 مرّ أكثر من أسبوع على آخر نسخة احتياطية — صدّر نسخة من الإعدادات'), 3500);
      return () => clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleStateChange = (updater: (prev: AppState) => AppState) => {
    setState(prev => updater(prev));
  };

  // Database actions: Purge/Restore
  const buildBackupBundle = (s: AppState) => {
    // If state contains a huge legacy avatar image, clean it up before exporting
    const exportState = { ...s };
    if (exportState.profile?.avatar && exportState.profile.avatar.length > 200000) {
      exportState.profile = { ...exportState.profile, avatar: undefined };
    }
    return { version: 5, date: new Date().toISOString(), ...exportState };
  };

  // داخل تطبيق أندرويد: نكتب الملف في ذاكرة التطبيق ثم نفتح قائمة المشاركة (حفظ في Drive/واتساب/الملفات)
  const saveBackupNative = async (name: string, content: string) => {
    const res = await Filesystem.writeFile({ path: name, data: content, directory: Directory.Cache, encoding: Encoding.UTF8 });
    await Share.share({ title: 'F7 Fusion — نسخة احتياطية', url: res.uri, dialogTitle: 'حفظ النسخة الاحتياطية' });
  };

  const downloadBackup = (s: AppState, prefix = 'f7fusion-backup') => {
    const name = `${prefix}-${dateStr(new Date())}.json`;
    // Use minified JSON without line breaks to keep file size tiny
    const json = JSON.stringify(buildBackupBundle(s));
    if (Capacitor.isNativePlatform()) {
      saveBackupNative(name, json).catch(() => triggerToast('⚠️ تعذّر حفظ النسخة الاحتياطية'));
      return;
    }
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
  };

  const markBackupDone = () => setState(prev => ({ ...prev, lastBackupAt: new Date().toISOString() }));

  const handleExport = () => {
    downloadBackup(state);
    markBackupDone();
    triggerToast('📤 تم تصدير النسخة الاحتياطية بنجاح بحجم خفيف جداً!');
  };

  const handleShare = async () => {
    try {
      if (Capacitor.isNativePlatform()) {
        await saveBackupNative(`f7fusion-backup-${dateStr(new Date())}.json`, JSON.stringify(buildBackupBundle(state)));
        markBackupDone();
        triggerToast('📤 تمت مشاركة النسخة الاحتياطية');
        return;
      }
      const file = new File(
        [JSON.stringify(buildBackupBundle(state))],
        `f7fusion-backup-${dateStr(new Date())}.json`,
        { type: 'application/json' }
      );
      const nav = navigator as any;
      if (nav.canShare && nav.canShare({ files: [file] })) {
        await nav.share({ files: [file], title: 'F7 Fusion — نسخة احتياطية' });
        markBackupDone();
        triggerToast('📤 تمت مشاركة النسخة الاحتياطية');
      } else {
        triggerToast('⚠️ المشاركة غير مدعومة في هذا المتصفح — استخدم «تصدير JSON»');
      }
    } catch (err) {
      /* ألغى المستخدم المشاركة */
    }
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target?.result as string);
        if (!data || typeof data !== 'object' || !data.profile) {
          triggerToast('❌ ملف النسخة الاحتياطية غير صالح أو تالف');
          return;
        }
        const newer = typeof data.version === 'number' && data.version > 5;
        setConfirmModal({
          isOpen: true,
          title: '📥 استبدال البيانات الحالية',
          description: `سيتم استبدال بياناتك الحالية بمحتوى الملف${data.date ? ` (بتاريخ ${String(data.date).slice(0, 10)})` : ''}. سيُنزَّل أولاً ملف نسخة احتياطية تلقائي لحالتك الحالية للاحتياط.${newer ? ' تنبيه: إصدار الملف أحدث من التطبيق وقد لا تُستعاد بعض الحقول.' : ''} هل تريد المتابعة؟`,
          onConfirm: () => {
            downloadBackup(stateRef.current, 'f7fusion-before-import');
            setState(prev => {
              const next = { ...prev };
              const keys: Array<keyof AppState> = [
                'profile', 'theme', 'budget', 'monthStartDay', 'homeCardOrder', 'homeCardHidden',
                'homeCardIcons', 'homeCardColors',
                'expenseMode', 'products', 'spendingLog', 'cashSpendLog', 'categories',
                'categorySpendLog', 'incomeLog', 'loans', 'vault', 'vaultLoans', 'bank', 'bankAutoRules'
              ];
              keys.forEach(k => {
                if (data[k] !== undefined) {
                  (next as any)[k] = data[k];
                }
              });
              // دمج مع القيم الافتراضية حتى لا تنكسر الواجهة إن كانت النسخة قديمة وينقصها بعض الحقول
              if (data.tafawwuq) {
                next.tafawwuq = {
                  ...prev.tafawwuq,
                  ...data.tafawwuq,
                  settings: { ...prev.tafawwuq.settings, ...(data.tafawwuq.settings || {}) }
                };
              }
              if (data.personal) {
                next.personal = {
                  ...prev.personal,
                  ...data.personal,
                  settings: { ...prev.personal.settings, ...(data.personal.settings || {}) }
                };
              }
              return next;
            });
            setPersonalUnlocked(false);
            setPersonalKey(null);
            setConfirmModal(null);
            triggerToast('📥 تم استيراد واستعادة كامل البيانات بنجاح!');
          }
        });
      } catch (err) {
        triggerToast('❌ خطأ تالف في قراءة ملف JSON');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const clearFinanceData = () => {
    setConfirmModal({
      isOpen: true,
      title: '⚠️ حذف بيانات مصروفاتي والمالية',
      description: 'سيتم مسح كل شيء في ميزانياتك ومصاريفك ومدخولاتك والبنك والخزانة والقروض تماماً. هل أنت متأكد؟',
      onConfirm: () => {
        try {
          localStorage.removeItem('hisab_v1');
        } catch (e) {}
        setState(prev => {
          const next: AppState = {
            ...prev,
            spendingLog: {},
            cashSpendLog: {},
            categories: [],
            categorySpendLog: [],
            incomeLog: [],
            loans: [],
            vault: { balance: 0, log: [] },
            vaultLoans: [],
            bank: { balance: 0, log: [] },
            bankAutoRules: []
          };
          saveStateToLocalStorage(next);
          return next;
        });
        setConfirmModal(null);
        triggerToast('🧹 تم حذف وتصفير بيانات المصروفات والمالية');
      }
    });
  };

  const clearTutoringData = () => {
    setConfirmModal({
      isOpen: true,
      title: '⚠️ حذف بيانات دروسي الخصوصية',
      description: 'سيتم مسح كل الأفواج، التلاميذ، حصص الحضور والغياب والمستحقات تماماً. هل أنت متأكد؟',
      onConfirm: () => {
        try {
          localStorage.removeItem('tutoring-app-data');
        } catch (e) {}
        const freshEmptyTaf = JSON.parse(JSON.stringify(INITIAL_EMPTY_TAFAWWUQ));
        setState(prev => {
          const next = {
            ...prev,
            tafawwuq: freshEmptyTaf
          };
          saveStateToLocalStorage(next);
          return next;
        });
        setConfirmModal(null);
        triggerToast('🧹 تم حذف وتصفير بيانات دروسي الخصوصية بنجاح');
      }
    });
  };

  const clearPersonalData = () => {
    setConfirmModal({
      isOpen: true,
      title: '⚠️ حذف بيانات مساحتي الشخصية',
      description: 'سيتم مسح جميع الحسابات، والمهام الشخصية، والملاحظات المشفرة تماماً. هل أنت متأكد؟',
      onConfirm: () => {
        try {
          localStorage.removeItem('f7fusion-personal');
        } catch (e) {}
        const freshEmptyPers = JSON.parse(JSON.stringify(INITIAL_EMPTY_PERSONAL));
        setState(prev => {
          const next = {
            ...prev,
            personal: freshEmptyPers
          };
          saveStateToLocalStorage(next);
          return next;
        });
        setConfirmModal(null);
        triggerToast('🧹 تم حذف وتصفير بيانات مساحتي الشخصية بنجاح');
      }
    });
  };

  const clearHomeData = () => {
    setConfirmModal({
      isOpen: true,
      title: '⚠️ إعادة إعدادات الصفحة الرئيسية',
      description: 'سيتم استعادة الترتيب والأيقونات والألوان الافتراضية لبطاقات الصفحة الرئيسية. هل أنت متأكد؟',
      onConfirm: () => {
        setState(prev => ({
          ...prev,
          homeCardOrder: ['fin', 'taf', 'ovw'],
          homeCardHidden: {},
          homeCardIcons: {},
          homeCardColors: {}
        }));
        setConfirmModal(null);
        triggerToast('🔄 تم استعادة ترتيب وإعدادات البطاقات الرئيسية');
      }
    });
  };

  const factoryResetAll = () => {
    setConfirmModal({
      isOpen: true,
      title: '🚨 إعادة ضبط المصنع الكاملة',
      description: 'سيتم مسح كلي لكافة بيانات التطبيق (المصروفات، الدروس، الحسابات، المهام، الملاحظات) والعودة للوضع الأول تماماً. هل أنت متأكد؟',
      onConfirm: () => {
        localStorage.clear();
        setState(DEFAULT_STATE);
        setConfirmModal(null);
        triggerToast('✨ تم إعادة ضبط التطبيق للوضع الأول');
        window.location.reload();
      }
    });
  };

  const navigationItems = [
    { id: 'home', label: 'الرئيسية والملخص المالي', icon: Home, desc: 'لوحة التحكم والموجز المالي العام' },
    { id: 'finance', label: 'إدارة المصروفات والحسابات', icon: Wallet, desc: 'المصروفات اليومية والادخار والبنك' },
    { id: 'tafawwuq', label: 'التفوق التعليمي والدروس', icon: GraduationCap, desc: 'جدول الحصص والطلبة والمستحقات' },
    { id: 'personal', label: 'المساحة والمهام الشخصية', icon: Lock, desc: 'المهام الذكية والمفكرة المشفرة' },
    { id: 'settings', label: 'خيارات وإعدادات النظام', icon: Settings, desc: 'النسخ الاحتياطي ومسح البيانات والمظهر' },
  ] as const;

  return (
    <div className="min-h-screen pb-28 flex flex-col justify-between transition-colors duration-500 relative overflow-hidden">
      {/* Dynamic Ambient Background Orbs */}
      <div className="absolute top-[-20%] left-[-30%] w-[90vw] h-[90vw] max-w-[600px] rounded-full bg-[var(--acc)]/3 blur-[120px] pointer-events-none z-0 animate-pulse" />
      <div className="absolute bottom-[-10%] right-[-20%] w-[80vw] h-[80vw] max-w-[500px] rounded-full bg-[var(--pur)]/3 blur-[120px] pointer-events-none z-0" />

      {/* Compact Header with solid clean background */}
      <header className="bg-[var(--bg)] border-b border-[var(--brd)] py-2 px-4 sticky top-0 z-40 transition-all duration-300 shadow-sm">
        <div className="max-w-lg mx-auto flex items-center justify-between" dir="rtl">
          <div className="flex items-center gap-2.5">
            <input
              type="file"
              ref={avatarInputRef}
              onChange={handleAvatarUpload}
              accept="image/*"
              className="hidden"
            />
            <div
              onClick={() => avatarInputRef.current?.click()}
              className="relative w-9 h-9 rounded-full bg-gradient-to-tr from-[var(--acc)] to-[var(--acc2)] flex items-center justify-center text-[var(--bg)] font-black text-xs shadow-md uppercase select-none border border-[var(--brd)] cursor-pointer group overflow-hidden flex-shrink-0"
              title="انقر لتغيير الصورة الشخصية"
            >
              {state.profile.avatar ? (
                <img src={state.profile.avatar} alt="Avatar" className="w-full h-full object-cover" />
              ) : (
                <span>{(state.profile.name || 'محمد').trim().substring(0, 2)}</span>
              )}
              <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                <Camera size={13} className="text-white" />
              </div>
            </div>

            <div className="text-right">
              <h1 className="text-xs sm:text-sm font-black text-[var(--txt)] tracking-tight leading-none">
                {state.profile.name || 'محمد'}
              </h1>
              <span className="text-[10px] text-[var(--mut)] font-bold mt-0.5 block">
                {new Date().toLocaleDateString('ar-DZ', { weekday: 'short', day: 'numeric', month: 'short' })}
              </span>
            </div>
          </div>
          
          <div className="flex items-center gap-1.5">
            {/* Theme Toggle (Night / Day) */}
            <button
              onClick={() => handleStateChange(prev => ({ ...prev, theme: prev.theme.startsWith('light') || prev.theme === 'light' ? 'dark' : 'light' }))}
              className="p-1.5 rounded-lg border border-[var(--brd)] bg-[var(--sur2)] text-[var(--txt)] hover:bg-[var(--sur)] transition-all cursor-pointer shadow-sm"
              title={state.theme.startsWith('light') || state.theme === 'light' ? 'تغيير إلى الوضع الليلي' : 'تغيير إلى الوضع النهاري'}
            >
              {state.theme.startsWith('light') || state.theme === 'light' ? <Moon size={16} className="text-indigo-400" /> : <Sun size={16} className="text-amber-400" />}
            </button>

            {/* Settings Trigger */}
            <button
              onClick={() => setActiveTab('settings')}
              className={`p-1.5 rounded-lg border transition-all cursor-pointer ${
                activeTab === 'settings'
                  ? 'bg-[var(--acc)] text-[var(--bg)] border-[var(--acc)]/20 shadow-md scale-[1.04]'
                  : 'bg-[var(--sur2)] text-[var(--mut)] hover:text-[var(--txt)] border-[var(--brd)]'
              }`}
              title="الإعدادات"
            >
              <Settings size={16} className={activeTab === 'settings' ? 'animate-spin' : ''} />
            </button>
          </div>
        </div>
      </header>

      {/* Main Pages Container with lightweight opacity fade transition (NO horizontal slide) */}
      <main className="flex-1 max-w-lg w-full mx-auto p-4 sm:p-5 relative z-10">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.12 }}
          >
            {activeTab === 'home' && (
              <HomeTab
                state={state}
                onChangeState={handleStateChange}
                onNavigate={setActiveTab}
                onSetPersonalSub={setPersonalSub}
              />
            )}
            {activeTab === 'finance' && (
              <FinanceTab
                state={state}
                onChangeState={handleStateChange}
                toast={triggerToast}
              />
            )}
            {activeTab === 'tafawwuq' && (
              <TafawwuqTab
                state={state}
                onChangeState={handleStateChange}
                toast={triggerToast}
              />
            )}
            {activeTab === 'personal' && (
              <PersonalTab
                state={state}
                onChangeState={handleStateChange}
                toast={triggerToast}
                personalUnlocked={personalUnlocked}
                onSetPersonalUnlocked={setPersonalUnlocked}
                personalKey={personalKey}
                onSetPersonalKey={setPersonalKey}
                activeSub={personalSub}
                onSetPersonalSub={setPersonalSub}
              />
            )}
            {activeTab === 'settings' && (
              <SettingsTab
                state={state}
                onChangeState={handleStateChange}
                toast={triggerToast}
                onClearFinance={clearFinanceData}
                onClearTutoring={clearTutoringData}
                onClearPersonal={clearPersonalData}
                onClearHome={clearHomeData}
                onFactoryReset={factoryResetAll}
                onExport={handleExport}
                onImport={handleImport}
                onShare={handleShare}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Custom Toast */}
      {toastMessage && (
        <div className="fixed bottom-12 left-1/2 -translate-x-1/2 z-50 pointer-events-none">
          <div className={`bg-[var(--acc)] text-[var(--bg)] px-4 py-2 rounded-xl shadow-xl text-xs font-black select-none text-center whitespace-nowrap border border-[var(--acc2)]/20${toastUndo ? ' pointer-events-auto flex items-center gap-3' : ''}`}>
            <span>{toastMessage}</span>
            {toastUndo && (
              <button
                onClick={() => { toastUndo(); setToastMessage(null); setToastUndo(null); }}
                className="px-2 py-0.5 rounded-lg bg-[var(--bg)]/20 border border-[var(--bg)]/30 text-[11px] font-black cursor-pointer"
              >
                تراجع
              </button>
            )}
          </div>
        </div>
      )}

      {/* Confirmation Overlays */}
      {confirmModal?.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setConfirmModal(null)} />
          <div className="relative w-full max-w-xs bg-[var(--bg-modal)] border border-[var(--brd)] rounded-2xl p-6 shadow-2xl z-10 text-center space-y-4" dir="rtl">
            <h3 className="text-sm font-black text-[var(--txt)]">{confirmModal.title}</h3>
            <p className="text-[11px] text-[var(--mut)] leading-relaxed">{confirmModal.description}</p>
            <div className="flex gap-2.5 pt-1">
              <button
                onClick={() => setConfirmModal(null)}
                className="flex-1 py-2.5 rounded-xl bg-[var(--sur2)] border border-[var(--brd)] text-xs font-bold text-[var(--txt)] cursor-pointer"
              >
                إلغاء
              </button>
              <button
                onClick={confirmModal.onConfirm}
                className="flex-1 py-2.5 rounded-xl bg-[var(--red)] text-white text-xs font-bold cursor-pointer"
              >
                حذف كلي
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Translucent Sleek Floating Bottom Navigation Bar */}
      <div className="fixed bottom-3.5 left-3.5 right-3.5 z-40 select-none max-w-md mx-auto" dir="rtl">
        <nav className="bg-[var(--bg-modal)]/75 backdrop-blur-xl border border-[var(--brd)] rounded-[26px] p-1.5 shadow-[0_12px_36px_rgba(0,0,0,0.3)]">
          <div className="grid grid-cols-4 gap-1.5">
            {navigationItems.filter(item => item.id !== 'settings').map((item) => {
              const isActive = activeTab === item.id;
              const IconComp = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex flex-col items-center justify-center gap-1 py-2 rounded-[20px] transition-all duration-200 cursor-pointer ${
                    isActive
                      ? 'bg-[var(--acc)] text-[var(--bg)] font-black shadow-md scale-[1.02]'
                      : 'text-[var(--mut)] hover:text-[var(--txt)] hover:bg-[var(--sur2)]/60'
                  }`}
                >
                  <IconComp size={17} className={isActive ? 'stroke-[2.5]' : 'stroke-[2]'} />
                  <span className="text-[10px] font-black tracking-tight leading-none">
                    {item.id === 'home' && 'الرئيسية'}
                    {item.id === 'finance' && 'مصروفاتي'}
                    {item.id === 'tafawwuq' && 'دروسي'}
                    {item.id === 'personal' && 'مساحتي'}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
}
