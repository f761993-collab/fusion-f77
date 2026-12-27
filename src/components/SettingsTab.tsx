/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { cryptoAvailable, hashPin, deriveKey, setupPin, removeEncryption } from '../secure';
import { Card, TabBar } from './CommonUI';
import { AppState } from '../types';
import { MONTHS, TAF_MONTHS } from '../utils';
import { Trash2, FileDown, FileUp, ShieldAlert, Sparkles, User, HelpCircle, Bell, Lock, Eye, EyeOff, ArrowUp, ArrowDown, LayoutGrid } from 'lucide-react';

interface SettingsTabProps {
  state: AppState;
  onChangeState: (updater: (prev: AppState) => AppState) => void;
  toast: (msg: string) => void;
  onClearFinance: () => void;
  onClearTutoring: () => void;
  onClearPersonal: () => void;
  onClearHome: () => void;
  onFactoryReset: () => void;
  onExport: () => void;
  onImport: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onShare?: () => void;
}

export const SettingsTab: React.FC<SettingsTabProps> = ({
  state,
  onChangeState,
  toast,
  onClearFinance,
  onClearTutoring,
  onClearPersonal,
  onClearHome,
  onFactoryReset,
  onExport,
  onImport,
  onShare
}) => {
  const [activeSub, setActiveSub] = useState<string>('t-pages');
  const [activePageSub, setActivePageSub] = useState<string>('p-fin');

  // Input states
  const [profileName, setProfileName] = useState(state.profile.name);
  const [budgetLimit, setBudgetLimit] = useState(String(state.budget));
  const [monthStartDay, setMonthStartDay] = useState(String(state.monthStartDay));

  // Tutoring prices
  const [defaultTafPrice, setDefaultTafPrice] = useState(String(state.tafawwuq.settings.defaultPrice));
  const [sessionsPerPkg, setSessionsPerPkg] = useState(String(state.tafawwuq.settings.sessionsPerPackage));

  // Lock code setting
  const [lockMode, setLockMode] = useState(state.personal.settings.lockMode);
  const [lockPin, setLockPin] = useState('');
  const [currentPinInput, setCurrentPinInput] = useState('');
  const [homeShowPriority, setHomeShowPriority] = useState(state.personal.settings.homeShowPriority || 'high');

  // Methods
  const saveProfileName = () => {
    if (!profileName.trim()) {
      toast('⚠️ يرجى كتابة اسم صحيح');
      return;
    }
    onChangeState(prev => ({
      ...prev,
      profile: {
        ...prev.profile,
        name: profileName.trim()
      }
    }));
    toast('✅ تم تحديث اسم المستخدم بنجاح');
  };

  const saveFinanceSettings = () => {
    const budgetVal = Number(budgetLimit);
    const startDayVal = Number(monthStartDay);
    if (!budgetVal || startDayVal < 1 || startDayVal > 28) {
      toast('❌ يرجى فحص المدخلات (اليوم بين 1 و 28)');
      return;
    }
    onChangeState(prev => ({
      ...prev,
      budget: budgetVal,
      monthStartDay: startDayVal
    }));
    toast('✅ تم حفظ الإعدادات المالية');
  };

  const saveTutoringSettings = () => {
    const defaultP = Number(defaultTafPrice);
    const perPkg = Number(sessionsPerPkg);
    if (!defaultP || !perPkg || perPkg <= 0) {
      toast('❌ يرجى إدخال أرقام صحيحة');
      return;
    }
    onChangeState(prev => ({
      ...prev,
      tafawwuq: {
        ...prev.tafawwuq,
        settings: {
          ...prev.tafawwuq.settings,
          defaultPrice: defaultP,
          sessionsPerPackage: perPkg
        }
      }
    }));
    toast('✅ تم حفظ إعدادات الدروس');
  };

  const savePersonalSettings = async () => {
    const cur = state.personal.settings;
    const hasPin = cur.lockMode === 'pin' && (!!cur.pinHash || !!cur.lockPin);
    const newPin = lockPin.trim();
    const entered = currentPinInput.trim();

    // التحقق من الرمز الحالي (إلزامي لتعديل الأمان أو إلغائه)
    let oldKey: CryptoKey | null = null;
    if (hasPin) {
      let ok = false;
      try {
        if (cur.pinHash && cur.pinSalt && cur.keySalt) {
          ok = (await hashPin(entered, cur.pinSalt)) === cur.pinHash;
          if (ok) oldKey = await deriveKey(entered, cur.keySalt);
        } else {
          ok = entered === cur.lockPin;
        }
      } catch (e) {
        toast('⚠️ التشفير يتطلب اتصالاً آمناً (HTTPS)');
        return;
      }
      if (!ok) {
        toast('❌ الرمز السري الحالي غير صحيح! يلزم إدخال الرمز الحالي لتعديل الأمان أو إلغائه.');
        return;
      }
    }

    if (lockMode === 'pin') {
      if (!hasPin && !newPin) {
        toast('⚠️ يرجى تعيين الرمز السري PIN الجديد أولاً');
        return;
      }
      if (newPin && newPin.length < 4) {
        toast('⚠️ الرمز السري يجب ألا يقل عن 4 أرقام');
        return;
      }
      if (!cryptoAvailable()) {
        toast('⚠️ التشفير يتطلب اتصالاً آمناً (HTTPS)');
        return;
      }
    }

    try {
      let accounts = state.personal.accounts;
      let settings: typeof cur;

      if (lockMode === 'pin') {
        // رمز جديد، أو ترحيل رمز قديم نصي إلى بصمة مشفّرة
        const pinToSet = newPin || (cur.pinHash ? '' : entered);
        if (pinToSet) {
          const r = await setupPin(pinToSet, accounts, oldKey);
          accounts = r.accounts;
          settings = { homeShowPriority, lockMode: 'pin', pinHash: r.pinHash, pinSalt: r.pinSalt, keySalt: r.keySalt };
        } else {
          settings = { ...cur, homeShowPriority, lockMode: 'pin' };
        }
      } else {
        // إلغاء القفل: تُفك كلمات المرور إلى نص عادي
        if (hasPin) accounts = await removeEncryption(accounts, oldKey);
        settings = { homeShowPriority, lockMode: 'none' };
      }

      onChangeState(prev => ({
        ...prev,
        personal: { ...prev.personal, accounts, settings }
      }));
      setCurrentPinInput('');
      setLockPin('');
      toast('✅ تم حفظ خيارات الأمان والرمز السري بنجاح');
    } catch (e) {
      toast('⚠️ تعذّر تطبيق التشفير — لم يتغيّر شيء');
    }
  };

  const toggleHomeCard = (cardId: string) => {
    onChangeState(prev => {
      const currentHidden = prev.homeCardHidden || {};
      const isCurrentlyHidden = !!currentHidden[cardId];
      return {
        ...prev,
        homeCardHidden: {
          ...currentHidden,
          [cardId]: !isCurrentlyHidden
        }
      };
    });
    toast('✅ تم تحديث عناصر الشاشة الرئيسية');
  };

  const moveHomeCard = (cardId: string, direction: 'up' | 'down') => {
    const defaultOrder = ['growth', 'fin', 'taf', 'ovw', 'ptask', 'pnote'];
    const currentOrder = state.homeCardOrder && state.homeCardOrder.length
      ? [...state.homeCardOrder]
      : defaultOrder;

    defaultOrder.forEach(id => {
      if (!currentOrder.includes(id)) currentOrder.push(id);
    });

    const idx = currentOrder.indexOf(cardId);
    if (idx === -1) return;

    const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= currentOrder.length) return;

    const temp = currentOrder[idx];
    currentOrder[idx] = currentOrder[targetIdx];
    currentOrder[targetIdx] = temp;

    onChangeState(prev => ({
      ...prev,
      homeCardOrder: currentOrder
    }));
    toast('🔃 تم تغيير ترتيب البطاقة بنجاح');
  };

  const handleRequestNotif = () => {
    if (!('Notification' in window)) {
      toast('❌ المتصفح الحالي لا يدعم التنبيهات');
      return;
    }
    Notification.requestPermission().then(permission => {
      toast(permission === 'granted' ? '🔔 تم منح الإذن بنجاح!' : '⚠️ لم يتم منح الإذن');
    });
  };

  const changelog = [
    {
      v: '3.2',
      d: '2026-08-01',
      items: [
        '⚡ إلغاء التنقل الثقيل بين صفحات وتبويبات التطبيق: استجابة فورية وسريعة بدون أي اهتزاز للواجهة',
        '💵 ومضات النقدية عند الإضافة: عند النقر على أي قطعة نقدية تومض البطاقة فوراً لتأكيد تسجيل الإضافة بنجاح',
        '🔄 عكس اتجاه رسم سجل الإنفاق اليومي (30 يوماً): أصبح يتجه من اليمين إلى اليسار ليتوافق تماماً مع القراءة العربية',
        '☀️ باقة ثيمات النهار المتنوعة: إضافة باقة ثيمات النظام النهاري (النهاري الدافئ، الناصع الثلجي، الشمسي الذهبي، والنعناعي الهادئ)',
        '🎛️ التحكم الكامل ببطاقات الصفحة الرئيسية: إمكانية إظهار وإخفاء وترتيب جميع بطاقات الصفحة الرئيسية صعوداً ونزولاً',
        '🔒 حماية وتأكيد رمز PIN في الأمان: اشتراط إدخال الرمز السري الحالي أولاً قبل السماح بتعديل أو إلغاء الأمان',
        '📱 شريط علوي وسفلي عصري ومقلص: تقليص الشريط العلوي لترشيد مساحة الشاشة وتصميم شريط سفلي عائم عالي الأناقة'
      ]
    },
    {
      v: '3.1',
      d: '2026-07-20',
      items: [
        '✅ الحضور أصبحت تبويبة مستقلة عن التلاميذ، تفتح تلقائياً'
      ]
    }
  ];

  return (
    <div className="space-y-4" dir="rtl">
      {/* Settings Main Navigation - 3 Main Tabs */}
      <TabBar
        tabs={[
          { id: 't-pages', label: '📄 إعدادات الصفحات' },
          { id: 't-style', label: '🎨 الشكل والمظهر' },
          { id: 't-data', label: '💾 البيانات والتحديثات' }
        ]}
        activeTab={activeSub}
        onChange={setActiveSub}
        className="mb-1 bg-white/5 p-1 rounded-xl"
      />

      {/* Main Tab 1: Pages Settings (with per-page subtabs) */}
      {activeSub === 't-pages' && (
        <div className="space-y-4">
          {/* Per-Page Subtabs Navigation */}
          <TabBar
            tabs={[
              { id: 'p-fin', label: '💰 المالية' },
              { id: 'p-taf', label: '🎓 الدروس الخصوصية' },
              { id: 'p-home', label: '🏠 الرئيسية' },
              { id: 'p-pers', label: '🔒 مساحتي والأمان' }
            ]}
            activeTab={activePageSub}
            onChange={setActivePageSub}
            className="mb-2 bg-[var(--sur2)]/60 p-1 rounded-lg text-xs"
          />

          {/* Page Subtab: Finance */}
          {activePageSub === 'p-fin' && (
            <div className="space-y-4">
              {/* Expense mode */}
              <Card>
                <div className="text-xs font-black text-[var(--txt)] mb-2.5">🛒 نظام تسجيل المصروفات الافتراضي</div>
                <div className="grid grid-cols-3 gap-2 mb-3">
                  {(['product', 'cash', 'category'] as const).map(mode => (
                    <button
                      key={mode}
                      onClick={() => {
                        onChangeState(prev => ({ ...prev, expenseMode: mode }));
                        toast('✅ تم تحديث نظام التسجيل');
                      }}
                      className={`py-3.5 rounded-xl border flex flex-col items-center gap-1 cursor-pointer transition-all ${
                        state.expenseMode === mode
                          ? 'bg-[var(--sur2)] border-[var(--acc)] text-[var(--acc)]'
                          : 'bg-white/5 border-[var(--brd)]/5 text-[var(--mut)]'
                      }`}
                    >
                      <span className="text-xl">
                        {mode === 'product' ? '🛒' : mode === 'cash' ? '💵' : '🗂️'}
                      </span>
                      <span className="text-[10px] font-bold">
                        {mode === 'product' ? 'المنتجات' : mode === 'cash' ? 'النقد' : 'الفئات'}
                      </span>
                    </button>
                  ))}
                </div>
                <p className="text-[10px] text-[var(--mut)] leading-relaxed">
                  يمكنك التبديل بين هذه الأنظمة الثلاث في أي وقت دون ضياع السجلات السابقة. كل يوم يبقى محفوظاً على النظام الذي استخدم فيه.
                </p>
              </Card>

              {/* Finance Budget */}
              <Card>
                <div className="text-xs font-black text-[var(--txt)] mb-2.5">💰 سقف الإنفاق والميزانية اليومية</div>
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] text-[var(--mut)] mb-1 block">الحد الأقصى (دج)</label>
                      <input
                        type="number"
                        value={budgetLimit}
                        onChange={e => setBudgetLimit(e.target.value)}
                        className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] p-2 rounded-xl outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-[var(--mut)] mb-1 block">يوم بداية الشهر المالي (1-28)</label>
                      <input
                        type="number"
                        min="1"
                        max="28"
                        value={monthStartDay}
                        onChange={e => setMonthStartDay(e.target.value)}
                        className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] p-2 rounded-xl outline-none"
                      />
                    </div>
                  </div>

                  <button
                    onClick={saveFinanceSettings}
                    className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[var(--acc2)] to-[var(--acc)] text-[#12151c] text-xs font-bold cursor-pointer"
                  >
                    💾 حفظ الإعدادات المالية
                  </button>
                </div>
              </Card>
            </div>
          )}

          {/* Page Subtab: Tutoring */}
          {activePageSub === 'p-taf' && (
            <Card>
              <div className="text-xs font-black text-[var(--txt)] mb-2.5">🎓 قيم وأجور الدروس الخصوصية</div>
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] text-[var(--mut)] mb-1 block">السعر الافتراضي لكل باقة (دج)</label>
                    <input
                      type="number"
                      value={defaultTafPrice}
                      onChange={e => setDefaultTafPrice(e.target.value)}
                      className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] p-2.5 rounded-xl outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-[var(--mut)] mb-1 block">عدد حصص الباقة (افتراضياً 4)</label>
                    <input
                      type="number"
                      min="1"
                      value={sessionsPerPkg}
                      onChange={e => setSessionsPerPkg(e.target.value)}
                      className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] p-2.5 rounded-xl outline-none"
                    />
                  </div>
                </div>

                <button
                  onClick={saveTutoringSettings}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[var(--acc2)] to-[var(--acc)] text-[#12151c] text-xs font-bold cursor-pointer"
                >
                  💾 حفظ أجور الحصص
                </button>
              </div>
            </Card>
          )}

          {/* Page Subtab: Home Page Settings */}
          {activePageSub === 'p-home' && (
            <Card>
              <div className="flex items-center justify-between mb-3 border-b border-[var(--brd)] pb-2">
                <div className="flex items-center gap-1.5 text-xs font-black text-[var(--txt)]">
                  <LayoutGrid size={15} className="text-[var(--acc)]" />
                  <span>🎛️ تخصيص وإخفاء وترتيب بطاقات الصفحة الرئيسية</span>
                </div>
                <button
                  onClick={() => {
                    onChangeState(prev => ({
                      ...prev,
                      homeCardOrder: ['growth', 'fin', 'taf', 'ovw', 'ptask', 'pnote'],
                      homeCardHidden: {},
                      homeCardIcons: {},
                      homeCardColors: {}
                    }));
                    toast('🔄 تم استعادة الإعدادات الافتراضية للبطاقات');
                  }}
                  className="text-[10px] text-[var(--acc)] hover:underline cursor-pointer font-bold"
                >
                  تصفير الترتيب والألوان
                </button>
              </div>
              
              <p className="text-[10px] text-[var(--mut)] mb-3">
                يمكنك رفع وخفض البطاقات، اختيار أيقونة إيموجي مميزة ولون خاص لكل بطاقة، أو إخفائها تماماً.
              </p>

              <div className="space-y-3">
                {(() => {
                  const baseCardsMap: Record<string, { title: string; defaultIcon: string; defaultColor: string }> = {
                    growth: { title: 'لوحة مؤشرات النمو والادخار', defaultIcon: '📈', defaultColor: '#10b981' },
                    fin: { title: 'بطاقة استهلاك الميزانية اليومية', defaultIcon: '💵', defaultColor: '#10b981' },
                    taf: { title: 'بطاقة التفوق وخطة التعليم', defaultIcon: '🎓', defaultColor: '#8b5cf6' },
                    ovw: { title: 'موجز المداخيل والخزائن البنكية', defaultIcon: '🏦', defaultColor: '#f59e0b' },
                    ptask: { title: 'بطاقة المهام والتنبيهات المستحقة', defaultIcon: '📋', defaultColor: '#f43f5e' },
                    pnote: { title: 'بطاقة الملاحظات المهمة المثبتة', defaultIcon: '📌', defaultColor: '#d97706' }
                  };
                  const defaultOrder = ['growth', 'fin', 'taf', 'ovw', 'ptask', 'pnote'];
                  const cardOrder = state.homeCardOrder && state.homeCardOrder.length ? state.homeCardOrder : defaultOrder;
                  
                  const sortedIds = [...cardOrder];
                  defaultOrder.forEach(id => {
                    if (!sortedIds.includes(id)) sortedIds.push(id);
                  });

                  const availableIcons = ['📈', '💵', '🎓', '🏦', '📋', '📌', '🚀', '💎', '⚡', '🎯', '🌟', '💰', '📖', '🛡️', '🔥', '👑', '📊', '💼'];
                  const availableColors = [
                    { name: 'زمردي', hex: '#10b981' },
                    { name: 'أزرق', hex: '#3b82f6' },
                    { name: 'بنفسجي', hex: '#8b5cf6' },
                    { name: 'وردي', hex: '#f43f5e' },
                    { name: 'ذهبي', hex: '#f59e0b' },
                    { name: 'فيروزي', hex: '#14b8a6' },
                    { name: 'برتقالي', hex: '#f97316' },
                    { name: 'أحمر', hex: '#ef4444' },
                  ];

                  return sortedIds.map((id, index) => {
                    const cardConfig = baseCardsMap[id] || { title: id, defaultIcon: '⚡', defaultColor: '#10b981' };
                    const isHidden = !!state.homeCardHidden?.[id];
                    const currentIcon = state.homeCardIcons?.[id] || cardConfig.defaultIcon;
                    const currentColor = state.homeCardColors?.[id] || cardConfig.defaultColor;

                    return (
                      <div
                        key={id}
                        className={`p-3 rounded-2xl border transition-all space-y-2.5 ${
                          isHidden
                            ? 'bg-red-500/5 border-red-500/20 opacity-60'
                            : 'bg-white/5 border-[var(--brd)]/15 shadow-2xs'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span
                              className="w-8 h-8 rounded-xl flex items-center justify-center text-base shadow-sm border border-white/10"
                              style={{ backgroundColor: `${currentColor}25`, borderColor: `${currentColor}50`, color: currentColor }}
                            >
                              {currentIcon}
                            </span>
                            <span className={`text-xs font-black ${isHidden ? 'line-through text-[var(--mut)]' : 'text-[var(--txt)]'}`}>
                              {cardConfig.title}
                            </span>
                          </div>
                          
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => moveHomeCard(id, 'up')}
                              disabled={index === 0}
                              className="p-1.5 rounded-lg bg-[var(--sur2)] text-[var(--txt)] hover:bg-[var(--acc)] hover:text-[var(--bg)] disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
                              title="رفع للأعلى"
                            >
                              <ArrowUp size={13} />
                            </button>
                            <button
                              onClick={() => moveHomeCard(id, 'down')}
                              disabled={index === sortedIds.length - 1}
                              className="p-1.5 rounded-lg bg-[var(--sur2)] text-[var(--txt)] hover:bg-[var(--acc)] hover:text-[var(--bg)] disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
                              title="خفض للأسفل"
                            >
                              <ArrowDown size={13} />
                            </button>
                            <button
                              onClick={() => toggleHomeCard(id)}
                              className={`p-1.5 rounded-lg cursor-pointer ${
                                isHidden
                                  ? 'bg-red-500/10 text-[var(--red)] border border-red-500/20'
                                  : 'bg-[var(--grn)]/10 text-[var(--grn)] border border-[var(--grn)]/20'
                              }`}
                              title={isHidden ? 'إظهار البطاقة' : 'إخفاء البطاقة'}
                            >
                              {isHidden ? <EyeOff size={13} /> : <Eye size={13} />}
                            </button>
                          </div>
                        </div>

                        {/* Icon & Color Selection controls */}
                        {!isHidden && (
                          <div className="pt-2 border-t border-[var(--brd)]/10 grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {/* Icons row */}
                            <div>
                              <span className="text-[10px] text-[var(--mut)] font-bold block mb-1">الأيقونة:</span>
                              <div className="flex items-center gap-1 overflow-x-auto pb-1 scrollbar-none">
                                {availableIcons.map(ico => (
                                  <button
                                    key={ico}
                                    onClick={() => {
                                      onChangeState(prev => ({
                                        ...prev,
                                        homeCardIcons: {
                                          ...(prev.homeCardIcons || {}),
                                          [id]: ico
                                        }
                                      }));
                                    }}
                                    className={`w-6 h-6 rounded-lg text-xs flex items-center justify-center cursor-pointer transition-all flex-shrink-0 ${
                                      currentIcon === ico
                                        ? 'bg-[var(--acc)] text-[var(--bg)] scale-110 shadow-xs'
                                        : 'bg-[var(--sur2)] hover:bg-[var(--sur)] text-[var(--txt)]'
                                    }`}
                                  >
                                    {ico}
                                  </button>
                                ))}
                              </div>
                            </div>

                            {/* Colors row */}
                            <div>
                              <span className="text-[10px] text-[var(--mut)] font-bold block mb-1">اللون المميز:</span>
                              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                                {availableColors.map(col => (
                                  <button
                                    key={col.hex}
                                    onClick={() => {
                                      onChangeState(prev => ({
                                        ...prev,
                                        homeCardColors: {
                                          ...(prev.homeCardColors || {}),
                                          [id]: col.hex
                                        }
                                      }));
                                    }}
                                    style={{ backgroundColor: col.hex }}
                                    className={`w-5 h-5 rounded-full cursor-pointer transition-all flex-shrink-0 ${
                                      currentColor === col.hex
                                        ? 'ring-2 ring-offset-2 ring-offset-[var(--bg)] ring-white scale-110 shadow-md'
                                        : 'opacity-70 hover:opacity-100'
                                    }`}
                                    title={col.name}
                                  />
                                ))}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  });
                })()}
              </div>
            </Card>
          )}

          {/* Page Subtab: Personal Space & Security */}
          {activePageSub === 'p-pers' && (
            <div className="space-y-4">
              <Card>
                <div className="text-xs font-black text-[var(--txt)] mb-2.5">🔒 خيارات قفل مساحتي (الحسابات، المهام، الملاحظات)</div>
                <div className="space-y-3">
                  {state.personal.settings.lockMode === 'pin' && (!!state.personal.settings.pinHash || !!state.personal.settings.lockPin) && (
                    <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-1">
                      <label className="text-[11px] font-black text-amber-400 block">
                        🔑 أدخل الرمز السري الحالي تأكيداً للتحقق (مطلوب لتعديل الأمان أو إلغائه):
                      </label>
                      <input
                        type="password"
                        inputMode="numeric"
                        maxLength={8}
                        placeholder="رمز PIN الحالي للتحقق..."
                        value={currentPinInput}
                        onChange={e => setCurrentPinInput(e.target.value.replace(/\D/g, ''))}
                        className="w-full bg-[var(--sur2)] border border-amber-500/40 text-xs text-[var(--txt)] p-2 rounded-xl outline-none font-sans font-bold tracking-widest focus:border-amber-400"
                      />
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] text-[var(--mut)] mb-1 block">طريقة قفل البوابة</label>
                      <select
                        value={lockMode}
                        onChange={e => setLockMode(e.target.value as any)}
                        className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] h-9 py-2 px-3 rounded-xl outline-none cursor-pointer"
                      >
                        <option value="none">بدون قفل (مفتوح دائماً)</option>
                        <option value="pin">برمز سري PIN</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] text-[var(--mut)] mb-1 block">الرمز السري (أرقام فقط)</label>
                      <input
                        type="password"
                        inputMode="numeric"
                        maxLength={8}
                        disabled={lockMode !== 'pin'}
                        placeholder={state.personal.settings.pinHash ? 'فارغ = إبقاء الرمز الحالي' : ''}
                        value={lockPin}
                        onChange={e => setLockPin(e.target.value.replace(/\D/g, ''))}
                        className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] p-2.5 rounded-xl outline-none font-sans font-bold tracking-widest disabled:opacity-40"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] text-[var(--mut)] mb-1 block">فلترة مهام الرئيسية</label>
                    <select
                      value={homeShowPriority}
                      onChange={e => setHomeShowPriority(e.target.value as any)}
                      className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] h-9 py-2 px-3 rounded-xl outline-none cursor-pointer"
                    >
                      <option value="high">المهام العالية الأولوية فقط</option>
                      <option value="high_medium">المهام العالية والمتوسطة الأولوية</option>
                      <option value="all">كل المهام غير المنجزة</option>
                      <option value="none">لا تظهر مهامي بالرئيسية</option>
                    </select>
                  </div>

                  <button
                    onClick={savePersonalSettings}
                    className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[var(--acc2)] to-[var(--acc)] text-[#12151c] text-xs font-bold cursor-pointer"
                  >
                    💾 حفظ خيارات الأمان والرمز
                  </button>
                </div>
              </Card>

              <Card>
                <div className="text-xs font-black text-[var(--txt)] mb-1">🔔 تنبيهات المهام والراحة</div>
                <p className="text-[10px] text-[var(--mut)] mb-3 leading-relaxed">
                  فعّل إشعار المتصفح لتصلك تنبيهات مواعيد المهام على الشاشة (تعمل ما دام التطبيق مفتوحاً).
                </p>
                <button
                  onClick={handleRequestNotif}
                  className="w-full py-2 bg-[var(--blu)]/10 text-[var(--blu)] border border-[var(--blu)]/20 text-xs font-bold rounded-xl cursor-pointer"
                >
                  🔔 تفعيل إشعارات الجهاز
                </button>
              </Card>
            </div>
          )}
        </div>
      )}

      {/* Main Tab 2: Appearance & Style */}
      {activeSub === 't-style' && (
        <div className="space-y-4">
          {/* Profile Name */}
          <Card>
            <div className="text-xs font-black text-[var(--txt)] mb-2.5">👤 تعديل حساب الهوية والاسم</div>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="اسم المستخدم..."
                value={profileName}
                onChange={e => setProfileName(e.target.value)}
                className="flex-1 bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] p-2.5 rounded-xl outline-none"
              />
              <button
                onClick={saveProfileName}
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[var(--acc2)] to-[var(--acc)] text-[#12151c] text-xs font-bold cursor-pointer"
              >
                حفظ الاسم
              </button>
            </div>
          </Card>

          {/* Theme Selector (Light & Dark Variants) */}
          <Card className="overflow-hidden space-y-3">
            <div className="text-xs font-black text-[var(--txt)] flex items-center gap-1.5">
              <Sparkles size={14} className="text-[var(--acc)] animate-pulse" />
              <span>🎨 مظهر التطبيق وهوية الألوان</span>
            </div>

            <div>
              <div className="text-[10px] font-black text-[var(--mut)] mb-2">☀️ خيارات الوضع النهاري (Light Themes)</div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  { id: 'light', icon: '☀️', label: 'دافئ (كتان)', bg: '#f3f4f6', text: '#111827' },
                  { id: 'light-pure', icon: '❄️', label: 'ناصع (ثلجي)', bg: '#f8fafc', text: '#0f172a' },
                  { id: 'light-solar', icon: '🌅', label: 'شمسي (ذهبي)', bg: '#fefce8', text: '#451a03' },
                  { id: 'light-mint', icon: '🌿', label: 'نعناعي (هادئ)', bg: '#f0fdf4', text: '#052e16' },
                ].map(t => {
                  const isActive = state.theme === t.id;
                  return (
                    <button
                      key={t.id}
                      onClick={() => {
                        onChangeState(prev => ({ ...prev, theme: t.id }));
                        toast(`🎨 ثيم نهاري جديد: ${t.label}`);
                      }}
                      style={{ backgroundColor: t.bg, color: t.text }}
                      className={`p-2.5 rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-all border-2 ${
                        isActive
                          ? 'border-[var(--acc)] ring-2 ring-[var(--acc)]/30 font-black scale-102 shadow-md'
                          : 'opacity-80 hover:opacity-100 border-black/10'
                      }`}
                    >
                      <span className="text-sm">{t.icon}</span>
                      <span className="text-xs font-bold">{t.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="text-[10px] font-black text-[var(--mut)] mb-2">🌙 خيارات الوضع الليلي (Dark Themes)</div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  { id: 'dark', icon: '🌙', label: 'ليلي كلاسيكي', bg: '#090d16', text: '#f8fafc' },
                  { id: 'ocean', icon: '🌊', label: 'محيطي فخم', bg: '#0b1e1b', text: '#f0fdfa' },
                  { id: 'forest', icon: '🌲', label: 'غابة دافئة', bg: '#14110f', text: '#fffaeb' },
                  { id: 'sunset', icon: '🌆', label: 'غروب أرجواني', bg: '#180c11', text: '#fdf2f8' },
                ].map(t => {
                  const isActive = state.theme === t.id;
                  return (
                    <button
                      key={t.id}
                      onClick={() => {
                        onChangeState(prev => ({ ...prev, theme: t.id }));
                        toast(`🎨 ثيم ليلي جديد: ${t.label}`);
                      }}
                      style={{ backgroundColor: t.bg, color: t.text }}
                      className={`p-2.5 rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-all border-2 ${
                        isActive
                          ? 'border-[var(--acc)] ring-2 ring-[var(--acc)]/30 font-black scale-102 shadow-md'
                          : 'opacity-80 hover:opacity-100 border-white/10'
                      }`}
                    >
                      <span className="text-sm">{t.icon}</span>
                      <span className="text-xs font-bold">{t.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* Main Tab 3: Data & Updates */}
      {activeSub === 't-data' && (
        <div className="space-y-4">
          {/* Backup Database */}
          <Card>
            <div className="text-xs font-black text-[var(--txt)] mb-2.5">💾 حماية وتخزين نسخة احتياطية</div>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={onExport}
                className="flex items-center justify-center gap-1.5 py-2.5 bg-gradient-to-r from-[var(--acc2)] to-[var(--acc)] text-[#12151c] text-xs font-bold rounded-xl cursor-pointer"
              >
                <FileDown size={14} />
                <span>تصدير JSON</span>
              </button>
              <label className="flex items-center justify-center gap-1.5 py-2.5 bg-[var(--sur2)] border border-[var(--brd)] text-[var(--txt)] text-xs font-bold rounded-xl cursor-pointer">
                <FileUp size={14} />
                <span>استيراد JSON</span>
                <input
                  type="file"
                  accept=".json"
                  onChange={onImport}
                  className="hidden"
                />
              </label>
            </div>
            <div className="text-[10px] text-[var(--mut)] mt-2.5 leading-relaxed">
              {state.lastBackupAt
                ? `🕒 آخر نسخة احتياطية: ${state.lastBackupAt.slice(0, 10)}`
                : '⚠️ لم تُصدَّر أي نسخة احتياطية بعد — بياناتك محفوظة في هذا المتصفح فقط.'}
            </div>
            {onShare && (
              <button
                onClick={onShare}
                className="w-full mt-2 py-2.5 bg-[var(--sur2)] border border-[var(--brd)] text-[var(--txt)] text-xs font-bold rounded-xl cursor-pointer"
              >
                📤 مشاركة النسخة (واتساب / Drive ...)
              </button>
            )}
          </Card>

          {/* Clear & Factory Reset */}
          <Card className="border border-red-500/20 bg-red-500/5">
            <div className="text-xs font-black text-[var(--red)] mb-2.5 flex items-center gap-1">
              <ShieldAlert size={14} />
              <span>⚠️ تصفير وحذف بيانات الصفحات (كل صفحة على حدة)</span>
            </div>

            <div className="space-y-2">
              <button
                onClick={onClearFinance}
                className="w-full text-right p-2.5 rounded-xl bg-red-500/10 hover:bg-red-500/15 border border-red-500/20 text-xs font-bold text-[var(--red)] flex items-center justify-between cursor-pointer"
              >
                <span>💰 حذف وتصفير بيانات المصروفات والمالية</span>
                <span>🗑️</span>
              </button>
              <button
                onClick={onClearTutoring}
                className="w-full text-right p-2.5 rounded-xl bg-red-500/10 hover:bg-red-500/15 border border-red-500/20 text-xs font-bold text-[var(--red)] flex items-center justify-between cursor-pointer"
              >
                <span>🎓 حذف وتصفير بيانات دروسي الخصوصية</span>
                <span>🗑️</span>
              </button>
              <button
                onClick={onClearPersonal}
                className="w-full text-right p-2.5 rounded-xl bg-red-500/10 hover:bg-red-500/15 border border-red-500/20 text-xs font-bold text-[var(--red)] flex items-center justify-between cursor-pointer"
              >
                <span>🔒 حذف وتصفير بيانات مساحتي الشخصية</span>
                <span>🗑️</span>
              </button>
              <button
                onClick={onClearHome}
                className="w-full text-right p-2.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/15 border border-amber-500/20 text-xs font-bold text-amber-400 flex items-center justify-between cursor-pointer"
              >
                <span>🏠 استعادة الترتيب الافتراضي للرئيسية</span>
                <span>🔄</span>
              </button>
              <button
                onClick={onFactoryReset}
                className="w-full text-right p-2.5 rounded-xl bg-red-500/20 hover:bg-red-500/25 border border-red-500/30 text-xs font-bold text-[var(--red)] flex items-center justify-between cursor-pointer mt-3"
              >
                <span>🚨 إعادة ضبط المصنع بالكامل (مسح كل التطبيق)</span>
                <span>⚠️</span>
              </button>
            </div>
          </Card>

          {/* Changelog */}
          <Card>
            <div className="flex justify-between items-center mb-2">
              <span className="text-xs font-black text-[var(--txt)]">🆕 جديد التحديثات والإصدار</span>
              <span className="text-xs font-black text-[var(--acc)] bg-[var(--acc)]/10 px-2 py-0.5 rounded-md">v3.2</span>
            </div>
            <div className="space-y-3">
              {changelog.map(c => (
                <div key={c.v} className="p-2.5 rounded-xl bg-white/5 border border-[var(--brd)]/5">
                  <div className="flex justify-between items-center mb-1.5 border-b border-[var(--brd)]/5 pb-1">
                    <span className="text-xs font-black text-[var(--acc)]">نسخة v{c.v}</span>
                    <span className="text-[10px] text-[var(--mut)]">{c.d}</span>
                  </div>
                  <ul className="list-disc pr-4 space-y-1 text-[10px] text-[var(--mut)] leading-relaxed">
                    {c.items.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};
