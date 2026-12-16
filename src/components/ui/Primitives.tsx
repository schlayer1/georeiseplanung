import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, X } from 'lucide-react';
import { SPRING_PILL, SPRING_SNAPPY } from '../../lib/motion';

export type KitButtonVariant =
  | 'dark'
  | 'primary'
  | 'secondary'
  | 'teal'
  | 'action'
  | 'danger'
  | 'ghost';

interface KitButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: KitButtonVariant;
  keycap?: string;
  size?: 'sm' | 'md';
}

export const KitButton: React.FC<KitButtonProps> = ({
  variant = 'secondary',
  keycap,
  size = 'md',
  className = '',
  children,
  ...props
}) => {
  const variantCls: Record<KitButtonVariant, string> = {
    dark: 'hbs-btn-dark',
    primary: 'hbs-btn-primary',
    secondary: 'hbs-btn-secondary',
    teal: 'hbs-btn-teal',
    action: 'hbs-btn-action',
    danger: 'hbs-btn-danger',
    ghost: 'bg-transparent hover:bg-hbs-blue/10 text-hbs-slate-dark',
  };

  const sizeCls = size === 'sm' ? 'min-h-[38px] px-3 text-xs' : 'min-h-[44px] px-4 text-xs sm:text-sm';
  const darkCap =
    variant === 'dark' ||
    variant === 'primary' ||
    variant === 'teal' ||
    variant === 'action' ||
    variant === 'danger';

  return (
    <button
      className={`hbs-btn-base inline-flex items-center justify-center gap-2 font-semibold rounded-[14px] select-none cursor-pointer disabled:opacity-50 disabled:pointer-events-none whitespace-nowrap ${sizeCls} ${variantCls[variant]} ${className}`}
      {...props}
    >
      {children}
      {keycap && (
        <span className={darkCap ? 'hbs-keycap-dark' : 'hbs-keycap'}>{keycap}</span>
      )}
    </button>
  );
};

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  layoutGroupId,
  ariaLabel,
  compact = false,
}: {
  options: { id: T; label: React.ReactNode; ariaLabel?: string }[];
  value: T;
  onChange: (val: T) => void;
  layoutGroupId: string;
  ariaLabel: string;
  compact?: boolean;
}) {
  return (
    <div
      className="hbs-recessed rounded-[14px] p-1 inline-flex items-center gap-0.5"
      role="radiogroup"
      aria-label={ariaLabel}
    >
      {options.map((opt) => {
        const active = value === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={opt.ariaLabel}
            onClick={() => onChange(opt.id)}
            className={`relative ${
              compact ? 'min-h-[34px] px-2.5' : 'min-h-[36px] px-3'
            } rounded-[10px] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              active ? 'text-hbs-slate-dark' : 'text-hbs-slate-muted hover:text-hbs-slate-dark'
            }`}
          >
            {active && (
              <motion.span
                layoutId={layoutGroupId}
                transition={SPRING_PILL}
                className="hbs-raised-pill absolute inset-0 rounded-[10px]"
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export function UnderlineTabs<T extends string>({
  tabs,
  value,
  onChange,
  layoutGroupId,
}: {
  tabs: { id: T; label: string; count?: number }[];
  value: T;
  onChange: (val: T) => void;
  layoutGroupId: string;
}) {
  return (
    <div className="flex items-center gap-5 overflow-x-auto scrollbar-none border-b border-hbs-blue/15">
      {tabs.map((tab) => {
        const active = value === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            className={`relative min-h-[44px] pb-2.5 px-0.5 text-sm font-semibold inline-flex items-center gap-2 shrink-0 transition-colors cursor-pointer ${
              active ? 'text-hbs-slate-dark' : 'text-hbs-slate-muted hover:text-hbs-slate-dark'
            }`}
          >
            <span>{tab.label}</span>
            {tab.count !== undefined && (
              <span className="font-mono-geist text-[11px] px-1.5 py-0.5 rounded-full bg-[#E8F0F5] text-hbs-slate-muted tabular-nums">
                {tab.count}
              </span>
            )}
            {active && (
              <motion.span
                layoutId={layoutGroupId}
                transition={SPRING_PILL}
                className="absolute bottom-0 left-0 right-0 h-[2px] rounded-full bg-hbs-blue"
              />
            )}
          </button>
        );
      })}
    </div>
  );
}

export type PillTone =
  | 'healthy'
  | 'slow'
  | 'waiting'
  | 'running'
  | 'queued'
  | 'failed'
  | 'draft'
  | 'connected'
  | 'attention'
  | 'disconnected';

export const StatusPill: React.FC<{
  tone: PillTone;
  label: string;
}> = ({ tone, label }) => {
  if (tone === 'waiting') {
    return (
      <span className="hbs-glow-teal inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap">
        <span className="w-1.5 h-1.5 rounded-full bg-white" />
        <span>{label}</span>
      </span>
    );
  }

  const map: Record<Exclude<PillTone, 'waiting'>, { bg: string; dot: string; text: string }> = {
    healthy: { bg: 'bg-[#E6FAF7] border-[#00A896]/25', dot: '#00A896', text: 'text-[#006B5F]' },
    connected: { bg: 'bg-[#E6FAF7] border-[#00A896]/25', dot: '#00A896', text: 'text-[#006B5F]' },
    running: { bg: 'bg-[#E6F4F8] border-[#0B7BA7]/25', dot: '#0B7BA7', text: 'text-[#004C6A]' },
    slow: { bg: 'bg-[#FEF7EE] border-[#F39200]/30', dot: '#F39200', text: 'text-[#A76300]' },
    attention: { bg: 'bg-[#FEF7EE] border-[#F39200]/30', dot: '#F39200', text: 'text-[#A76300]' },
    failed: { bg: 'bg-[#FEF2F2] border-[#DC2626]/25', dot: '#DC2626', text: 'text-[#991B1B]' },
    queued: { bg: 'bg-[#E8F0F5] border-[#0B7BA7]/15', dot: '#64748B', text: 'text-[#2C3E50]' },
    draft: { bg: 'bg-slate-100 border-slate-200', dot: '#94A3B8', text: 'text-slate-600' },
    disconnected: { bg: 'bg-slate-100 border-slate-200', dot: '#94A3B8', text: 'text-slate-600' },
  };

  const st = map[tone];
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border whitespace-nowrap ${st.bg} ${st.text}`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full shrink-0 ${
          tone === 'running' ? 'animate-pulse' : ''
        }`}
        style={{ backgroundColor: st.dot }}
      />
      <span>{label}</span>
    </span>
  );
};

export type HistogramTick = 'done' | 'active' | 'fail' | 'queued';

export const MiniHistogram: React.FC<{
  bars: HistogramTick[];
}> = ({ bars }) => {
  const [hovered, setHovered] = useState<number | null>(null);

  return (
    <div className="relative inline-flex items-end gap-[2.5px] h-6 py-0.5">
      {bars.map((tick, idx) => {
        const isQueued = tick === 'queued';
        const color =
          tick === 'active'
            ? '#00A896'
            : tick === 'fail'
            ? '#DC2626'
            : tick === 'done'
            ? '#0B7BA7'
            : 'transparent';
        const height =
          tick === 'active' ? 20 : tick === 'fail' ? 18 : tick === 'done' ? 16 : 12;

        return (
          <span
            key={idx}
            onMouseEnter={() => setHovered(idx)}
            onMouseLeave={() => setHovered(null)}
            className={`w-[4px] rounded-[2px] transition-opacity ${
              isQueued ? 'border border-dashed border-hbs-blue/35' : ''
            } ${hovered === idx ? 'opacity-100 ring-1 ring-hbs-slate-dark/30' : 'opacity-90'}`}
            style={{ height: `${height}px`, backgroundColor: color }}
            title={`Durchlauf #${idx + 1}: ${
              tick === 'done'
                ? 'Erfolgreich'
                : tick === 'active'
                ? 'Aktuell'
                : tick === 'fail'
                ? 'Hinweis / Fehler'
                : 'Geplant'
            }`}
          />
        );
      })}
    </div>
  );
};

export const KitSwitch: React.FC<{
  checked: boolean;
  onChange: (next: boolean) => void;
  label?: string;
}> = ({ checked, onChange, label }) => {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="min-h-[44px] inline-flex items-center gap-2.5 cursor-pointer select-none"
    >
      <span
        className={`w-11 h-6 rounded-full p-0.5 transition-colors flex items-center ${
          checked ? 'bg-hbs-teal shadow-[0_0_12px_rgba(0,168,150,0.4)]' : 'bg-slate-300'
        }`}
      >
        <motion.span
          layout
          transition={SPRING_SNAPPY}
          className={`w-5 h-5 rounded-full bg-white shadow-sm ${
            checked ? 'ml-auto' : 'mr-auto'
          }`}
        />
      </span>
      {label && (
        <span className="text-xs font-semibold text-hbs-slate-dark">{label}</span>
      )}
    </button>
  );
};

export const KitCheckbox: React.FC<{
  checked: boolean;
  onChange: (next: boolean) => void;
  title: string;
  description?: string;
}> = ({ checked, onChange, title, description }) => {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="w-full text-left min-h-[44px] p-3 rounded-[16px] hbs-row-hover flex items-start gap-3 cursor-pointer"
    >
      <span
        className={`mt-0.5 w-5 h-5 rounded-full flex items-center justify-center shrink-0 border transition ${
          checked
            ? 'bg-hbs-teal border-hbs-teal text-white shadow-[0_0_10px_rgba(0,168,150,0.35)]'
            : 'bg-white border-slate-300'
        }`}
      >
        {checked && <Check className="w-3 h-3 stroke-[3]" />}
      </span>
      <div>
        <div className="text-sm font-semibold text-hbs-slate-dark">{title}</div>
        {description && <div className="text-xs text-hbs-slate-muted mt-0.5">{description}</div>}
      </div>
    </button>
  );
};

export const KitModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}> = ({ isOpen, onClose, title, subtitle, children, footer }) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-hbs-slate-dark/50 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={title}
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={SPRING_SNAPPY}
            onClick={(e) => e.stopPropagation()}
            className="hbs-card max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden"
          >
            <div className="p-4 sm:p-5 border-b border-hbs-blue/10 flex items-start justify-between gap-3 shrink-0">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-hbs-slate-dark">{title}</h2>
                {subtitle && <p className="text-xs sm:text-sm text-hbs-slate-muted mt-0.5">{subtitle}</p>}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Dialog schließen"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-hbs-slate-muted hover:text-hbs-slate-dark hover:bg-hbs-blue-soft transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">{children}</div>
            {footer && (
              <div className="p-4 sm:p-5 border-t border-hbs-blue/10 bg-hbs-bg flex flex-wrap items-center justify-end gap-2 shrink-0">
                {footer}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
