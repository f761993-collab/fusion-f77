/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X } from 'lucide-react';

// Reusable Modal Component with luxury glass design and rounded corners matching high-fidelity guidelines
interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}

export const Modal: React.FC<ModalProps> = ({ isOpen, onClose, title, children }) => {
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          {/* Backdrop with real premium glass blur */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#060913]/80 backdrop-blur-md"
          />

          {/* Modal Container with premium double-border and extra organic curves */}
          <motion.div
            initial={{ y: '100%', scale: 0.98 }}
            animate={{ y: 0, scale: 1 }}
            exit={{ y: '100%', scale: 0.96 }}
            transition={{ type: 'spring', damping: 28, stiffness: 320 }}
            className="relative w-full sm:max-w-md bg-[var(--bg-modal)] sm:rounded-[36px] border-2 border-[var(--brd)] border-b-0 sm:border-b p-7 pb-28 sm:pb-9 max-h-[85vh] overflow-y-auto rounded-t-[36px] shadow-[0_25px_60px_-15px_rgba(0,0,0,0.6)] z-10"
            dir="rtl"
          >
            {/* Grab Bar for mobile layout aesthetics */}
            <div className="w-16 h-2 bg-[var(--brd)] rounded-full mx-auto mb-6 sm:hidden opacity-60 hover:opacity-100 transition-opacity cursor-pointer" />

            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-black text-[var(--txt)] tracking-tight">{title}</h3>
              <button
                onClick={onClose}
                className="p-2.5 rounded-full bg-[var(--sur2)] hover:bg-[var(--brd)] text-[var(--mut)] hover:text-[var(--txt)] transition-all cursor-pointer border border-[var(--brd)]"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-4">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

// Premium high-fidelity badges
interface BadgeProps {
  type: 'due' | 'ok' | 'muted' | 'accent' | 'purple';
  children: React.ReactNode;
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({ type, children, className = '' }) => {
  const styles = {
    due: 'bg-rose-500/15 text-rose-400 border border-rose-500/30',
    ok: 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30',
    muted: 'bg-[var(--sur2)] text-[var(--mut)] border border-[var(--brd)]',
    accent: 'bg-[var(--acc)]/15 text-[var(--acc)] border border-[var(--acc)]/30',
    purple: 'bg-[var(--pur)]/15 text-[var(--pur)] border border-[var(--pur)]/30',
  };

  return (
    <span className={`inline-flex items-center px-3.5 py-1.5 rounded-[99px] text-[10px] font-black tracking-wide whitespace-nowrap leading-none select-none ${styles[type]} ${className}`}>
      {children}
    </span>
  );
};

// Premium Toggle switch button
interface ToggleProps {
  isOn: boolean;
  onToggle: () => void;
}

export const Toggle: React.FC<ToggleProps> = ({ isOn, onToggle }) => {
  return (
    <button
      onClick={onToggle}
      className={`w-14 h-8 rounded-full relative transition-colors duration-300 focus:outline-none cursor-pointer p-[3px] ${
        isOn ? 'bg-[var(--acc)]' : 'bg-[var(--sur2)] border border-[var(--brd)]'
      }`}
    >
      <div
        className={`w-6 h-6 rounded-full absolute shadow-md transition-all duration-300 ${
          isOn 
            ? 'translate-x-[-24px] right-[4px] bg-[var(--bg2)]' 
            : 'translate-x-0 right-[4px] bg-[var(--mut)]'
        }`}
      />
    </button>
  );
};

// High-fidelity tab bar switchers with animated layouts (fluid feedback like Elizabeth/Leaderboard screen)
interface TabBarProps {
  tabs: Array<{ id: string; label: string }>;
  activeTab: string;
  onChange: (id: string) => void;
  className?: string;
}

export const TabBar: React.FC<TabBarProps> = ({ tabs, activeTab, onChange, className = '' }) => {
  return (
    <div className={`flex items-center gap-1.5 p-1.5 bg-[var(--sur2)]/90 backdrop-blur-md border-2 border-[var(--brd)] rounded-[20px] shadow-sm overflow-x-auto no-scrollbar ${className}`} dir="rtl">
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            onClick={() => onChange(tab.id)}
            className={`relative flex-1 py-2.5 px-4 rounded-[14px] text-xs sm:text-sm font-black transition-all duration-300 cursor-pointer whitespace-nowrap text-center ${
              isActive
                ? 'bg-[var(--acc)] text-[var(--bg)] shadow-md scale-[1.02]'
                : 'text-[var(--mut)] hover:text-[var(--txt)] hover:bg-[var(--sur)]'
            }`}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
};

// Premium visual card with custom glass layers and smooth shadow elevations
export const Card: React.FC<{ children: React.ReactNode; className?: string; onClick?: () => void }> = ({
  children,
  className = '',
  onClick,
}) => {
  return (
    <motion.div
      whileHover={onClick ? { y: -5, scale: 1.01 } : undefined}
      whileTap={onClick ? { scale: 0.98 } : undefined}
      transition={{ type: 'spring', stiffness: 350, damping: 24 }}
      onClick={onClick}
      className={`learning-card ${onClick ? 'cursor-pointer' : ''} ${className}`}
    >
      {children}
    </motion.div>
  );
};
