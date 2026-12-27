/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Card, Badge, TabBar, Modal } from './CommonUI';
import { AppState, Product, Category, Loan, BankAutoRule, CategorySpend } from '../types';
import { getTodaySpend, getMonthSpend, getMonthIncome, getTotalIncome, getTotalSpend, debtLeft, debtPaid, givenLeft, givenReturned, initialLastRun, dateStr, cycleBounds, currentCycleYM, cycleLabelForDate, daysElapsedInCurrentCycle, todayStr, MONTHS, DAYS } from '../utils';
import { Plus, Minus, CreditCard, PiggyBank, ArrowUpRight, ArrowDownLeft, Trash2, Edit2, TrendingUp, AlertCircle, ShoppingBag, Banknote, Calendar, Filter, Clock, Search } from 'lucide-react';

interface FinanceTabProps {
  state: AppState;
  onChangeState: (updater: (prev: AppState) => AppState) => void;
  toast: (msg: string) => void;
}

export const FinanceTab: React.FC<FinanceTabProps> = ({ state, onChangeState, toast }) => {
  const [activeTab, setActiveTab] = useState<string>('exp');
  const [activeLoansSub, setActiveLoansSub] = useState<string>('given');
  
  // Dialog controls
  const [isProdModalOpen, setIsProdModalOpen] = useState(false);
  const [prodName, setProdName] = useState('');
  const [prodPrice, setProdPrice] = useState('');
  const [editProdId, setEditProdId] = useState<string | null>(null);

  const [isCatModalOpen, setIsCatModalOpen] = useState(false);
  const [catName, setCatName] = useState('');
  const [catCap, setCatCap] = useState('');
  const [editCatId, setEditCatId] = useState<string | null>(null);

  const [isLoanModalOpen, setIsLoanModalOpen] = useState(false);
  const [loanCreditor, setLoanCreditor] = useState('');
  const [loanAmount, setLoanAmount] = useState('');
  const [loanDate, setLoanDate] = useState(todayStr());
  const [loanDue, setLoanDue] = useState('');
  const [loanNote, setLoanNote] = useState('');
  const [loanSrc, setLoanSrc] = useState<'income' | 'vault' | 'bank' | 'other'>('other');

  const [isPayLoanModalOpen, setIsPayLoanModalOpen] = useState(false);
  const [payLoanIdx, setPayLoanIdx] = useState<number | null>(null);
  const [payLoanSrc, setPayLoanSrc] = useState<'income' | 'vault' | 'bank' | 'other'>('other');

  const [isReturnGivenModalOpen, setIsReturnGivenModalOpen] = useState(false);
  const [returnGivenIdx, setReturnGivenIdx] = useState<number | null>(null);
  const [payLoanAmt, setPayLoanAmt] = useState('');
  const [returnGivenAmt, setReturnGivenAmt] = useState('');
  const [returnGivenDest, setReturnGivenDest] = useState<'income' | 'vault' | 'bank' | 'other'>('vault');

  const getSourceLabel = (src?: string) => {
    switch (src) {
      case 'vault': return '🔒 الخزانة';
      case 'bank': return '🏦 البنك';
      case 'income': return '💵 المداخيل';
      case 'other':
        return '🗂️ مكان آخر';
      default:
        return '🗂️ غير محدد';
    }
  };

  // Vault deposits/withdrawals
  const [vaultDepAmt, setVaultDepAmt] = useState('');
  const [vaultDepNote, setVaultDepNote] = useState('');
  const [vaultDepSrc, setVaultDepSrc] = useState<'income' | 'bank' | 'other'>('other');

  const [vaultWdAmt, setVaultWdAmt] = useState('');
  const [vaultWdNote, setVaultWdNote] = useState('');
  const [vaultWdDest, setVaultWdDest] = useState<'income' | 'loan' | 'bank' | 'other'>('income');
  const [vaultWdLoanName, setVaultWdLoanName] = useState('');

  // Bank controls
  const [bankDepAmt, setBankDepAmt] = useState('');
  const [bankDepNote, setBankDepNote] = useState('');
  const [bankDepSrc, setBankDepSrc] = useState<'income' | 'vault' | 'other'>('other');

  const [bankWdAmt, setBankWdAmt] = useState('');
  const [bankWdNote, setBankWdNote] = useState('');
  const [bankWdDest, setBankWdDest] = useState<'income' | 'loan' | 'vault' | 'other'>('income');
  const [bankWdLoanName, setBankWdLoanName] = useState('');

  const [bankAutoName, setBankAutoName] = useState('');
  const [bankAutoAmt, setBankAutoAmt] = useState('');
  const [bankAutoDay, setBankAutoDay] = useState('');
  const [bankAutoFreq, setBankAutoFreq] = useState<'monthly' | 'quarterly'>('monthly');

  // Standard inputs
  const [incAmt, setIncAmt] = useState('');
  const [incNote, setIncNote] = useState('');

  const [catSpendSel, setCatSpendSel] = useState('');
  const [catSpendAmt, setCatSpendAmt] = useState('');
  const [catSpendNote, setCatSpendNote] = useState('');

  // Loan recovery targets
  const [retDests, setRetDests] = useState<Record<number, 'vault' | 'bank' | 'income' | 'other'>>({});

  // Given Loans list
  const [givenLoanName, setGivenLoanName] = useState('');
  const [givenLoanAmt, setGivenLoanAmt] = useState('');
  const [givenLoanSrc, setGivenLoanSrc] = useState<'income' | 'vault' | 'bank' | 'other'>('other');
  const [givenLoanNote, setGivenLoanNote] = useState('');

  // Selected filter month and time range filter
  const [logFilterMonth, setLogFilterMonth] = useState<string>(() => {
    const { y, m } = currentCycleYM(state.monthStartDay);
    return `${y}-${String(m + 1).padStart(2, '0')}`;
  });

  const [timeRangeFilter, setTimeRangeFilter] = useState<'today' | 'week' | 'month' | 'all'>('month');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const [flashingDenom, setFlashingDenom] = useState<number | null>(null);

  const triggerCoinFlash = (v: number) => {
    setFlashingDenom(v);
    setTimeout(() => setFlashingDenom(null), 380);
  };

  const todayDate = todayStr();
  const [activeSpendDate, setActiveSpendDate] = useState<string>(todayStr());
  const [catSpendDate, setCatSpendDate] = useState<string>(todayStr());
  const [incDate, setIncDate] = useState<string>(todayStr());
  const todaySpend = getTodaySpend(state.spendingLog, state.cashSpendLog, state.categorySpendLog);
  const budget = state.budget;
  const finPct = budget > 0 ? Math.min(100, Math.round((todaySpend / budget) * 100)) : 0;

  const monthSpend = getMonthSpend(state.spendingLog, state.cashSpendLog, state.categorySpendLog, state.monthStartDay);
  const monthIncome = getMonthIncome(state.incomeLog, state.monthStartDay);
  // الرصيد تراكمي: لا يُصفَّر عند بداية الشهر، ينقص فقط بالصرف الفعلي
  const balance = getTotalIncome(state.incomeLog) - getTotalSpend(state.spendingLog, state.cashSpendLog, state.categorySpendLog);

  // Comparison metrics (Budget vs Actual)
  const cycActualDays = daysElapsedInCurrentCycle(state.monthStartDay);
  const expectedSpend = cycActualDays * budget;
  const diff = expectedSpend - monthSpend;
  const isSurplus = diff >= 0;

  // Date lists inside cycle
  const allSpendDates = () => {
    return [
      ...new Set([
        ...Object.keys(state.spendingLog || {}),
        ...Object.keys(state.cashSpendLog || {}),
        ...(state.categorySpendLog || []).map(x => x.date)
      ])
    ];
  };

  // Build month options for selector
  const getCycleMonthOptions = () => {
    const allDates = [...allSpendDates(), ...(state.incomeLog || []).map(i => i.date)];
    const set = new Set<string>();
    const cur = currentCycleYM(state.monthStartDay);
    set.add(`${cur.y}-${String(cur.m + 1).padStart(2, '0')}`);
    
    allDates.forEach(d => {
      const l = cycleLabelForDate(d, state.monthStartDay);
      set.add(`${l.y}-${String(l.m + 1).padStart(2, '0')}`);
    });
    
    return Array.from(set).sort().reverse();
  };

  // Log filter bounds
  const getSelectedMonthBounds = () => {
    const [y, m] = logFilterMonth.split('-').map(Number);
    return cycleBounds(y, m - 1, state.monthStartDay);
  };

  // Filter logs for selected time range and optional search
  const getFilteredSpendDays = () => {
    const dates = allSpendDates();
    const todayStrVal = todayStr();
    const todayObj = new Date(todayStrVal + 'T00:00:00');

    return dates
      .filter(date => {
        const dTotal = getDayTotal(date);
        if (dTotal <= 0) return false;

        // 1. Time range filter
        if (timeRangeFilter === 'today') {
          if (date !== todayStrVal) return false;
        } else if (timeRangeFilter === 'week') {
          const dObj = new Date(date + 'T00:00:00');
          const diffDays = Math.floor((todayObj.getTime() - dObj.getTime()) / (1000 * 3600 * 24));
          if (diffDays < 0 || diffDays >= 7) return false;
        } else if (timeRangeFilter === 'month') {
          const [start, end] = getSelectedMonthBounds();
          const dObj = new Date(date + 'T00:00:00');
          if (dObj < start || dObj >= end) return false;
        }

        // 2. Search query filter
        if (searchQuery.trim()) {
          const summary = getDayItemsSummary(date).toLowerCase();
          const q = searchQuery.trim().toLowerCase();
          if (!summary.includes(q) && !date.includes(q)) return false;
        }

        return true;
      })
      .sort((a, b) => b.localeCompare(a));
  };

  // Day total logic
  const getDayTotal = (date: string) => {
    return getTodaySpend(state.spendingLog, state.cashSpendLog, state.categorySpendLog, date);
  };

  const getDayItemsSummary = (date: string) => {
    const items: string[] = [];
    const prodDay = state.spendingLog[date];
    if (prodDay && prodDay.items) {
      prodDay.items.forEach(it => {
        items.push(it.count > 1 ? `${it.name}×${it.count}` : it.name);
      });
    }
    const cashDay = state.cashSpendLog[date];
    if (cashDay && cashDay.denoms) {
      Object.entries(cashDay.denoms).forEach(([denom, count]) => {
        const countNum = Number(count);
        if (countNum > 0) items.push(`${denom} دج ×${countNum}`);
      });
    }
    const catDay = (state.categorySpendLog || []).filter(x => x.date === date);
    catDay.forEach(c => {
      const cat = state.categories.find(x => x.id === c.catId);
      items.push(`${cat?.name || 'فئة'} ${c.note ? `(${c.note})` : ''}`);
    });
    return items.join('، ');
  };

  // Delete entire day spending log
  const deleteDaySpending = (targetDate: string) => {
    onChangeState(prev => {
      const nextSpendingLog = { ...prev.spendingLog };
      delete nextSpendingLog[targetDate];
      const nextCashLog = { ...prev.cashSpendLog };
      delete nextCashLog[targetDate];
      const nextCatLog = (prev.categorySpendLog || []).filter(x => x.date !== targetDate);
      return {
        ...prev,
        spendingLog: nextSpendingLog,
        cashSpendLog: nextCashLog,
        categorySpendLog: nextCatLog
      };
    });
    toast('🗑️ تم حذف سجل المصروفات لهذا اليوم');
  };

  // Products changes for selected activeSpendDate
  const handleProductCount = (prod: Product, delta: number) => {
    const targetDate = activeSpendDate || todayDate;
    onChangeState(prev => {
      const nextSpendingLog = { ...prev.spendingLog };
      const day = nextSpendingLog[targetDate] || { items: [], total: 0 };
      const items = day.items.map(x => ({ ...x }));
      
      let item = items.find(x => x.id === prod.id);
      if (!item) {
        item = { id: prod.id, name: prod.name, price: prod.price, count: 0 };
        items.push(item);
      }
      
      item.count = Math.max(0, item.count + delta);
      const filteredItems = items.filter(x => x.count > 0);
      
      if (filteredItems.length === 0) {
        delete nextSpendingLog[targetDate];
      } else {
        nextSpendingLog[targetDate] = {
          items: filteredItems,
          total: filteredItems.reduce((s, x) => s + x.price * x.count, 0)
        };
      }
      
      return { ...prev, spendingLog: nextSpendingLog };
    });
  };

  // Cash changes for selected activeSpendDate
  const handleCashCount = (denom: number, delta: number) => {
    const targetDate = activeSpendDate || todayDate;
    if (delta > 0) {
      triggerCoinFlash(denom);
    }
    onChangeState(prev => {
      const nextCashLog = { ...prev.cashSpendLog };
      const day = nextCashLog[targetDate] || { denoms: {}, total: 0 };
      const denoms = { ...day.denoms };
      
      denoms[denom] = Math.max(0, (denoms[denom] || 0) + delta);
      if (denoms[denom] === 0) delete denoms[denom];
      
      const total = Object.entries(denoms).reduce((s, [v, c]) => s + Number(v) * Number(c), 0);
      
      if (total === 0) {
        delete nextCashLog[targetDate];
      } else {
        nextCashLog[targetDate] = { denoms, total };
      }
      
      return { ...prev, cashSpendLog: nextCashLog };
    });
  };

  // Products CRUD
  const saveProduct = () => {
    if (!prodName.trim() || !prodPrice) {
      toast('⚠️ يرجى تعبئة جميع الحقول');
      return;
    }
    onChangeState(prev => {
      const products = [...(prev.products || [])];
      if (editProdId) {
        const idx = products.findIndex(x => x.id === editProdId);
        if (idx !== -1) products[idx] = { id: editProdId, name: prodName.trim(), price: Number(prodPrice) };
      } else {
        products.push({ id: 'p_' + Date.now(), name: prodName.trim(), price: Number(prodPrice) });
      }
      return { ...prev, products };
    });
    setIsProdModalOpen(false);
    setProdName('');
    setProdPrice('');
    setEditProdId(null);
    toast('✅ تم حفظ المنتج');
  };

  const deleteProduct = (id: string) => {
    onChangeState(prev => ({
      ...prev,
      products: (prev.products || []).filter(x => x.id !== id)
    }));
    toast('🗑️ تم حذف المنتج');
  };

  // Categories CRUD
  const saveCategory = () => {
    if (!catName.trim()) {
      toast('⚠️ يرجى إدخال اسم الفئة');
      return;
    }
    onChangeState(prev => {
      const categories = [...prev.categories];
      const capVal = catCap ? Number(catCap) : undefined;
      if (editCatId) {
        const idx = categories.findIndex(x => x.id === editCatId);
        if (idx !== -1) categories[idx] = { id: editCatId, name: catName.trim(), cap: capVal };
      } else {
        categories.push({ id: 'c_' + Date.now(), name: catName.trim(), cap: capVal });
      }
      return { ...prev, categories };
    });
    setIsCatModalOpen(false);
    setCatName('');
    setCatCap('');
    setEditCatId(null);
    toast('✅ تم حفظ الفئة');
  };

  const deleteCategory = (id: string) => {
    onChangeState(prev => ({
      ...prev,
      categories: prev.categories.filter(x => x.id !== id)
    }));
    toast('🗑️ تم حذف الفئة');
  };

  const seedDefaultCategories = () => {
    onChangeState(prev => {
      if (prev.categories.length > 0) return prev;
      return {
        ...prev,
        categories: [
          { id: 'c_food', name: 'أكل ومواد غذائية', cap: 15000 },
          { id: 'c_bills', name: 'فواتير وخدمات', cap: 6000 },
          { id: 'c_trans', name: 'مواصلات وتنقل', cap: 4000 },
          { id: 'c_health', name: 'صحة وعلاج', cap: 5000 },
          { id: 'c_ent', name: 'ترفيه وتسوق', cap: 5000 }
        ]
      };
    });
    toast('✨ تم إضافة الفئات الافتراضية مع الميزانيات الشهريّة!');
  };

  const addCategorySpending = () => {
    if (!catSpendSel || !catSpendAmt) {
      toast('⚠️ يرجى تحديد الفئة والمبلغ');
      return;
    }
    const targetDate = catSpendDate || todayDate;
    onChangeState(prev => {
      const categorySpendLog = [...(prev.categorySpendLog || [])];
      categorySpendLog.push({
        id: 'cs_' + Date.now(),
        catId: catSpendSel,
        amount: Number(catSpendAmt),
        note: catSpendNote.trim() || undefined,
        date: targetDate
      });
      return { ...prev, categorySpendLog };
    });
    setCatSpendAmt('');
    setCatSpendNote('');
    toast('✅ تم تسجيل مصروف الفئة');
  };

  const deleteCategorySpending = (id: string) => {
    onChangeState(prev => ({
      ...prev,
      categorySpendLog: (prev.categorySpendLog || []).filter(x => x.id !== id)
    }));
    toast('🗑️ تم حذف المصروف');
  };

  // Income logger
  const saveIncome = () => {
    if (!incAmt) {
      toast('⚠️ يرجى إدخال مبلغ الدخل');
      return;
    }
    const targetDate = incDate || todayDate;
    onChangeState(prev => {
      const incomeLog = [...prev.incomeLog];
      incomeLog.push({
        amount: Number(incAmt),
        note: incNote.trim() || undefined,
        date: targetDate
      });
      return { ...prev, incomeLog };
    });
    setIncAmt('');
    setIncNote('');
    toast('💵 تم تسجيل مدخول جديد');
  };

  const deleteIncome = (idx: number) => {
    onChangeState(prev => {
      const incomeLog = [...prev.incomeLog];
      incomeLog.splice(idx, 1);
      return { ...prev, incomeLog };
    });
    toast('🗑️ تم حذف المدخول');
  };

  // Loans CRUD
  const saveLoan = () => {
    if (!loanCreditor.trim() || !loanAmount) {
      toast('⚠️ يرجى إدخال اسم الدائن والمبلغ');
      return;
    }
    const amt = Number(loanAmount);
    onChangeState(prev => {
      const loans = [...prev.loans];
      const newLoan: Loan = {
        creditor: loanCreditor.trim(),
        amount: amt,
        date: loanDate,
        due: loanDue || undefined,
        status: 'pending',
        note: loanNote.trim() || undefined,
        src: loanSrc
      };
      loans.push(newLoan);

      // Distribute based on source account
      let incomeLog = [...prev.incomeLog];
      let vault = { ...prev.vault };
      let bank = { ...prev.bank };

      if (loanSrc === 'income') {
        incomeLog.push({ amount: amt, note: `🤝 دين من ${loanCreditor.trim()}`, date: todayDate });
      } else if (loanSrc === 'vault') {
        vault.balance += amt;
        vault.log = [...vault.log, { id: 'v_' + Date.now(), type: 'deposit', amount: amt, note: `دين من ${loanCreditor.trim()}`, date: todayDate }];
      } else if (loanSrc === 'bank') {
        bank.balance += amt;
        bank.log = [...bank.log, { id: 'b_' + Date.now(), type: 'deposit', amount: amt, note: `دين من ${loanCreditor.trim()}`, date: todayDate }];
      }

      return { ...prev, loans, incomeLog, vault, bank };
    });

    setIsLoanModalOpen(false);
    setLoanCreditor('');
    setLoanAmount('');
    setLoanDue('');
    setLoanNote('');
    toast('🤝 تم تسجيل الدين بنجاح!');
  };

  const confirmPayLoan = () => {
    if (payLoanIdx === null) return;
    const loan = state.loans[payLoanIdx];
    if (!loan) {
      setIsPayLoanModalOpen(false);
      setPayLoanIdx(null);
      return;
    }

    const left = debtLeft(loan);
    const amt = Math.round(Number(payLoanAmt));
    if (!amt || amt <= 0) { toast('⚠️ أدخل مبلغاً صحيحاً'); return; }
    if (amt > left) { toast(`⚠️ المبلغ أكبر من المتبقي (${left} دج)`); return; }
    if (payLoanSrc === 'vault' && amt > state.vault.balance) { toast('⚠️ رصيد الخزانة لا يكفي'); return; }
    if (payLoanSrc === 'bank' && amt > state.bank.balance) { toast('⚠️ رصيد الحساب البنكي لا يكفي'); return; }
    const isFull = amt === left;
    const label = isFull ? 'تسديد دين لـ' : 'دفعة من دين لـ';

    onChangeState(prev => {
      const loans = [...prev.loans];
      const targetLoan = { ...loans[payLoanIdx] };
      if (!targetLoan) return prev;

      let vault = { ...prev.vault };
      let bank = { ...prev.bank };
      let incomeLog = [...prev.incomeLog];

      if (payLoanSrc === 'vault') {
        vault.balance -= amt;
        vault.log = [...vault.log, { id: 'v_' + Date.now(), type: 'to_other', amount: amt, note: `${label} ${targetLoan.creditor}`, date: todayDate }];
      } else if (payLoanSrc === 'bank') {
        bank.balance -= amt;
        bank.log = [...bank.log, { id: 'b_' + Date.now(), type: 'to_other', amount: amt, note: `${label} ${targetLoan.creditor}`, date: todayDate }];
      } else if (payLoanSrc === 'income') {
        incomeLog.push({ amount: -amt, note: `💵 ${label} ${targetLoan.creditor}`, date: todayDate });
      }

      targetLoan.paidAmount = (targetLoan.paidAmount || 0) + amt;
      if (targetLoan.paidAmount >= targetLoan.amount) {
        targetLoan.status = 'paid';
        targetLoan.paidFrom = payLoanSrc;
      }
      loans[payLoanIdx] = targetLoan;

      return { ...prev, loans, vault, bank, incomeLog };
    });

    setIsPayLoanModalOpen(false);
    setPayLoanIdx(null);
    toast(isFull ? '✅ تم تسديد الدين بنجاح!' : '✅ تم تسجيل دفعة جزئية من الدين');
  };

  const confirmReturnGivenLoan = () => {
    if (returnGivenIdx === null) return;
    const loan = (state.vaultLoans || [])[returnGivenIdx];
    if (!loan) {
      setIsReturnGivenModalOpen(false);
      setReturnGivenIdx(null);
      return;
    }
    const left = givenLeft(loan);
    const amt = Math.round(Number(returnGivenAmt));
    if (!amt || amt <= 0) { toast('⚠️ أدخل مبلغاً صحيحاً'); return; }
    if (amt > left) { toast(`⚠️ المبلغ أكبر من المتبقي (${left} دج)`); return; }
    returnGivenLoan(returnGivenIdx, returnGivenDest, amt);
    setIsReturnGivenModalOpen(false);
    setReturnGivenIdx(null);
  };

  const deleteLoan = (idx: number) => {
    onChangeState(prev => {
      const loans = [...prev.loans];
      loans.splice(idx, 1);
      return { ...prev, loans };
    });
    toast('🗑️ تم حذف الدين');
  };

  // Given Loans CRUD
  const saveGivenLoan = () => {
    if (!givenLoanName.trim() || !givenLoanAmt) {
      toast('⚠️ يرجى إدخال اسم المستعير والمبلغ');
      return;
    }
    const amt = Number(givenLoanAmt);
    onChangeState(prev => {
      let vault = { ...prev.vault };
      let bank = { ...prev.bank };
      let incomeLog = [...prev.incomeLog];

      if (givenLoanSrc === 'vault') {
        if (amt > vault.balance) {
          toast('❌ رصيد الخزانة غير كافٍ');
          return prev;
        }
        vault.balance -= amt;
        vault.log = [...vault.log, { id: 'v_' + Date.now(), type: 'to_loan', amount: amt, note: `قرض لـ ${givenLoanName}`, date: todayDate }];
      } else if (givenLoanSrc === 'bank') {
        if (amt > bank.balance) {
          toast('❌ رصيد الحساب البنكي غير كافٍ');
          return prev;
        }
        bank.balance -= amt;
        bank.log = [...bank.log, { id: 'b_' + Date.now(), type: 'to_loan', amount: amt, note: `قرض لـ ${givenLoanName}`, date: todayDate }];
      } else if (givenLoanSrc === 'income') {
        incomeLog.push({ amount: -amt, note: `📤 قرض لـ ${givenLoanName}`, date: todayDate });
      }

      const vaultLoans = [...(prev.vaultLoans || [])];
      vaultLoans.push({
        id: 'vl_' + Date.now(),
        name: givenLoanName.trim(),
        amount: amt,
        date: todayDate,
        status: 'pending',
        note: givenLoanNote.trim() || undefined,
        source: givenLoanSrc
      });

      return { ...prev, vault, bank, incomeLog, vaultLoans };
    });

    setGivenLoanName('');
    setGivenLoanAmt('');
    setGivenLoanNote('');
    toast('📤 تم منح القرض وتسجيله!');
  };

  const returnGivenLoan = (idx: number, dest: 'vault' | 'bank' | 'income' | 'other', amt: number) => {
    const loan = (state.vaultLoans || [])[idx];
    if (!loan) return;
    const isFull = amt >= givenLeft(loan);
    const label = isFull ? 'استرجاع من' : 'استرجاع جزئي من';

    onChangeState(prev => {
      const vaultLoans = [...(prev.vaultLoans || [])];
      const target = { ...vaultLoans[idx] };
      
      let vault = { ...prev.vault };
      let bank = { ...prev.bank };
      let incomeLog = [...prev.incomeLog];

      if (dest === 'vault') {
        vault.balance += amt;
        vault.log = [...vault.log, { id: 'v_' + Date.now(), type: 'loan_returned', amount: amt, note: `${label} ${target.name}`, date: todayDate }];
      } else if (dest === 'bank') {
        bank.balance += amt;
        bank.log = [...bank.log, { id: 'b_' + Date.now(), type: 'loan_returned', amount: amt, note: `${label} ${target.name}`, date: todayDate }];
      } else if (dest === 'income') {
        incomeLog.push({ amount: amt, note: `↩️ ${label} ${target.name}`, date: todayDate });
      }

      target.returnedAmount = (target.returnedAmount || 0) + amt;
      if (target.returnedAmount >= target.amount) {
        target.status = 'returned';
        target.returnedTo = dest;
      }
      vaultLoans[idx] = target;

      return { ...prev, vaultLoans, vault, bank, incomeLog };
    });

    toast(isFull ? '✅ تم تسجيل استرجاع القرض!' : '✅ تم تسجيل استرجاع جزئي');
  };

  const deleteGivenLoan = (idx: number) => {
    onChangeState(prev => {
      const vaultLoans = [...(prev.vaultLoans || [])];
      vaultLoans.splice(idx, 1);
      return { ...prev, vaultLoans };
    });
    toast('🗑️ تم حذف القرض الممنوح');
  };

  // Vault deposits/withdrawals
  const handleVaultDeposit = () => {
    if (!vaultDepAmt) {
      toast('⚠️ يرجى إدخال مبلغ الإيداع');
      return;
    }
    const amt = Number(vaultDepAmt);
    onChangeState(prev => {
      let bank = { ...prev.bank };
      let incomeLog = [...prev.incomeLog];
      let vault = { ...prev.vault };

      if (vaultDepSrc === 'bank') {
        if (amt > bank.balance) {
          toast('❌ الرصيد البنكي غير كافٍ');
          return prev;
        }
        bank.balance -= amt;
        bank.log = [...bank.log, { id: 'b_' + Date.now(), type: 'to_vault', amount: amt, note: `تحويل للخزانة ${vaultDepNote ? `- ${vaultDepNote}` : ''}`, date: todayDate }];
      } else if (vaultDepSrc === 'income') {
        incomeLog.push({ amount: -amt, note: `🔒 تحويل للخزانة ${vaultDepNote ? `- ${vaultDepNote}` : ''}`, date: todayDate });
      }

      vault.balance += amt;
      vault.log = [...vault.log, { id: 'v_' + Date.now(), type: 'deposit', amount: amt, note: `${vaultDepSrc === 'income' ? 'من المداخيل' : vaultDepSrc === 'bank' ? 'من الحساب البنكي' : 'مصدر خارجي'} ${vaultDepNote ? `- ${vaultDepNote}` : ''}`, date: todayDate }];

      return { ...prev, bank, incomeLog, vault };
    });

    setVaultDepAmt('');
    setVaultDepNote('');
    toast('🔒 تم إيداع المبلغ بالخزانة');
  };

  const handleVaultWithdraw = () => {
    if (!vaultWdAmt) {
      toast('⚠️ يرجى إدخال مبلغ السحب');
      return;
    }
    const amt = Number(vaultWdAmt);
    if (amt > state.vault.balance) {
      toast('❌ رصيد الخزانة غير كافٍ');
      return;
    }

    onChangeState(prev => {
      let vault = { ...prev.vault };
      let bank = { ...prev.bank };
      let incomeLog = [...prev.incomeLog];
      let vaultLoans = [...(prev.vaultLoans || [])];

      vault.balance -= amt;

      if (vaultWdDest === 'loan') {
        if (!vaultWdLoanName.trim()) {
          toast('⚠️ يرجى إدخال اسم المستعير');
          return prev;
        }
        vaultLoans.push({
          id: 'vl_' + Date.now(),
          name: vaultWdLoanName.trim(),
          amount: amt,
          date: todayDate,
          status: 'pending',
          note: vaultWdNote.trim() || undefined,
          source: 'vault'
        });
        vault.log = [...vault.log, { id: 'v_' + Date.now(), type: 'to_loan', amount: amt, note: `قرض لـ ${vaultWdLoanName} ${vaultWdNote ? `- ${vaultWdNote}` : ''}`, date: todayDate }];
      } else if (vaultWdDest === 'bank') {
        bank.balance += amt;
        bank.log = [...bank.log, { id: 'b_' + Date.now(), type: 'deposit', amount: amt, note: `من الخزانة ${vaultWdNote ? `- ${vaultWdNote}` : ''}`, date: todayDate }];
        vault.log = [...vault.log, { id: 'v_' + Date.now(), type: 'to_bank', amount: amt, note: vaultWdNote.trim() || undefined, date: todayDate }];
      } else if (vaultWdDest === 'income') {
        incomeLog.push({ amount: amt, note: `سحب من الخزانة ${vaultWdNote ? `- ${vaultWdNote}` : ''}`, date: todayDate });
        vault.log = [...vault.log, { id: 'v_' + Date.now(), type: 'to_income', amount: amt, note: vaultWdNote.trim() || undefined, date: todayDate }];
      } else {
        vault.log = [...vault.log, { id: 'v_' + Date.now(), type: 'to_other', amount: amt, note: `مكان آخر ${vaultWdNote ? `- ${vaultWdNote}` : ''}`, date: todayDate }];
      }

      return { ...prev, vault, bank, incomeLog, vaultLoans };
    });

    setVaultWdAmt('');
    setVaultWdNote('');
    setVaultWdLoanName('');
    toast('✅ تم السحب من الخزانة');
  };

  // Bank Account deposits/withdrawals
  const handleBankDeposit = () => {
    if (!bankDepAmt) {
      toast('⚠️ يرجى إدخال مبلغ الإيداع');
      return;
    }
    const amt = Number(bankDepAmt);
    onChangeState(prev => {
      let vault = { ...prev.vault };
      let incomeLog = [...prev.incomeLog];
      let bank = { ...prev.bank };

      if (bankDepSrc === 'vault') {
        if (amt > vault.balance) {
          toast('❌ رصيد الخزانة غير كافٍ');
          return prev;
        }
        vault.balance -= amt;
        vault.log = [...vault.log, { id: 'v_' + Date.now(), type: 'to_bank', amount: amt, note: `تحويل للبنك ${bankDepNote ? `- ${bankDepNote}` : ''}`, date: todayDate }];
      } else if (bankDepSrc === 'income') {
        incomeLog.push({ amount: -amt, note: `🏦 تحويل للحساب البنكي ${bankDepNote ? `- ${bankDepNote}` : ''}`, date: todayDate });
      }

      bank.balance += amt;
      bank.log = [...bank.log, { id: 'b_' + Date.now(), type: 'deposit', amount: amt, note: `${bankDepSrc === 'income' ? 'من المداخيل' : bankDepSrc === 'vault' ? 'من الخزانة' : 'مصدر خارجي'} ${bankDepNote ? `- ${bankDepNote}` : ''}`, date: todayDate }];

      return { ...prev, vault, incomeLog, bank };
    });

    setBankDepAmt('');
    setBankDepNote('');
    toast('🏦 تم إيداع المبلغ بالحساب البنكي');
  };

  const handleBankWithdraw = () => {
    if (!bankWdAmt) {
      toast('⚠️ يرجى إدخال مبلغ السحب');
      return;
    }
    const amt = Number(bankWdAmt);
    if (amt > state.bank.balance) {
      toast('❌ رصيد الحساب البنكي غير كافٍ');
      return;
    }

    onChangeState(prev => {
      let vault = { ...prev.vault };
      let bank = { ...prev.bank };
      let incomeLog = [...prev.incomeLog];
      let vaultLoans = [...(prev.vaultLoans || [])];

      bank.balance -= amt;

      if (bankWdDest === 'loan') {
        if (!bankWdLoanName.trim()) {
          toast('⚠️ يرجى إدخال اسم المستعير');
          return prev;
        }
        vaultLoans.push({
          id: 'vl_' + Date.now(),
          name: bankWdLoanName.trim(),
          amount: amt,
          date: todayDate,
          status: 'pending',
          note: bankWdNote.trim() || undefined,
          source: 'bank'
        });
        bank.log = [...bank.log, { id: 'b_' + Date.now(), type: 'to_loan', amount: amt, note: `قرض لـ ${bankWdLoanName} ${bankWdNote ? `- ${bankWdNote}` : ''}`, date: todayDate }];
      } else if (bankWdDest === 'vault') {
        vault.balance += amt;
        vault.log = [...vault.log, { id: 'v_' + Date.now(), type: 'deposit', amount: amt, note: `من الحساب البنكي ${bankWdNote ? `- ${bankWdNote}` : ''}`, date: todayDate }];
        bank.log = [...bank.log, { id: 'b_' + Date.now(), type: 'to_vault', amount: amt, note: bankWdNote.trim() || undefined, date: todayDate }];
      } else if (bankWdDest === 'income') {
        incomeLog.push({ amount: amt, note: `سحب من الحساب البنكي ${bankWdNote ? `- ${bankWdNote}` : ''}`, date: todayDate });
        bank.log = [...bank.log, { id: 'b_' + Date.now(), type: 'to_income', amount: amt, note: bankWdNote.trim() || undefined, date: todayDate }];
      } else {
        bank.log = [...bank.log, { id: 'b_' + Date.now(), type: 'to_other', amount: amt, note: `مكان آخر ${bankWdNote ? `- ${bankWdNote}` : ''}`, date: todayDate }];
      }

      return { ...prev, bank, vault, incomeLog, vaultLoans };
    });

    setBankWdAmt('');
    setBankWdNote('');
    setBankWdLoanName('');
    toast('✅ تم السحب من الحساب البنكي');
  };

  const saveBankAutoRule = () => {
    if (!bankAutoName.trim() || !bankAutoAmt || !bankAutoDay) {
      toast('⚠️ يرجى ملء جميع حقول القواعد');
      return;
    }
    const day = Number(bankAutoDay);
    if (day < 1 || day > 28) {
      toast('❌ يرجى إدخال يوم صحيح من الشهر (1-28)');
      return;
    }

    onChangeState(prev => {
      const bankAutoRules = [...prev.bankAutoRules];
      bankAutoRules.push({
        id: 'ba_' + Date.now(),
        name: bankAutoName.trim(),
        amount: Number(bankAutoAmt),
        day,
        freq: bankAutoFreq,
        lastRun: initialLastRun(day, bankAutoFreq, todayStr())
      });
      return { ...prev, bankAutoRules };
    });

    setBankAutoName('');
    setBankAutoAmt('');
    setBankAutoDay('');
    toast('🔁 تمت إضافة مدخول تلقائي بنجاح!');
  };

  const deleteBankAutoRule = (idx: number) => {
    onChangeState(prev => {
      const bankAutoRules = [...prev.bankAutoRules];
      bankAutoRules.splice(idx, 1);
      return { ...prev, bankAutoRules };
    });
    toast('🗑️ تم حذف القاعدة');
  };

  return (
    <div className="space-y-4" dir="rtl">
      {/* Top Banner Overview */}
      <Card className="bg-gradient-to-br from-[var(--bg2)] to-[var(--bg)] border-[var(--brd)] border-b-2">
        <div className="flex items-center justify-between mb-3">
          <div className="text-sm font-black text-[var(--txt)] flex items-center gap-1.5">
            <TrendingUp size={16} className="text-[var(--acc)]" />
            <span>💰 ميزانية اليوم</span>
          </div>
          <span className="text-xs text-[var(--mut)] flex items-center gap-1">
            <Calendar size={12} />
            <span>{todayDate}</span>
          </span>
        </div>

        <div className="flex items-end justify-between mb-2">
          <div>
            <div className="text-4xl font-black text-[var(--acc)]">{todaySpend}</div>
            <div className="text-[10px] text-[var(--mut)] mt-0.5">دج مصاريف اليوم</div>
          </div>
          <div className="text-right">
            <div className="text-xs text-[var(--mut)]">الهدف: <span className="font-bold text-[var(--txt)]">{budget}</span> دج</div>
            <div className={`text-xs font-bold ${finPct >= 100 ? 'text-[var(--red)]' : 'text-[var(--grn)]'}`}>{finPct}% من الميزانية</div>
          </div>
        </div>

        <div className="w-full h-3 bg-black/15 dark:bg-white/15 border border-[var(--brd)]/20 rounded-full overflow-hidden mb-3 shadow-inner">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              finPct >= 100 ? 'bg-gradient-to-r from-rose-500 to-red-600' : finPct >= 80 ? 'bg-gradient-to-r from-amber-400 to-yellow-500' : 'bg-gradient-to-r from-emerald-500 to-teal-400'
            }`}
            style={{ width: `${Math.min(100, finPct)}%` }}
          />
        </div>

        <div className={`text-xs font-bold flex items-center gap-1.5 p-2 rounded-xl bg-white/5 text-[var(--txt)] justify-center`}>
          {todaySpend === 0 ? (
            <span className="text-[var(--mut)]">لم تسجل أي مصروف اليوم بعد</span>
          ) : finPct < 80 ? (
            <span className="text-[var(--grn)]">✅ ممتاز! أنت بعيد جداً عن سقف الميزانية</span>
          ) : finPct < 100 ? (
            <span className="text-[var(--acc)]">⚠️ انتبه! تقترب من السقف، متبقي {budget - todaySpend} دج</span>
          ) : (
            <span className="text-[var(--red)]">🔴 تنبيه! تجاوزت الميزانية بـ {todaySpend - budget} دج</span>
          )}
        </div>
      </Card>

      {/* Comparison block */}
      {cycActualDays > 0 && (
        <Card className={`border-r-4 ${isSurplus ? 'border-r-[var(--grn)] bg-[var(--grn)]/5' : 'border-r-[var(--red)] bg-[var(--red)]/5'}`}>
          <div className="text-xs font-black flex items-center justify-between mb-1">
            <span className={isSurplus ? 'text-[var(--grn)]' : 'text-[var(--red)]'}>
              {isSurplus ? '✅ فائض تراكمي' : '🔴 عجز تراكمي'} {Math.abs(diff)} دج
            </span>
            <span className="text-[var(--mut)]">توفير ذكي للشهر</span>
          </div>
          <div className="text-[10px] text-[var(--mut)] leading-relaxed">
            صرفت <span className="font-bold text-[var(--txt)]">{monthSpend} دج</span> عبر <span className="font-bold text-[var(--txt)]">{cycActualDays} يوماً</span> مضت من الشهر المالي الحالي.
            المعدل الفعلي: <span className="font-bold text-[var(--txt)]">{Math.round(monthSpend / cycActualDays)} دج/يوم</span> (الهدف {budget} دج).
          </div>
        </Card>
      )}

      {/* Monthly Statistics Grid */}
      <div className="grid grid-cols-3 gap-2 mb-2">
        <div className="bg-[var(--sur)] border border-[var(--brd)] rounded-2xl p-2.5 text-center">
          <div className="text-lg font-black text-[var(--red)]">{monthSpend}</div>
          <div className="text-[10px] text-[var(--mut)] mt-0.5">مصروفات الشهر</div>
        </div>
        <div className="bg-[var(--sur)] border border-[var(--brd)] rounded-2xl p-2.5 text-center">
          <div className="text-lg font-black text-[var(--grn)]">{monthIncome}</div>
          <div className="text-[10px] text-[var(--mut)] mt-0.5">مدخولات الشهر</div>
        </div>
        <div className="bg-[var(--sur)] border border-[var(--brd)] rounded-2xl p-2.5 text-center">
          <div className={`text-lg font-black ${balance >= 0 ? 'text-[var(--grn)]' : 'text-[var(--red)]'}`}>
            {balance}
          </div>
          <div className="text-[10px] text-[var(--mut)] mt-0.5">الرصيد المتبقي</div>
        </div>
      </div>

      {/* Main Finance Tab Switcher */}
      <TabBar
        tabs={[
          { id: 'exp', label: '🛒 مصروفات' },
          { id: 'inc', label: '💵 مدخولات' },
          { id: 'loans', label: '🤝 قروض' },
          { id: 'vault', label: '🔒 خزانة' },
          { id: 'bank', label: '🏦 بنك' }
        ]}
        activeTab={activeTab}
        onChange={setActiveTab}
        className="mb-1"
      />

      {/* Active Tab Contents */}
      {activeTab === 'exp' && (
        <div className="space-y-4">
          <div className="text-[11px] text-[var(--mut)] flex items-center gap-1 bg-white/5 p-2 rounded-xl">
            <AlertCircle size={14} className="text-[var(--acc)] flex-shrink-0" />
            <span>
              {state.expenseMode === 'product'
                ? '🛒 نظام تسجيل المصروفات: المنتجات (سعر ثابت محدد لكل عنصر)'
                : state.expenseMode === 'cash'
                ? '💵 نظام تسجيل المصروفات: النقد (تسجيل قطع/أوراق الصرف مباشرة)'
                : '🗂️ نظام تسجيل المصروفات: الفئات والمبالغ الحرة'}
            </span>
          </div>

          {/* Mode 1: Product List */}
          {state.expenseMode === 'product' && (
            <Card>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3 border-b border-[var(--brd)] pb-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-black text-[var(--txt)]">🛒 منتجاتي ومشترياتي اليومية</span>
                  <div className="flex items-center gap-1.5 text-xs bg-[var(--sur2)] px-2.5 py-1 rounded-xl border border-[var(--brd)]/40">
                    <span className="text-[10px] text-[var(--mut)] font-bold">التاريخ:</span>
                    <input
                      type="date"
                      value={activeSpendDate}
                      onChange={e => setActiveSpendDate(e.target.value)}
                      className="bg-transparent text-xs text-[var(--acc)] font-bold outline-none cursor-pointer p-0"
                    />
                    {activeSpendDate !== todayDate && (
                      <button
                        onClick={() => setActiveSpendDate(todayDate)}
                        className="text-[10px] bg-[var(--acc)]/20 text-[var(--acc)] font-bold px-1.5 py-0.5 rounded-lg hover:bg-[var(--acc)]/30 cursor-pointer"
                      >
                        اليوم
                      </button>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => setIsProdModalOpen(true)}
                  className="px-3 py-1 rounded-lg bg-[var(--acc)]/10 text-[var(--acc)] border border-[var(--acc)]/20 text-xs font-bold cursor-pointer hover:bg-[var(--acc)]/20"
                >
                  + إضافة منتج
                </button>
              </div>

              <div className="space-y-2 max-h-[300px] overflow-y-auto no-scrollbar">
                {!(state.products && state.products.length) ? (
                  <div className="text-center text-xs text-[var(--mut)] py-4">لا توجد منتجات مضافة بعد.</div>
                ) : (
                  (state.products || []).map(p => {
                    const targetItem = state.spendingLog[activeSpendDate]?.items?.find(x => x.id === p.id);
                    const count = targetItem ? targetItem.count : 0;
                    return (
                      <div key={p.id} className="flex items-center justify-between p-2 rounded-xl bg-white/5 border border-[var(--brd)]/5">
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[var(--txt)] truncate">{p.name}</div>
                          <div className="text-[10px] text-[var(--mut)] mt-0.5">
                            {p.price} دج {count > 0 && <span className="text-[var(--acc)] font-bold">· المجموع: {count * p.price} دج</span>}
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <button
                            onClick={() => handleProductCount(p, -1)}
                            className="w-7 h-7 rounded-full bg-red-500/10 text-[var(--red)] flex items-center justify-center font-bold"
                          >
                            <Minus size={14} />
                          </button>
                          <span className="text-sm font-bold text-[var(--txt)] min-w-[14px] text-center">{count}</span>
                          <button
                            onClick={() => handleProductCount(p, 1)}
                            className="w-7 h-7 rounded-full bg-[var(--grn)]/10 text-[var(--grn)] flex items-center justify-center font-bold"
                          >
                            <Plus size={14} />
                          </button>

                          <button
                            onClick={() => {
                              setEditProdId(p.id);
                              setProdName(p.name);
                              setProdPrice(String(p.price));
                              setIsProdModalOpen(true);
                            }}
                            className="text-[var(--mut)] hover:text-[var(--acc)] p-1"
                          >
                            <Edit2 size={12} />
                          </button>
                          <button
                            onClick={() => deleteProduct(p.id)}
                            className="text-[var(--red)]/60 hover:text-[var(--red)] p-1"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </Card>
          )}

          {/* Mode 2: Cash Drawer Mode */}
          {state.expenseMode === 'cash' && (
            <Card>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3 border-b border-[var(--brd)]/30 pb-2">
                <div>
                  <div className="text-xs font-bold text-[var(--txt)] mb-0.5">💵 سحب مبالغ النقد والعملات</div>
                  <div className="text-[10px] text-[var(--mut)]">اضغط على أي قطعة نقدية لتسجيلها سريعاً وملاحظة الوميض الفوري</div>
                </div>
                <div className="flex items-center gap-1.5 text-xs bg-[var(--sur2)] px-2.5 py-1 rounded-xl border border-[var(--brd)]/40 shrink-0">
                  <span className="text-[10px] text-[var(--mut)] font-bold">التاريخ:</span>
                  <input
                    type="date"
                    value={activeSpendDate}
                    onChange={e => setActiveSpendDate(e.target.value)}
                    className="bg-transparent text-xs text-[var(--acc)] font-bold outline-none cursor-pointer p-0"
                  />
                  {activeSpendDate !== todayDate && (
                    <button
                      onClick={() => setActiveSpendDate(todayDate)}
                      className="text-[10px] bg-[var(--acc)]/20 text-[var(--acc)] font-bold px-1.5 py-0.5 rounded-lg hover:bg-[var(--acc)]/30 cursor-pointer"
                    >
                      اليوم
                    </button>
                  )}
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-2">
                {/* العمود الأول: 5، 10، 20، 50 دج */}
                <div className="space-y-2">
                  {[5, 10, 20, 50].map(v => {
                    const dayEntry = state.cashSpendLog[activeSpendDate];
                    const count = dayEntry?.denoms?.[v] || 0;
                    const isFlashing = flashingDenom === v;
                    return (
                      <div
                        key={v}
                        onClick={() => handleCashCount(v, 1)}
                        className={`flex items-center justify-between p-2.5 rounded-xl transition-all duration-300 cursor-pointer border select-none ${
                          isFlashing
                            ? 'bg-amber-400/35 border-amber-400 ring-4 ring-amber-400/50 scale-105 shadow-[0_0_22px_rgba(251,191,36,0.7)] text-[var(--bg)]'
                            : 'bg-white/5 border-[var(--brd)]/10 hover:border-[var(--acc)]/40 hover:bg-white/10'
                        }`}
                      >
                        <span className={`text-xs font-black ${isFlashing ? 'text-amber-300 font-extrabold animate-pulse' : 'text-[var(--txt)]'}`}>
                          {v} دج {isFlashing && '✨'}
                        </span>
                        <div className="flex items-center gap-2" onClick={e => e.stopPropagation()}>
                          <button
                            onClick={() => handleCashCount(v, -1)}
                            className="w-6 h-6 rounded-full bg-red-500/10 text-[var(--red)] flex items-center justify-center font-black text-xs cursor-pointer hover:bg-red-500/20"
                            title="إنقاص قطعة واحدة"
                          >
                            -
                          </button>
                          <span className="text-xs font-bold text-[var(--acc)] min-w-[14px] text-center">{count}</span>
                          <button
                            onClick={() => handleCashCount(v, 1)}
                            className="w-6 h-6 rounded-full bg-[var(--grn)]/10 text-[var(--grn)] flex items-center justify-center font-black text-xs cursor-pointer hover:bg-[var(--grn)]/20"
                            title="إضافة قطعة واحدة"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* العمود الثاني: 100، 200، 500، 1000، 2000 دج */}
                <div className="space-y-2">
                  {[100, 200, 500, 1000, 2000].map(v => {
                    const dayEntry = state.cashSpendLog[activeSpendDate];
                    const count = dayEntry?.denoms?.[v] || 0;
                    const isFlashing = flashingDenom === v;
                    return (
                      <div
                        key={v}
                        onClick={() => handleCashCount(v, 1)}
                        className={`flex items-center justify-between p-2.5 rounded-xl transition-all duration-300 cursor-pointer border select-none ${
                          isFlashing
                            ? 'bg-amber-400/35 border-amber-400 ring-4 ring-amber-400/50 scale-105 shadow-[0_0_22px_rgba(251,191,36,0.7)] text-[var(--bg)]'
                            : 'bg-white/5 border-[var(--brd)]/10 hover:border-[var(--acc)]/40 hover:bg-white/10'
                        }`}
                      >
                        <span className={`text-xs font-black ${isFlashing ? 'text-amber-300 font-extrabold animate-pulse' : 'text-[var(--txt)]'}`}>
                          {v} دج {isFlashing && '✨'}
                        </span>
                        <div className="flex items-center gap-2" onClick={e => e.stopPropagation()}>
                          <button
                            onClick={() => handleCashCount(v, -1)}
                            className="w-6 h-6 rounded-full bg-red-500/10 text-[var(--red)] flex items-center justify-center font-black text-xs cursor-pointer hover:bg-red-500/20"
                            title="إنقاص قطعة واحدة"
                          >
                            -
                          </button>
                          <span className="text-xs font-bold text-[var(--acc)] min-w-[14px] text-center">{count}</span>
                          <button
                            onClick={() => handleCashCount(v, 1)}
                            className="w-6 h-6 rounded-full bg-[var(--grn)]/10 text-[var(--grn)] flex items-center justify-center font-black text-xs cursor-pointer hover:bg-[var(--grn)]/20"
                            title="إضافة قطعة واحدة"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </Card>
          )}

          {/* Mode 3: Category Spending Mode */}
          {state.expenseMode === 'category' && (
            <div className="space-y-4">
              <Card>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3 border-b border-[var(--brd)] pb-3">
                  <div>
                    <span className="text-sm font-black text-[var(--txt)] flex items-center gap-1.5">
                      <TrendingUp size={16} className="text-[var(--pur)]" />
                      🎯 الميزانيات الشهرية للفئات ونسبة الاستهلاك
                    </span>
                    <p className="text-[10px] text-[var(--mut)] mt-0.5">
                      تعيين سقف وميزانية شهرية لكل فئة وتتبع نسبة استهلاكها بشرائط تقدم تفاعلية
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 self-start sm:self-auto">
                    {state.categories.length === 0 && (
                      <button
                        onClick={seedDefaultCategories}
                        className="px-2.5 py-1.5 rounded-xl bg-[var(--acc)]/10 text-[var(--acc)] border border-[var(--acc)]/20 text-xs font-bold cursor-pointer hover:bg-[var(--acc)]/20 transition-colors flex items-center gap-1"
                      >
                        ✨ فئات افتراضية
                      </button>
                    )}
                    <button
                      onClick={() => {
                        setEditCatId(null);
                        setCatName('');
                        setCatCap('');
                        setIsCatModalOpen(true);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-[var(--pur)]/15 text-[var(--pur)] border border-[var(--pur)]/30 text-xs font-bold cursor-pointer hover:bg-[var(--pur)]/25 transition-colors flex items-center gap-1"
                    >
                      + إضافة فئة وميزانية
                    </button>
                  </div>
                </div>

                {/* Total Category Budgets Summary */}
                {state.categories.length > 0 && (() => {
                  const cur = currentCycleYM(state.monthStartDay);
                  const [start, end] = cycleBounds(cur.y, cur.m, state.monthStartDay);
                  
                  const totalCap = state.categories.reduce((acc, c) => acc + (c.cap || 0), 0);
                  const totalSpent = state.categories.reduce((acc, c) => {
                    const spent = (state.categorySpendLog || [])
                      .filter(x => x.catId === c.id && new Date(x.date + 'T00:00:00') >= start && new Date(x.date + 'T00:00:00') < end)
                      .reduce((sum, x) => sum + x.amount, 0);
                    return acc + spent;
                  }, 0);
                  const overallPct = totalCap > 0 ? Math.min(100, Math.round((totalSpent / totalCap) * 100)) : 0;

                  return (
                    <div className="mb-4 p-3 rounded-2xl bg-white/5 border border-[var(--brd)]/10 space-y-2">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-bold text-[var(--txt)]">إجمالي الميزانيات المحددة للفئات:</span>
                        <span className="font-black text-[var(--pur)]">
                          {totalSpent.toLocaleString()} / {totalCap > 0 ? `${totalCap.toLocaleString()} دج` : 'غير محدد'}
                        </span>
                      </div>
                      {totalCap > 0 && (
                        <div className="space-y-1">
                          <div className="w-full h-3 bg-black/15 dark:bg-white/15 border border-[var(--brd)]/20 rounded-full overflow-hidden shadow-inner">
                            <div
                              className={`h-full rounded-full transition-all duration-500 ${
                                overallPct >= 100
                                  ? 'bg-gradient-to-r from-rose-500 to-red-600'
                                  : overallPct >= 80
                                  ? 'bg-gradient-to-r from-amber-400 to-yellow-500'
                                  : 'bg-gradient-to-r from-emerald-500 to-teal-400'
                              }`}
                              style={{ width: `${overallPct}%` }}
                            />
                          </div>
                          <div className="flex justify-between text-[10px] text-[var(--mut)] font-bold">
                            <span>الاستهلاك الكلي للفئات: <strong className={overallPct >= 100 ? 'text-red-400' : overallPct >= 80 ? 'text-amber-400' : 'text-emerald-400'}>{overallPct}%</strong></span>
                            <span>{totalCap - totalSpent >= 0 ? `متبقي في الميزانيات: ${(totalCap - totalSpent).toLocaleString()} دج` : `تجاوز إجمالي الميزانيات بـ ${(totalSpent - totalCap).toLocaleString()} دج`}</span>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}

                {/* Category List with Budget Progress Bars */}
                <div className="space-y-3 max-h-[380px] overflow-y-auto no-scrollbar">
                  {state.categories.length === 0 ? (
                    <div className="text-center text-xs text-[var(--mut)] py-6 space-y-2">
                      <p>لا توجد فئات ميزانية مضافة بعد.</p>
                      <button
                        onClick={seedDefaultCategories}
                        className="px-4 py-2 rounded-xl bg-[var(--pur)]/15 text-[var(--pur)] border border-[var(--pur)]/30 text-xs font-bold cursor-pointer hover:bg-[var(--pur)]/25 transition-colors"
                      >
                        ✨ إضافة فئات افتراضية مع ميزانياتها الشهريّة
                      </button>
                    </div>
                  ) : (
                    state.categories.map(c => {
                      const cur = currentCycleYM(state.monthStartDay);
                      const [start, end] = cycleBounds(cur.y, cur.m, state.monthStartDay);
                      const spent = (state.categorySpendLog || [])
                        .filter(x => x.catId === c.id && new Date(x.date + 'T00:00:00') >= start && new Date(x.date + 'T00:00:00') < end)
                        .reduce((sum, x) => sum + x.amount, 0);

                      const cap = c.cap || 0;
                      const hasCap = cap > 0;
                      const rawPct = hasCap ? Math.round((spent / cap) * 100) : 0;
                      const displayPct = Math.min(100, rawPct);
                      const isOver = hasCap && spent > cap;
                      const remaining = cap - spent;

                      return (
                        <div key={c.id} className="p-3 rounded-2xl bg-white/5 border border-[var(--brd)]/15 space-y-2 hover:border-[var(--pur)]/30 transition-colors">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-black text-[var(--txt)]">{c.name}</span>
                              {hasCap ? (
                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                  isOver ? 'bg-red-500/15 text-red-400 border border-red-500/20' : rawPct >= 80 ? 'bg-amber-500/15 text-amber-400 border border-amber-500/20' : 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20'
                                }`}>
                                  {isOver ? `🔴 تجاوز بـ ${Math.abs(remaining).toLocaleString()} دج` : `🟢 متبقي ${remaining.toLocaleString()} دج`}
                                </span>
                              ) : (
                                <span className="text-[10px] text-[var(--mut)] bg-white/5 px-2 py-0.5 rounded-full border border-[var(--brd)]/10">
                                  ⚪ ميزانية غير محددة
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-black text-[var(--txt)]">
                                {spent.toLocaleString()} {hasCap ? `/ ${cap.toLocaleString()}` : ''} <span className="text-[10px] font-normal text-[var(--mut)]">دج</span>
                              </span>
                              <button
                                onClick={() => {
                                  setEditCatId(c.id);
                                  setCatName(c.name);
                                  setCatCap(c.cap ? String(c.cap) : '');
                                  setIsCatModalOpen(true);
                                }}
                                title="تعيين / تعديل الميزانية"
                                className="p-1.5 rounded-lg text-[var(--mut)] hover:text-[var(--acc)] hover:bg-white/10 transition-colors"
                              >
                                <Edit2 size={12} />
                              </button>
                              <button
                                onClick={() => deleteCategory(c.id)}
                                title="حذف الفئة"
                                className="p-1.5 rounded-lg text-[var(--red)]/60 hover:text-[var(--red)] hover:bg-white/10 transition-colors"
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                          </div>

                          {/* Consumption Progress Bar */}
                          {hasCap ? (
                            <div className="space-y-1">
                              <div className="relative w-full h-3 bg-black/15 dark:bg-white/15 border border-[var(--brd)]/20 rounded-full overflow-hidden shadow-inner">
                                <div
                                  className={`h-full rounded-full transition-all duration-500 ${
                                    isOver
                                      ? 'bg-gradient-to-r from-rose-500 to-red-600'
                                      : rawPct >= 80
                                      ? 'bg-gradient-to-r from-amber-400 to-yellow-500'
                                      : 'bg-gradient-to-r from-emerald-500 to-teal-400'
                                  }`}
                                  style={{ width: `${displayPct}%` }}
                                />
                              </div>
                              <div className="flex justify-between items-center text-[10px] text-[var(--mut)]">
                                <span>نسبة استهلاك الميزانية: <strong className={isOver ? 'text-red-400 font-black' : rawPct >= 80 ? 'text-amber-400 font-black' : 'text-emerald-400 font-black'}>{rawPct}%</strong></span>
                                <span>الميزانية الشهرية المحددة: {cap.toLocaleString()} دج</span>
                              </div>
                            </div>
                          ) : (
                            <button
                              onClick={() => {
                                setEditCatId(c.id);
                                setCatName(c.name);
                                setCatCap('');
                                setIsCatModalOpen(true);
                              }}
                              className="text-[10px] text-[var(--pur)] font-bold hover:underline flex items-center gap-1 pt-0.5"
                            >
                              + اضغط هنا لتعيين ميزانية شهرية لهذه الفئة
                            </button>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </Card>

              {/* Add category spend */}
              <Card>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3 border-b border-[var(--brd)]/30 pb-2">
                  <span className="text-xs font-black text-[var(--txt)]">➕ تسجيل مصروف فوري لفئة</span>
                  <div className="flex items-center gap-1.5 text-xs bg-[var(--sur2)] px-2.5 py-1 rounded-xl border border-[var(--brd)]/40 shrink-0">
                    <span className="text-[10px] text-[var(--mut)] font-bold">التاريخ:</span>
                    <input
                      type="date"
                      value={catSpendDate}
                      onChange={e => setCatSpendDate(e.target.value)}
                      className="bg-transparent text-xs text-[var(--acc)] font-bold outline-none cursor-pointer p-0"
                    />
                    {catSpendDate !== todayDate && (
                      <button
                        onClick={() => setCatSpendDate(todayDate)}
                        className="text-[10px] bg-[var(--acc)]/20 text-[var(--acc)] font-bold px-1.5 py-0.5 rounded-lg hover:bg-[var(--acc)]/30 cursor-pointer"
                      >
                        اليوم
                      </button>
                    )}
                  </div>
                </div>
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] text-[var(--mut)] mb-1 block">اختر الفئة</label>
                      <select
                        value={catSpendSel}
                        onChange={e => setCatSpendSel(e.target.value)}
                        className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] h-9 py-2 px-3 rounded-xl outline-none cursor-pointer"
                      >
                        <option value="">الفئة...</option>
                        {state.categories.map(c => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] text-[var(--mut)] mb-1 block">المبلغ (دج)</label>
                      <input
                        type="number"
                        placeholder="500"
                        value={catSpendAmt}
                        onChange={e => setCatSpendAmt(e.target.value)}
                        className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] p-2 rounded-xl outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-[10px] text-[var(--mut)] mb-1 block">ملاحظة أو مذكرة</label>
                    <input
                      type="text"
                      placeholder="قهوة، ملابس، وقود..."
                      value={catSpendNote}
                      onChange={e => setCatSpendNote(e.target.value)}
                      className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] p-2 rounded-xl outline-none"
                    />
                  </div>
                  <button
                    onClick={addCategorySpending}
                    className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[var(--acc2)] to-[var(--acc)] text-[#12151c] text-xs font-bold cursor-pointer"
                  >
                    💾 تسجيل المصروف
                  </button>
                </div>
              </Card>
            </div>
          )}

          {/* Last 30 days scrolling bar chart */}
          <Card>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-black text-[var(--txt)]">📊 سجل الإنفاق لآخر 30 يوماً</span>
              <div className="text-[10px] text-[var(--mut)] font-bold hidden sm:block">انقر على أي يوم لاختيار تاريخه للتسجيل</div>
            </div>
            <div className="overflow-x-auto pb-1.5 no-scrollbar">
              <div className="flex items-end gap-1.5 h-[120px] min-w-max pt-4 px-1" dir="rtl">
                {Array.from({ length: 30 }, (_, i) => {
                  const d = new Date();
                  d.setDate(d.getDate() - i);
                  const ds = dateStr(d);
                  const total = getDayTotal(ds);
                  const mx = Math.max(...Array.from({ length: 30 }, (_, j) => {
                    const temp = new Date();
                    temp.setDate(temp.getDate() - j);
                    return getDayTotal(dateStr(temp));
                  }), 1);

                  const h = Math.round((total / mx) * 80) + 4;
                  const dayFormatted = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
                  const dayName = DAYS[d.getDay()];
                  const isSelected = activeSpendDate === ds;

                  return (
                    <div
                      key={ds}
                      title={`${dayName} (${ds}): ${total} دج`}
                      onClick={() => setActiveSpendDate(ds)}
                      className="flex flex-col items-center gap-1 w-9 flex-shrink-0 cursor-pointer group"
                    >
                      <span className="text-[8px] text-[var(--mut)] font-bold group-hover:text-[var(--acc)]">{total > 0 ? total : ''}</span>
                      <div
                        className={`w-5 rounded-t transition-all ${
                          isSelected ? 'ring-2 ring-[var(--acc)] scale-105 shadow-sm' : ''
                        } ${ds === todayDate ? 'border-t-2 border-[var(--acc)]' : ''} ${
                          total >= budget ? 'bg-[var(--red)]' : 'bg-[var(--grn)]'
                        }`}
                        style={{ height: `${h}px` }}
                      />
                      <span className={`text-[9px] font-bold whitespace-nowrap ${isSelected ? 'text-[var(--acc)] font-black' : 'text-[var(--mut)]'}`}>
                        {dayFormatted}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </Card>

          {/* Historical Logs List - Time Range Filter & Budget Analytics */}
          <Card>
            {(() => {
              const filteredDays = getFilteredSpendDays();
              const totalPeriodSpend = filteredDays.reduce((sum, d) => sum + getDayTotal(d), 0);
              
              let periodTargetDays = 1;
              if (timeRangeFilter === 'today') periodTargetDays = 1;
              else if (timeRangeFilter === 'week') periodTargetDays = 7;
              else if (timeRangeFilter === 'month') {
                const [start, end] = getSelectedMonthBounds();
                periodTargetDays = Math.max(1, Math.round((end.getTime() - start.getTime()) / (1000 * 3600 * 24)));
              } else {
                periodTargetDays = Math.max(1, filteredDays.length || 1);
              }

              const periodTargetBudget = budget * periodTargetDays;
              const periodPct = periodTargetBudget > 0 ? Math.min(100, Math.round((totalPeriodSpend / periodTargetBudget) * 100)) : 0;
              const rawPeriodPct = periodTargetBudget > 0 ? Math.round((totalPeriodSpend / periodTargetBudget) * 100) : 0;

              return (
                <>
                  <div className="flex flex-col gap-2.5 mb-4 border-b border-[var(--brd)]/30 pb-3" dir="rtl">
                    {/* Compact Section Header */}
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs sm:text-sm font-black text-[var(--txt)] flex items-center gap-1.5 whitespace-nowrap">
                        <Filter size={15} className="text-[var(--acc)] shrink-0" />
                        تصفية وسجل المصروفات
                      </span>

                      {/* Compact Month Dropdown Selector (only visible when Month filter active) */}
                      {timeRangeFilter === 'month' && (
                        <div className="flex items-center gap-1 bg-[var(--sur2)] px-2 py-0.5 rounded-lg border border-[var(--brd)]/30 text-[11px] shrink-0">
                          <span className="text-[10px] text-[var(--mut)] font-bold whitespace-nowrap">الشهر:</span>
                          <select
                            value={logFilterMonth}
                            onChange={e => setLogFilterMonth(e.target.value)}
                            className="bg-transparent text-[11px] text-[var(--acc)] font-black outline-none cursor-pointer py-0.5"
                          >
                            {getCycleMonthOptions().map(opt => {
                              const [y, m] = opt.split('-').map(Number);
                              return (
                                <option key={opt} value={opt}>
                                  {MONTHS[m - 1]} {y}
                                </option>
                              );
                            })}
                          </select>
                        </div>
                      )}
                    </div>

                    {/* Time Range Filter Tabs */}
                    <div className="grid grid-cols-4 gap-1 p-1 bg-[var(--sur2)] rounded-xl border border-[var(--brd)]/20">
                      {[
                        { id: 'today', label: 'اليوم', icon: '📅' },
                        { id: 'week', label: 'الأسبوع', icon: '📆' },
                        { id: 'month', label: 'الشهر', icon: '🗓️' },
                        { id: 'all', label: 'الكل', icon: '📜' }
                      ].map(tf => (
                        <button
                          key={tf.id}
                          onClick={() => setTimeRangeFilter(tf.id as any)}
                          className={`py-1.5 px-1 rounded-lg text-[11px] sm:text-xs font-black transition-all cursor-pointer whitespace-nowrap text-center flex items-center justify-center gap-1 ${
                            timeRangeFilter === tf.id
                              ? 'bg-[var(--acc)] text-[#12151c] shadow-xs'
                              : 'text-[var(--mut)] hover:text-[var(--txt)] hover:bg-white/5'
                          }`}
                        >
                          <span className="text-[10px] sm:text-xs">{tf.icon}</span>
                          <span>{tf.label}</span>
                        </button>
                      ))}
                    </div>

                    {/* Compact Search Field */}
                    <div className="relative">
                      <Search size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--mut)]" />
                      <input
                        type="text"
                        placeholder="بحث بالمنتج، الفئة أو البيان..."
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        className="w-full bg-[var(--sur2)]/60 border border-[var(--brd)]/20 text-[11px] text-[var(--txt)] pr-7 pl-7 py-1.5 rounded-lg outline-none focus:border-[var(--acc)]/50 transition-colors placeholder:text-[var(--mut)]"
                      />
                      {searchQuery && (
                        <button
                          onClick={() => setSearchQuery('')}
                          className="absolute left-2 top-1/2 -translate-y-1/2 text-[10px] font-bold text-[var(--mut)] hover:text-[var(--txt)] cursor-pointer"
                        >
                          إلغاء
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Filtered Period Budget Progress Summary */}
                  <div className="mb-4 p-3.5 rounded-2xl bg-white/5 border border-[var(--brd)]/15 space-y-2.5" dir="rtl">
                    <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-1.5 text-xs">
                      <div className="flex items-center gap-1.5 font-bold text-[var(--txt)]">
                        <Clock size={14} className="text-[var(--acc)]" />
                        <span>استهلاك ميزانية {
                          timeRangeFilter === 'today' ? 'اليوم' :
                          timeRangeFilter === 'week' ? 'هذا الأسبوع (7 أيام)' :
                          timeRangeFilter === 'month' ? 'الشهر المالي' : 'إجمالي الفترة'
                        }:</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-black text-sm text-[var(--acc)]">
                          {totalPeriodSpend.toLocaleString()} / {periodTargetBudget.toLocaleString()} <span className="text-[10px] font-normal text-[var(--mut)]">دج</span>
                        </span>
                        <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                          rawPeriodPct >= 100
                            ? 'bg-rose-500/15 text-rose-400 border border-rose-500/20'
                            : rawPeriodPct >= 80
                            ? 'bg-amber-500/15 text-amber-400 border border-amber-500/20'
                            : 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20'
                        }`}>
                          {rawPeriodPct >= 100 ? '🔴 تجاوز السقف' : rawPeriodPct >= 80 ? '🟡 اقتراب من السقف' : '🟢 ممتاز وضمن الميزانية'}
                        </span>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="space-y-1">
                      <div className="relative w-full h-3 bg-black/15 dark:bg-white/15 border border-[var(--brd)]/20 rounded-full overflow-hidden shadow-inner">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            rawPeriodPct >= 100
                              ? 'bg-gradient-to-r from-rose-500 to-red-600'
                              : rawPeriodPct >= 80
                              ? 'bg-gradient-to-r from-amber-400 to-yellow-500'
                              : 'bg-gradient-to-r from-emerald-500 to-teal-400'
                          }`}
                          style={{ width: `${periodPct}%` }}
                        />
                      </div>
                      <div className="flex justify-between items-center text-[10px] text-[var(--mut)] font-bold">
                        <span>نسبة الاستهلاك للفترة: <strong className={rawPeriodPct >= 100 ? 'text-red-400' : rawPeriodPct >= 80 ? 'text-amber-400' : 'text-emerald-400'}>{rawPeriodPct}%</strong></span>
                        <span>
                          {periodTargetBudget - totalPeriodSpend >= 0
                            ? `متبقي من ميزانية الفترة: ${(periodTargetBudget - totalPeriodSpend).toLocaleString()} دج`
                            : `تجاوز ميزانية الفترة بـ ${(totalPeriodSpend - periodTargetBudget).toLocaleString()} دج`}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Transactions List */}
                  <div className="space-y-3 max-h-[420px] overflow-y-auto no-scrollbar" dir="rtl">
                    {filteredDays.length === 0 ? (
                      <div className="text-center text-xs text-[var(--mut)] py-8 space-y-1">
                        <p className="font-bold">لا توجد عمليات صرف مسجلة في هذا النطاق الزمني.</p>
                        {searchQuery && <p className="text-[11px] text-[var(--mut)]">جرب تغيير كلمة البحث أو اختيار نطاق زمني مختلف</p>}
                      </div>
                    ) : (
                      filteredDays.map(date => {
                        const total = getDayTotal(date);
                        const itemsSummary = getDayItemsSummary(date);
                        const parts = date.split('-');
                        const formattedDateStr = `${parts[2]}/${parts[1]}/${parts[0]}`;
                        const dateObj = new Date(date + 'T00:00:00');
                        const dayName = DAYS[dateObj.getDay()];
                        const catSpends = (state.categorySpendLog || []).filter(x => x.date === date);

                        return (
                          <div
                            key={date}
                            className="p-3.5 rounded-2xl bg-[var(--sur2)]/60 border border-[var(--brd)] hover:border-[var(--acc)]/40 transition-all space-y-2.5 shadow-sm"
                          >
                            <div className="flex justify-between items-center" dir="rtl">
                              <div className="flex items-center gap-2">
                                <span className="w-2.5 h-2.5 rounded-full bg-[var(--acc)] inline-block" />
                                <span className="text-xs sm:text-sm font-black text-[var(--txt)]">{dayName} ({formattedDateStr})</span>
                                {date === todayDate && (
                                  <span className="text-[10px] bg-[var(--acc)]/20 text-[var(--acc)] font-bold px-1.5 py-0.5 rounded-lg">اليوم</span>
                                )}
                              </div>
                              <div className="flex items-center gap-2">
                                <span className={`text-xs sm:text-sm font-black px-2.5 py-1 rounded-xl ${
                                  total >= budget 
                                    ? 'bg-rose-500/15 text-rose-400 border border-rose-500/30' 
                                    : 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                                }`}>
                                  {total.toLocaleString()} دج
                                </span>
                                <button
                                  onClick={() => deleteDaySpending(date)}
                                  title="حذف سجل المصروفات لهذا اليوم بالكامل"
                                  className="p-1 rounded-lg text-rose-400/70 hover:text-rose-400 hover:bg-rose-500/15 transition-colors cursor-pointer"
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </div>

                            <div className="space-y-1.5 pt-1 border-t border-[var(--brd)]/40" dir="rtl">
                              {catSpends.length > 0 && (
                                <div className="flex flex-wrap gap-1.5">
                                  {catSpends.map(c => {
                                    const cat = state.categories.find(x => x.id === c.catId);
                                    return (
                                      <span
                                        key={c.id}
                                        className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg text-[11px] font-extrabold bg-[var(--sur)] border border-[var(--brd)] text-[var(--txt)] shadow-2xs"
                                      >
                                        <span>🏷️ {cat?.name || 'فئة'}: {c.amount.toLocaleString()} دج {c.note ? `(${c.note})` : ''}</span>
                                        <button
                                          onClick={() => deleteCategorySpending(c.id)}
                                          className="text-rose-400 hover:text-rose-500 text-[10px] font-bold p-0.5"
                                          title="حذف المصروف"
                                        >
                                          ✕
                                        </button>
                                      </span>
                                    );
                                  })}
                                </div>
                              )}

                              {itemsSummary ? (
                                <div className="flex flex-wrap gap-1.5">
                                  {itemsSummary.split('، ').map((chip, idx) => (
                                    <span
                                      key={idx}
                                      className="inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-extrabold bg-[var(--sur)] border border-[var(--brd)] text-[var(--txt)] shadow-2xs"
                                    >
                                      {chip}
                                    </span>
                                  ))}
                                </div>
                              ) : (
                                <span className="text-xs text-[var(--mut)] font-bold">مصاريف مسجلة</span>
                              )}
                            </div>
                          </div>
                        );
                      })

                    )}
                  </div>
                </>
              );
            })()}
          </Card>
        </div>
      )}

      {/* Tab: Income Logger */}
      {activeTab === 'inc' && (
        <Card>
          <div className="text-sm font-black text-[var(--grn)] mb-3 flex items-center gap-1">
            <TrendingUp size={16} />
            <span>💵 تسجيل المداخيل والأرباح الشهرية</span>
          </div>

          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] text-[var(--mut)] mb-1 block">المبلغ (دج)</label>
                <input
                  type="number"
                  placeholder="20000"
                  value={incAmt}
                  onChange={e => setIncAmt(e.target.value)}
                  className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] p-2 rounded-xl outline-none"
                />
              </div>
              <div>
                <label className="text-[10px] text-[var(--mut)] mb-1 block">ملاحظة / البيان</label>
                <input
                  type="text"
                  placeholder="راتب، مكافأة..."
                  value={incNote}
                  onChange={e => setIncNote(e.target.value)}
                  className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] p-2 rounded-xl outline-none"
                />
              </div>
            </div>

            <button
              onClick={saveIncome}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-emerald-400 to-[var(--grn)] text-[#12151c] text-xs font-bold cursor-pointer"
            >
              + تسجيل المدخول
            </button>
          </div>

          <div className="mt-4 pt-4 border-t border-[var(--brd)] space-y-2">
            <div className="text-xs font-bold text-[var(--txt)] mb-2">📋 سجل الواردات الشهرية</div>
            <div className="space-y-2 max-h-[250px] overflow-y-auto no-scrollbar">
              {state.incomeLog.length === 0 ? (
                <div className="text-center text-xs text-[var(--mut)] py-4">لا توجد مداخيل مسجلة بعد.</div>
              ) : (
                state.incomeLog.slice().reverse().map((inc, i) => (
                  <div key={i} className="flex justify-between items-center p-2 rounded-xl bg-white/5 border border-[var(--brd)]/5">
                    <div>
                      <div className="text-xs font-black text-[var(--grn)]">+{inc.amount} دج</div>
                      <div className="text-[9px] text-[var(--mut)] mt-0.5">{inc.date} · {inc.note || 'وارد يدوي'}</div>
                    </div>
                    <button
                      onClick={() => deleteIncome(state.incomeLog.length - 1 - i)}
                      className="text-[var(--red)]/60 hover:text-[var(--red)] p-1.5"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </Card>
      )}

      {/* Tab: Loans Drawer */}
      {activeTab === 'loans' && (
        <div className="space-y-4">
          <TabBar
            tabs={[
              { id: 'given', label: '📤 قروض منّي' },
              { id: 'debt', label: '📥 ديون عليّ' },
              { id: 'stats', label: '📊 إحصاء شامل' }
            ]}
            activeTab={activeLoansSub}
            onChange={setActiveLoansSub}
            className="mb-1 bg-white/5 p-1 rounded-xl"
          />

          {/* SubTab: Debts */}
          {activeLoansSub === 'debt' && (
            <Card>
              <div className="flex items-center justify-between mb-3 border-b border-[var(--brd)] pb-2">
                <div>
                  <span className="text-xs font-black text-[var(--txt)]">📥 ديون ومستحقات عليّ سدادها (معلقة)</span>
                  <div className="text-[10px] text-[var(--red)] mt-0.5 font-bold">
                    إجمالي المستحق حالياً: {state.loans.filter(l => l.status === 'pending').reduce((s, x) => s + debtLeft(x), 0).toLocaleString()} دج
                  </div>
                </div>
                <button
                  onClick={() => setIsLoanModalOpen(true)}
                  className="px-3 py-1.5 rounded-xl bg-red-500/10 text-[var(--red)] border border-red-500/20 text-xs font-bold cursor-pointer hover:bg-red-500/20 transition-colors"
                >
                  + دين جديد
                </button>
              </div>

              <div className="space-y-2 max-h-[350px] overflow-y-auto no-scrollbar">
                {state.loans.filter(l => l.status === 'pending').length === 0 ? (
                  <div className="text-center text-xs text-[var(--mut)] py-6">🎉 لا توجد ديون معلقة عليك حالياً.</div>
                ) : (
                  state.loans
                    .map((l, idx) => ({ ...l, _origIdx: idx }))
                    .filter(l => l.status === 'pending')
                    .map(l => (
                      <div key={l._origIdx} className="p-2.5 rounded-xl bg-white/5 border border-[var(--brd)]/10 space-y-1.5 hover:border-red-500/30 transition-colors">
                        {/* Line 1: Name, Amount & Actions */}
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-black text-[var(--txt)]">{l.creditor}</span>
                            <span className="text-[9px] px-1.5 py-0.5 rounded-full font-bold bg-red-500/15 text-[var(--red)]">
                              معلق ⏳
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            <span className="text-xs font-black text-[var(--red)]">{debtLeft(l).toLocaleString()} دج</span>
                            <button
                              onClick={() => {
                                setPayLoanIdx(l._origIdx);
                                setPayLoanAmt(String(debtLeft(l)));
                                setIsPayLoanModalOpen(true);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-[var(--grn)]/15 text-[var(--grn)] border border-[var(--grn)]/25 text-[10px] font-bold cursor-pointer hover:bg-[var(--grn)]/25 transition-colors"
                            >
                              ✅ تسديد
                            </button>
                            <button
                              onClick={() => deleteLoan(l._origIdx)}
                              className="p-1 text-[var(--red)]/60 hover:text-[var(--red)]"
                              title="حذف القيد"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>

                        {/* Line 2: Small details underneath */}
                        <div className="text-[10px] text-[var(--mut)] flex items-center justify-between pt-1 border-t border-[var(--brd)]/5">
                          <span>📅 {l.date} {l.due ? `· الاستحقاق: ${l.due}` : ''} · المصدر: {getSourceLabel(l.src)}{(l.paidAmount || 0) > 0 ? ` · سُدّد ${debtPaid(l).toLocaleString()} من ${l.amount.toLocaleString()}` : ''}</span>
                          {l.note && <span className="text-[var(--acc)]">💡 {l.note}</span>}
                        </div>
                      </div>
                    ))
                )}
              </div>
            </Card>
          )}

          {/* SubTab: Given Loans */}
          {activeLoansSub === 'given' && (
            <div className="space-y-4">
              <Card>
                <div className="text-xs font-black text-[var(--txt)] mb-2">📤 منح قرض جديد لشخص</div>
                <div className="space-y-2.5">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] text-[var(--mut)] mb-1 block">اسم المقترض</label>
                      <input
                        type="text"
                        placeholder="أحمد، محمد..."
                        value={givenLoanName}
                        onChange={e => setGivenLoanName(e.target.value)}
                        className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] h-9 py-2 px-3 rounded-xl outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-[var(--mut)] mb-1 block">المبلغ (دج)</label>
                      <input
                        type="number"
                        placeholder="5000"
                        value={givenLoanAmt}
                        onChange={e => setGivenLoanAmt(e.target.value)}
                        className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] h-9 py-2 px-3 rounded-xl outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] text-[var(--mut)] mb-1 block">مصدر الدفع</label>
                      <select
                        value={givenLoanSrc}
                        onChange={e => setGivenLoanSrc(e.target.value as any)}
                        className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] h-9 py-2 px-3 rounded-xl outline-none cursor-pointer"
                      >
                        <option value="other">🗂️ مكان آخر (مستقل)</option>
                        <option value="income">💵 من المداخيل الحالية</option>
                        <option value="vault">🔒 من الخزانة</option>
                        <option value="bank">🏦 من البنك</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] text-[var(--mut)] mb-1 block">ملاحظات</label>
                      <input
                        type="text"
                        placeholder="ملاحظات..."
                        value={givenLoanNote}
                        onChange={e => setGivenLoanNote(e.target.value)}
                        className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] h-9 py-2 px-3 rounded-xl outline-none"
                      />
                    </div>
                  </div>

                  <button
                    onClick={saveGivenLoan}
                    className="w-full py-2.5 rounded-xl bg-gradient-to-r from-purple-400 to-[var(--pur)] text-[#12151c] text-xs font-bold cursor-pointer"
                  >
                    📤 منح القرض المالي
                  </button>
                </div>
              </Card>

              {/* Given Loans Pending List */}
              <Card>
                <div className="flex items-center justify-between mb-2 pb-2 border-b border-[var(--brd)]">
                  <div>
                    <div className="text-xs font-black text-[var(--txt)]">📤 قروضي الممنوحة للآخرين (معلقة)</div>
                    <div className="text-[10px] text-[var(--pur)] font-bold mt-0.5">
                      إجمالي المبالغ المستحقة لك: {(state.vaultLoans?.filter(l => l.status === 'pending').reduce((s, x) => s + givenLeft(x), 0) || 0).toLocaleString()} دج
                    </div>
                  </div>
                </div>

                <div className="space-y-2 max-h-[350px] overflow-y-auto no-scrollbar">
                  {!state.vaultLoans || state.vaultLoans.filter(l => l.status === 'pending').length === 0 ? (
                    <div className="text-center text-xs text-[var(--mut)] py-6">لا توجد قروض ممنوحة معلّقة.</div>
                  ) : (
                    state.vaultLoans
                      .map((l, idx) => ({ ...l, _i: idx }))
                      .filter(l => l.status === 'pending')
                      .map(l => (
                        <div key={l._i} className="p-2.5 rounded-xl bg-white/5 border border-[var(--brd)]/10 space-y-1.5 hover:border-[var(--pur)]/30 transition-colors">
                          {/* Line 1: Name, Amount & Actions */}
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-black text-[var(--txt)]">{l.name}</span>
                              <span className="text-[9px] px-1.5 py-0.5 rounded-full font-bold bg-amber-500/15 text-amber-400">
                                معلق ⏳
                              </span>
                            </div>

                            <div className="flex items-center gap-2">
                              <span className="text-xs font-black text-[var(--pur)]">{givenLeft(l).toLocaleString()} دج</span>
                              <button
                                onClick={() => {
                                  setReturnGivenIdx(l._i);
                                  setReturnGivenAmt(String(givenLeft(l)));
                                  setIsReturnGivenModalOpen(true);
                                }}
                                className="px-2.5 py-1 rounded-lg bg-[var(--grn)]/15 text-[var(--grn)] border border-[var(--grn)]/25 text-[10px] font-bold cursor-pointer hover:bg-[var(--grn)]/25 transition-colors"
                              >
                                ✅ استرجاع
                              </button>
                              <button
                                onClick={() => deleteGivenLoan(l._i)}
                                className="p-1 text-[var(--red)]/60 hover:text-[var(--red)]"
                                title="حذف القيد"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </div>

                          {/* Line 2: Small details underneath */}
                          <div className="text-[10px] text-[var(--mut)] flex items-center justify-between pt-1 border-t border-[var(--brd)]/5">
                            <span>📅 {l.date} · المصدر: {getSourceLabel(l.source)}{(l.returnedAmount || 0) > 0 ? ` · استُرجع ${givenReturned(l).toLocaleString()} من ${l.amount.toLocaleString()}` : ''}</span>
                            {l.note && <span className="text-[var(--acc)]">💡 {l.note}</span>}
                          </div>
                        </div>
                      ))
                  )}
                </div>
              </Card>
            </div>
          )}



          {/* SubTab: Stats (إحصاء شامل) */}
          {activeLoansSub === 'stats' && (() => {
            const pendingDebts = state.loans.reduce((s, x) => s + debtLeft(x), 0);
            const paidDebts = state.loans.reduce((s, x) => s + debtPaid(x), 0);
            const totalDebts = pendingDebts + paidDebts;

            const pendingGiven = (state.vaultLoans || []).reduce((s, x) => s + givenLeft(x), 0);
            const returnedGiven = (state.vaultLoans || []).reduce((s, x) => s + givenReturned(x), 0);
            const totalGiven = pendingGiven + returnedGiven;

            const netBalance = pendingGiven - pendingDebts;

            return (
              <div className="space-y-3">
                <Card className="text-center p-4">
                  <div className="text-xs font-bold text-[var(--mut)] mb-1">⚖️ صافي موقف القروض المالي (لي - عليّ)</div>
                  <div className={`text-3xl font-black ${netBalance >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {netBalance >= 0 ? `+${netBalance.toLocaleString()}` : `${netBalance.toLocaleString()}`} دج
                  </div>
                  <div className="text-[10px] text-[var(--mut)] mt-1">
                    {netBalance >= 0
                      ? 'فائض إيجابي: مستحقاتك الخارجية تغطي جميع ديونك المطلوبة'
                      : 'عجز: الديون التي عليك أكثر من القروض التي منحتها للغير'}
                  </div>
                </Card>

                <div className="grid grid-cols-2 gap-2.5">
                  <Card className="p-3">
                    <div className="text-xs font-black text-red-400 mb-2 border-b border-[var(--brd)] pb-1">📥 ديون عليّ (مطلوبات)</div>
                    <div className="space-y-1.5 text-xs">
                      <div className="flex justify-between">
                        <span className="text-[var(--mut)]">المعلق حالياً:</span>
                        <strong className="text-red-400">{pendingDebts.toLocaleString()} دج</strong>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[var(--mut)]">المسدد سابقاً:</span>
                        <strong className="text-emerald-400">{paidDebts.toLocaleString()} دج</strong>
                      </div>
                      <div className="flex justify-between pt-1 border-t border-[var(--brd)]/10 font-bold">
                        <span>إجمالي المسجل:</span>
                        <span>{totalDebts.toLocaleString()} دج</span>
                      </div>
                    </div>
                  </Card>

                  <Card className="p-3">
                    <div className="text-xs font-black text-purple-400 mb-2 border-b border-[var(--brd)] pb-1">📤 قروض لي (مستحقات)</div>
                    <div className="space-y-1.5 text-xs">
                      <div className="flex justify-between">
                        <span className="text-[var(--mut)]">المعلق خارجياً:</span>
                        <strong className="text-amber-400">{pendingGiven.toLocaleString()} دج</strong>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[var(--mut)]">المسترجع سابقاً:</span>
                        <strong className="text-blue-400">{returnedGiven.toLocaleString()} دج</strong>
                      </div>
                      <div className="flex justify-between pt-1 border-t border-[var(--brd)]/10 font-bold">
                        <span>إجمالي المسجل:</span>
                        <span>{totalGiven.toLocaleString()} دج</span>
                      </div>
                    </div>
                  </Card>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* Tab: Vault Drawer */}
      {activeTab === 'vault' && (
        <div className="space-y-4">
          <Card className="text-center p-5">
            <div className="text-xs text-[var(--mut)] mb-1">🔒 رصيد الخزانة الحالي</div>
            <div className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-[var(--acc2)] to-[var(--acc)]">
              {state.vault.balance || 0} دج
            </div>
            <div className="text-[10px] text-[var(--mut)] mt-1.5">مبالغ وحصص موضوعة جانباً، لا تحتسب كمصاريف جارية</div>
          </Card>

          {/* Deposit in vault */}
          <Card>
            <div className="text-xs font-black text-[var(--txt)] mb-2">➕ إيداع وتحويل مبالغ للخزانة</div>
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] text-[var(--mut)] mb-1 block">تحويل من</label>
                  <select
                    value={vaultDepSrc}
                    onChange={e => setVaultDepSrc(e.target.value as any)}
                    className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] h-9 py-2 px-3 rounded-xl outline-none cursor-pointer"
                  >
                    <option value="other">🗂️ مصدر خارجي</option>
                    <option value="income">💵 من المداخيل الحالية</option>
                    <option value="bank">🏦 من حسابي البنكي</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] text-[var(--mut)] mb-1 block">المبلغ (دج)</label>
                  <input
                    type="number"
                    placeholder="2000"
                    value={vaultDepAmt}
                    onChange={e => setVaultDepAmt(e.target.value)}
                    className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] h-9 py-2 px-3 rounded-xl outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="text-[10px] text-[var(--mut)] mb-1 block">ملاحظة</label>
                <input
                  type="text"
                  placeholder="ادخار..."
                  value={vaultDepNote}
                  onChange={e => setVaultDepNote(e.target.value)}
                  className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] h-9 py-2 px-3 rounded-xl outline-none"
                />
              </div>
              <button
                onClick={handleVaultDeposit}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[var(--acc2)] to-[var(--acc)] text-[#12151c] text-xs font-bold cursor-pointer"
              >
                🔒 إيداع بالخزانة
              </button>
            </div>
          </Card>

          {/* Withdraw from vault */}
          <Card>
            <div className="text-xs font-black text-[var(--txt)] mb-2">➖ سحب وتحويل من الخزانة</div>
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] text-[var(--mut)] mb-1 block">المبلغ (دج)</label>
                  <input
                    type="number"
                    placeholder="1000"
                    value={vaultWdAmt}
                    onChange={e => setVaultWdAmt(e.target.value)}
                    className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] h-9 py-2 px-3 rounded-xl outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-[var(--mut)] mb-1 block">إرسال السحب إلى</label>
                  <select
                    value={vaultWdDest}
                    onChange={e => setVaultWdDest(e.target.value as any)}
                    className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] h-9 py-2 px-3 rounded-xl outline-none cursor-pointer"
                  >
                    <option value="income">💵 المداخيل الحالية</option>
                    <option value="bank">🏦 الحساب البنكي</option>
                    <option value="loan">🤝 قرض لشخص خارجي</option>
                    <option value="other">🗂️ مكان آخر (مستقل)</option>
                  </select>
                </div>
              </div>

              {vaultWdDest === 'loan' && (
                <div>
                  <label className="text-[10px] text-[var(--mut)] mb-1 block">اسم المقترض</label>
                  <input
                    type="text"
                    placeholder="أحمد..."
                    value={vaultWdLoanName}
                    onChange={e => setVaultWdLoanName(e.target.value)}
                    className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] h-9 py-2 px-3 rounded-xl outline-none"
                  />
                </div>
              )}

              <div>
                <label className="text-[10px] text-[var(--mut)] mb-1 block">ملاحظة</label>
                <input
                  type="text"
                  placeholder="سحب للضرورة..."
                  value={vaultWdNote}
                  onChange={e => setVaultWdNote(e.target.value)}
                  className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] h-9 py-2 px-3 rounded-xl outline-none"
                />
              </div>

              <button
                onClick={handleVaultWithdraw}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-purple-400 to-[var(--pur)] text-[#12151c] text-xs font-bold cursor-pointer"
              >
                ➖ سحب من الخزانة
              </button>
            </div>
          </Card>

          {/* Vault transaction logs */}
          <Card>
            <div className="text-xs font-black text-[var(--txt)] mb-2">📋 سجل عمليات الخزانة</div>
            <div className="space-y-2 max-h-[250px] overflow-y-auto no-scrollbar">
              {!state.vault.log || state.vault.log.length === 0 ? (
                <div className="text-center text-xs text-[var(--mut)] py-4">لا توجد حركات خزانة مسجلة.</div>
              ) : (
                state.vault.log.slice().reverse().map((l, i) => (
                  <div key={i} className="flex justify-between items-center p-2 rounded-xl bg-white/5 border border-[var(--brd)]/5 text-xs">
                    <div>
                      <div className="font-bold">
                        {l.type === 'deposit' ? '🔒 إيداع بالخزانة' : l.type === 'to_income' ? '➜ 💵 إلى المداخيل' : l.type === 'to_bank' ? '➜ 🏦 إلى البنك' : '➜ 🗂️ تحويل خارجي'}
                      </div>
                      <div className="text-[9px] text-[var(--mut)] mt-0.5">{l.date} {l.note ? `· ${l.note}` : ''}</div>
                    </div>
                    <span className={`font-black ${l.type === 'deposit' || l.type === 'loan_returned' ? 'text-[var(--grn)]' : 'text-[var(--red)]'}`}>
                      {l.type === 'deposit' || l.type === 'loan_returned' ? '+' : '−'} {l.amount} دج
                    </span>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      )}

      {/* Tab: Bank Account */}
      {activeTab === 'bank' && (
        <div className="space-y-4">
          <Card className="text-center p-5">
            <div className="text-xs text-[var(--mut)] mb-1">🏦 رصيد الحساب البنكي الحالي</div>
            <div className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-[var(--blu)]">
              {state.bank.balance || 0} دج
            </div>
            <div className="text-[10px] text-[var(--mut)] mt-1.5">مبالغ ومحافظ رقمية منفصلة، لا تدرج تلقائياً في التكلفة اليومية</div>
          </Card>

          {/* Manual bank deposit */}
          <Card>
            <div className="text-xs font-black text-[var(--txt)] mb-2">➕ إيداع يدوي بالحساب البنكي</div>
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] text-[var(--mut)] mb-1 block">تحويل من</label>
                  <select
                    value={bankDepSrc}
                    onChange={e => setBankDepSrc(e.target.value as any)}
                    className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] h-9 py-2 px-3 rounded-xl outline-none cursor-pointer"
                  >
                    <option value="other">🗂️ مصدر خارجي</option>
                    <option value="income">💵 من المداخيل الحالية</option>
                    <option value="vault">🔒 من الخزانة</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] text-[var(--mut)] mb-1 block">المبلغ (دج)</label>
                  <input
                    type="number"
                    placeholder="5000"
                    value={bankDepAmt}
                    onChange={e => setBankDepAmt(e.target.value)}
                    className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] h-9 py-2 px-3 rounded-xl outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="text-[10px] text-[var(--mut)] mb-1 block">ملاحظة</label>
                <input
                  type="text"
                  placeholder="ملاحظة..."
                  value={bankDepNote}
                  onChange={e => setBankDepNote(e.target.value)}
                  className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] h-9 py-2 px-3 rounded-xl outline-none"
                />
              </div>
              <button
                onClick={handleBankDeposit}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-blue-400 to-[var(--blu)] text-white text-xs font-bold cursor-pointer"
              >
                🏦 إيداع بالبنك
              </button>
            </div>
          </Card>

          {/* Bank Auto Income Rules */}
          <Card>
            <div className="text-xs font-black text-[var(--txt)] mb-1">🔁 جدولة مداخيل تلقائية متكررة</div>
            <div className="text-[10px] text-[var(--mut)] mb-3">مثل: الراتب الشهري كل يوم 8، أو مردودية ربع سنوية</div>
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] text-[var(--mut)] mb-1 block">اسم البند التلقائي</label>
                  <input
                    type="text"
                    placeholder="الراتب، دعم..."
                    value={bankAutoName}
                    onChange={e => setBankAutoName(e.target.value)}
                    className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] h-9 py-2 px-3 rounded-xl outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-[var(--mut)] mb-1 block">المبلغ (دج)</label>
                  <input
                    type="number"
                    placeholder="45000"
                    value={bankAutoAmt}
                    onChange={e => setBankAutoAmt(e.target.value)}
                    className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] h-9 py-2 px-3 rounded-xl outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] text-[var(--mut)] mb-1 block">يوم الشهر (1-28)</label>
                  <input
                    type="number"
                    min="1"
                    max="28"
                    placeholder="8"
                    value={bankAutoDay}
                    onChange={e => setBankAutoDay(e.target.value)}
                    className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] h-9 py-2 px-3 rounded-xl outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-[var(--mut)] mb-1 block">معدل التكرار</label>
                  <select
                    value={bankAutoFreq}
                    onChange={e => setBankAutoFreq(e.target.value as any)}
                    className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] h-9 py-2 px-3 rounded-xl outline-none cursor-pointer"
                  >
                    <option value="monthly">شهرياً</option>
                    <option value="quarterly">كل 3 أشهر</option>
                  </select>
                </div>
              </div>

              <button
                onClick={saveBankAutoRule}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-blue-400 to-[var(--blu)] text-white text-xs font-bold cursor-pointer"
              >
                + إضافة مدخول تلقائي
              </button>

              <div className="space-y-2 mt-4">
                <div className="text-[10px] text-[var(--mut)] font-bold">المداخيل المجدولة حالياً:</div>
                {state.bankAutoRules.length === 0 ? (
                  <div className="text-center text-[10px] text-[var(--mut)] py-2">لا توجد قواعد مضافة.</div>
                ) : (
                  state.bankAutoRules.map((rule, idx) => (
                    <div key={rule.id} className="flex justify-between items-center p-2 rounded-xl bg-white/5 border border-[var(--brd)]/5 text-xs">
                      <div>
                        <div className="font-bold">{rule.name}</div>
                        <div className="text-[9px] text-[var(--mut)] mt-0.5">
                          يوم {rule.day} من الشهر · {rule.freq === 'monthly' ? 'شهرياً' : 'كل 3 أشهر'}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-black text-[var(--grn)]">+{rule.amount} دج</span>
                        <button onClick={() => deleteBankAutoRule(idx)} className="text-[var(--red)]/60">
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </Card>

          {/* Manual bank withdrawal */}
          <Card>
            <div className="text-xs font-black text-[var(--txt)] mb-2">➖ سحب مبالغ وتحويلات من الحساب البنكي</div>
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] text-[var(--mut)] mb-1 block">المبلغ (دج)</label>
                  <input
                    type="number"
                    placeholder="1000"
                    value={bankWdAmt}
                    onChange={e => setBankWdAmt(e.target.value)}
                    className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] h-9 py-2 px-3 rounded-xl outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-[var(--mut)] mb-1 block">إرسال السحب إلى</label>
                  <select
                    value={bankWdDest}
                    onChange={e => setBankWdDest(e.target.value as any)}
                    className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] h-9 py-2 px-3 rounded-xl outline-none cursor-pointer"
                  >
                    <option value="income">💵 المداخيل الحالية</option>
                    <option value="vault">🔒 الخزانة</option>
                    <option value="loan">🤝 قرض لشخص خارجي</option>
                    <option value="other">🗂️ مكان آخر (مستقل)</option>
                  </select>
                </div>
              </div>

              {bankWdDest === 'loan' && (
                <div>
                  <label className="text-[10px] text-[var(--mut)] mb-1 block">اسم المقترض</label>
                  <input
                    type="text"
                    placeholder="أحمد..."
                    value={bankWdLoanName}
                    onChange={e => setBankWdLoanName(e.target.value)}
                    className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] h-9 py-2 px-3 rounded-xl outline-none"
                  />
                </div>
              )}

              <div>
                <label className="text-[10px] text-[var(--mut)] mb-1 block">ملاحظة</label>
                <input
                  type="text"
                  placeholder="ملاحظات السحب..."
                  value={bankWdNote}
                  onChange={e => setBankWdNote(e.target.value)}
                  className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] h-9 py-2 px-3 rounded-xl outline-none"
                />
              </div>

              <button
                onClick={handleBankWithdraw}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-red-400 to-[var(--red)] text-white text-xs font-bold cursor-pointer"
              >
                ➖ سحب من البنك
              </button>
            </div>
          </Card>

          {/* Bank transaction logs */}
          <Card>
            <div className="text-xs font-black text-[var(--txt)] mb-2">📋 سجل عمليات الحساب البنكي</div>
            <div className="space-y-2 max-h-[250px] overflow-y-auto no-scrollbar">
              {!state.bank.log || state.bank.log.length === 0 ? (
                <div className="text-center text-xs text-[var(--mut)] py-4">لا توجد حركات مصرفية مسجلة.</div>
              ) : (
                state.bank.log.slice().reverse().map((l, i) => (
                  <div key={i} className="flex justify-between items-center p-2 rounded-xl bg-white/5 border border-[var(--brd)]/5 text-xs">
                    <div>
                      <div className="font-bold">
                        {l.type === 'deposit' ? '🏦 إيداع بالبنك' : l.type === 'to_income' ? '➜ 💵 إلى المداخيل' : l.type === 'to_vault' ? '➜ 🔒 إلى الخزانة' : '➜ 🗂️ تحويل خارجي'}
                      </div>
                      <div className="text-[9px] text-[var(--mut)] mt-0.5">{l.date} {l.note ? `· ${l.note}` : ''}</div>
                    </div>
                    <span className={`font-black ${l.type === 'deposit' || l.type === 'loan_returned' || l.type === 'auto_income' ? 'text-[var(--grn)]' : 'text-[var(--red)]'}`}>
                      {l.type === 'deposit' || l.type === 'loan_returned' || l.type === 'auto_income' ? '+' : '−'} {l.amount} دج
                    </span>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      )}

      {/* Product Creator/Editor Modal */}
      <Modal isOpen={isProdModalOpen} onClose={() => setIsProdModalOpen(false)} title={editProdId ? '✏️ تعديل منتج' : '🛒 إضافة منتج جديد'}>
        <div className="space-y-3">
          <div>
            <label className="text-xs text-[var(--mut)] mb-1 block">اسم المنتج / السلعة</label>
            <input
              type="text"
              placeholder="مثال: خبز، تونة..."
              value={prodName}
              onChange={e => setProdName(e.target.value)}
              className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] p-2.5 rounded-xl outline-none"
            />
          </div>
          <div>
            <label className="text-xs text-[var(--mut)] mb-1 block">السعر الثابت (دج)</label>
            <input
              type="number"
              placeholder="مثال: 50"
              value={prodPrice}
              onChange={e => setProdPrice(e.target.value)}
              className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] p-2.5 rounded-xl outline-none"
            />
          </div>
          <button
            onClick={saveProduct}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-[var(--acc2)] to-[var(--acc)] text-[#12151c] text-xs font-bold cursor-pointer"
          >
            💾 حفظ التعديل
          </button>
        </div>
      </Modal>

      {/* Category Creator/Editor Modal */}
      <Modal isOpen={isCatModalOpen} onClose={() => setIsCatModalOpen(false)} title={editCatId ? '✏️ تعديل الفئة والميزانية' : '🗂️ إضافة فئة جديدة وتحديد الميزانية'}>
        <div className="space-y-3.5">
          <div>
            <label className="text-xs text-[var(--mut)] mb-1 block font-bold">اسم فئة الإنفاق</label>
            <input
              type="text"
              placeholder="مثال: أكل، فواتير، صحة، مواصلات..."
              value={catName}
              onChange={e => setCatName(e.target.value)}
              className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] p-2.5 rounded-xl outline-none"
            />
          </div>
          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="text-xs text-[var(--mut)] block font-bold">الميزانية الشهرية المحددة للفئة (سقف الإنفاق - دج)</label>
              <span className="text-[10px] text-[var(--pur)] font-bold">الميزانية العامة</span>
            </div>
            <input
              type="number"
              placeholder="مثال: 10000"
              value={catCap}
              onChange={e => setCatCap(e.target.value)}
              className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] p-2.5 rounded-xl outline-none font-bold text-[var(--acc)]"
            />
            {/* Quick Budget Presets */}
            <div className="flex items-center gap-1.5 mt-2 overflow-x-auto no-scrollbar pb-1">
              {[2000, 5000, 10000, 15000, 20000, 30000, 50000].map(amt => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setCatCap(String(amt))}
                  className="px-2.5 py-1 rounded-lg bg-white/5 border border-[var(--brd)]/20 text-[10px] font-bold text-[var(--txt)] hover:bg-[var(--pur)]/20 hover:border-[var(--pur)] transition-colors shrink-0"
                >
                  {amt.toLocaleString()} دج
                </button>
              ))}
            </div>
          </div>
          <button
            onClick={saveCategory}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-[var(--pur)] to-violet-600 text-white text-xs font-bold cursor-pointer shadow-md"
          >
            💾 حفظ الفئة والميزانية
          </button>
        </div>
      </Modal>

      {/* Loans Modal */}
      <Modal isOpen={isLoanModalOpen} onClose={() => setIsLoanModalOpen(false)} title="🤝 تسجيل دين خارجي">
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs text-[var(--mut)] mb-1 block">اسم الدائن (صاحب المال)</label>
              <input
                type="text"
                placeholder="أحمد..."
                value={loanCreditor}
                onChange={e => setLoanCreditor(e.target.value)}
                className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] h-9 py-2 px-3 rounded-xl outline-none"
              />
            </div>
            <div>
              <label className="text-xs text-[var(--mut)] mb-1 block">المبلغ (دج)</label>
              <input
                type="number"
                placeholder="5000"
                value={loanAmount}
                onChange={e => setLoanAmount(e.target.value)}
                className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] h-9 py-2 px-3 rounded-xl outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs text-[var(--mut)] mb-1 block">تاريخ الاستلام</label>
              <input
                type="date"
                value={loanDate}
                onChange={e => setLoanDate(e.target.value)}
                className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] h-9 py-2 px-3 rounded-xl outline-none"
              />
            </div>
            <div>
              <label className="text-xs text-[var(--mut)] mb-1 block">تاريخ السداد المتوقع</label>
              <input
                type="date"
                value={loanDue}
                onChange={e => setLoanDue(e.target.value)}
                className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] h-9 py-2 px-3 rounded-xl outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs text-[var(--mut)] mb-1 block">ملاحظة</label>
              <input
                type="text"
                placeholder="ملاحظات..."
                value={loanNote}
                onChange={e => setLoanNote(e.target.value)}
                className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] h-9 py-2 px-3 rounded-xl outline-none"
              />
            </div>
            <div>
              <label className="text-xs text-[var(--mut)] mb-1 block">أين استلمت المبلغ؟</label>
              <select
                value={loanSrc}
                onChange={e => setLoanSrc(e.target.value as any)}
                className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] h-9 py-2 px-3 rounded-xl outline-none cursor-pointer"
              >
                <option value="other">🗂️ مكان آخر (مستقل)</option>
                <option value="income">💵 يُضاف للمداخيل الحالية</option>
                <option value="vault">🔒 بالخزانة</option>
                <option value="bank">🏦 بحساب البنك</option>
              </select>
            </div>
          </div>

          <button
            onClick={saveLoan}
            className="w-full py-2.5 rounded-xl bg-gradient-to-r from-red-400 to-[var(--red)] text-white text-xs font-bold cursor-pointer hover:opacity-90 transition-opacity"
          >
            💾 حفظ القيد
          </button>
        </div>
      </Modal>

      {/* Pay Debt Modal */}
      <Modal isOpen={isPayLoanModalOpen} onClose={() => setIsPayLoanModalOpen(false)} title="✅ تسديد دين معلق">
        <div className="space-y-3">
          <div>
            <label className="text-xs text-[var(--mut)] mb-1.5 block font-bold">المبلغ (كامل أو جزء منه)</label>
            <div className="flex gap-2">
              <input
                type="number"
                value={payLoanAmt}
                onChange={e => setPayLoanAmt(e.target.value)}
                className="flex-1 bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] p-2 rounded-xl outline-none"
              />
              <button
                type="button"
                onClick={() => { if (payLoanIdx !== null && state.loans[payLoanIdx]) setPayLoanAmt(String(debtLeft(state.loans[payLoanIdx]))); }}
                className="px-3 rounded-xl bg-[var(--sur2)] border border-[var(--brd)] text-[10px] font-bold text-[var(--txt)] cursor-pointer"
              >
                الكامل
              </button>
            </div>
          </div>
          <div>
            <label className="text-xs text-[var(--mut)] mb-1.5 block font-bold">من أي حساب ستدفع المبلغ لمستحقه؟</label>
            <select
              value={payLoanSrc}
              onChange={e => setPayLoanSrc(e.target.value as any)}
              className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] h-9 py-2 px-3 rounded-xl outline-none cursor-pointer"
            >
              <option value="other">🗂️ مكان آخر (مستقل / خارج التطبيق)</option>
              <option value="income">💵 من المداخيل الحالية</option>
              <option value="vault">🔒 من الخزانة</option>
              <option value="bank">🏦 من الحساب البنكي</option>
            </select>
          </div>
          <button
            onClick={confirmPayLoan}
            className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[var(--grn)] to-emerald-500 text-[#12151c] text-xs font-bold cursor-pointer hover:opacity-90 transition-opacity"
          >
            ✅ تأكيد تسديد الدين
          </button>
        </div>
      </Modal>

      {/* Return Given Loan Modal */}
      <Modal isOpen={isReturnGivenModalOpen} onClose={() => setIsReturnGivenModalOpen(false)} title="✅ تسجيل استرجاع قرض ممنوح">
        <div className="space-y-3">
          <div>
            <label className="text-xs text-[var(--mut)] mb-1.5 block font-bold">المبلغ المسترجع (كامل أو جزء منه)</label>
            <div className="flex gap-2">
              <input
                type="number"
                value={returnGivenAmt}
                onChange={e => setReturnGivenAmt(e.target.value)}
                className="flex-1 bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] p-2 rounded-xl outline-none"
              />
              <button
                type="button"
                onClick={() => { const gl = returnGivenIdx !== null ? (state.vaultLoans || [])[returnGivenIdx] : undefined; if (gl) setReturnGivenAmt(String(givenLeft(gl))); }}
                className="px-3 rounded-xl bg-[var(--sur2)] border border-[var(--brd)] text-[10px] font-bold text-[var(--txt)] cursor-pointer"
              >
                الكامل
              </button>
            </div>
          </div>
          <div>
            <label className="text-xs text-[var(--mut)] mb-1.5 block font-bold">إلى أين وُجّه أو أُودع المبلغ المسترجع؟</label>
            <select
              value={returnGivenDest}
              onChange={e => setReturnGivenDest(e.target.value as any)}
              className="w-full bg-[var(--sur2)] border border-[var(--brd)] text-xs text-[var(--txt)] h-9 py-2 px-3 rounded-xl outline-none cursor-pointer"
            >
              <option value="vault">🔒 إيداع بالخزانة</option>
              <option value="bank">🏦 إيداع بالحساب البنكي</option>
              <option value="income">💵 إضافة للمداخيل الحالية</option>
              <option value="other">🗂️ مكان آخر (خارج التطبيق)</option>
            </select>
          </div>
          <button
            onClick={confirmReturnGivenLoan}
            className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[var(--grn)] to-emerald-500 text-[#12151c] text-xs font-bold cursor-pointer hover:opacity-90 transition-opacity"
          >
            ✅ تأكيد استرجاع القرض
          </button>
        </div>
      </Modal>
    </div>
  );
};
