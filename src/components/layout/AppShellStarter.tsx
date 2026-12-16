import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  ChevronsUpDown,
  Menu,
  Search,
  Settings,
  X,
} from 'lucide-react';
import { SPRING_PILL, SPRING_SNAPPY } from '../../lib/motion';
import { KitButton, KitModal } from '../ui/Primitives';

export interface SkylineNavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  count?: number;
  glowBadge?: number;
  railDot?: boolean;
}

export interface SkylineStatusItem {
  id: string;
  label: string;
  value: string | number;
  tone: 'teal' | 'blue' | 'amber';
  onClick?: () => void;
}

export interface SkylineSearchItem {
  id: string;
  title: string;
  subtitle: string;
  group: string;
  onSelect: () => void;
}

export interface SkylineToast {
  id: string;
  title: string;
  tone?: 'teal' | 'amber' | 'danger' | 'blue';
}

interface AppShellStarterProps {
  appName: string;
  appSubtitle?: string;
  breadcrumb?: string;
  pageTitle: string;
  pageSubtitle?: string;
  activeId: string;
  onNavigate: (id: string) => void;
  navItems: SkylineNavItem[];
  statusItems?: SkylineStatusItem[];
  searchItems?: SkylineSearchItem[];
  user?: { name: string; role: string; initials: string };
  onOpenSettings?: () => void;
  headerActions?: React.ReactNode;
  toasts?: SkylineToast[];
  onDismissToast?: (id: string) => void;
  children: React.ReactNode;
}

/**
 * Schlanke, wiederverwendbare 3-Spalten-Shell für das HBS Skyline UI-Kit.
 * Enthält Dark Icon Rail, Sidebar mit ⌘K-Schnellsuche, Mobile Drawer, animierte Stage & Toasts.
 */
export const AppShellStarter: React.FC<AppShellStarterProps> = ({
  appName,
  appSubtitle = 'Heimbürgeschule Kahla',
  breadcrumb = 'HEIMBÜRGESCHULE',
  pageTitle,
  pageSubtitle,
  activeId,
  onNavigate,
  navItems,
  statusItems = [],
  searchItems = [],
  user = { name: 'Lehrkraft / Nutzer', role: 'HBS Portal', initials: 'HB' },
  onOpenSettings,
  headerActions,
  toasts = [],
  onDismissToast,
  children,
}) => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const go = (id: string) => {
    onNavigate(id);
    setDrawerOpen(false);
    setSearchOpen(false);
  };

  const filteredSearch = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const base: SkylineSearchItem[] = [
      ...navItems.map((n) => ({
        id: `nav-${n.id}`,
        title: n.label,
        subtitle: `${appName} · Bereich öffnen`,
        group: 'Navigation',
        onSelect: () => go(n.id),
      })),
      ...searchItems,
    ];
    if (!q) return base;
    return base.filter(
      (i) =>
        i.title.toLowerCase().includes(q) ||
        i.subtitle.toLowerCase().includes(q) ||
        i.group.toLowerCase().includes(q)
    );
  }, [searchQuery, navItems, searchItems, appName]);

  const renderSidebar = () => (
    <div className="flex flex-col h-full justify-between gap-4">
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-[12px] bg-white p-1 border border-hbs-blue/20 shadow-xs shrink-0 flex items-center justify-center">
              <img
                src="/Siegel_bunt.png"
                alt="Heimbürgeschule Kahla Siegel"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold text-hbs-slate-dark truncate">{appName}</div>
              <div className="text-[11px] text-hbs-slate-muted truncate">{appSubtitle}</div>
            </div>
          </div>
          <ChevronsUpDown className="w-4 h-4 text-hbs-slate-muted shrink-0" />
        </div>

        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          aria-label="Schnellsuche öffnen (Cmd+K)"
          className="hbs-recessed w-full min-h-[44px] px-3 rounded-[14px] flex items-center justify-between gap-2 text-xs text-hbs-slate-muted hover:text-hbs-slate-dark transition cursor-pointer"
        >
          <span className="inline-flex items-center gap-2">
            <Search className="w-4 h-4" />
            <span className="font-medium">Suchen</span>
          </span>
          <span className="hbs-keycap">⌘K</span>
        </button>

        <div className="space-y-1">
          <div className="px-2.5 pb-1 font-mono-geist text-[10px] font-medium tracking-widest uppercase text-hbs-slate-muted">
            BEREICHE
          </div>
          {navItems.map((item) => {
            const active = activeId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => go(item.id)}
                className={`relative w-full min-h-[44px] px-3 rounded-[14px] flex items-center justify-between gap-2 text-sm transition-colors cursor-pointer ${
                  active
                    ? 'font-semibold text-hbs-slate-dark'
                    : 'text-hbs-slate hover:bg-hbs-slate-dark/[0.04] font-medium'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="hbs-starter-sidebar-pill"
                    transition={SPRING_PILL}
                    className="hbs-raised-pill absolute inset-0 rounded-[14px]"
                  />
                )}
                <span className="relative z-10 inline-flex items-center gap-2.5 truncate">
                  <span className={active ? 'text-hbs-blue' : 'text-hbs-slate-muted'}>
                    {item.icon}
                  </span>
                  <span className="truncate">{item.label}</span>
                </span>
                {item.glowBadge !== undefined ? (
                  <span className="relative z-10 hbs-glow-teal px-2 py-0.5 rounded-full text-[11px] font-bold font-mono-geist tabular-nums">
                    {item.glowBadge}
                  </span>
                ) : item.count !== undefined ? (
                  <span className="relative z-10 text-xs font-mono-geist tabular-nums text-hbs-slate-muted">
                    {item.count}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        {statusItems.length > 0 && (
          <div className="space-y-1 pt-1">
            <div className="px-2.5 pb-1 font-mono-geist text-[10px] font-medium tracking-widest uppercase text-hbs-slate-muted">
              STATUS
            </div>
            {statusItems.map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={st.onClick}
                className="w-full min-h-[40px] px-3 rounded-xl flex items-center justify-between text-xs font-medium text-hbs-slate hbs-row-hover cursor-pointer"
              >
                <span className="inline-flex items-center gap-2.5">
                  <span
                    className={`w-2.5 h-2.5 rounded-full ${
                      st.tone === 'teal'
                        ? 'bg-hbs-teal shadow-[0_0_8px_rgba(0,168,150,0.65)]'
                        : st.tone === 'amber'
                        ? 'bg-hbs-amber shadow-[0_0_8px_rgba(243,146,0,0.65)]'
                        : 'bg-hbs-blue'
                    }`}
                  />
                  <span>{st.label}</span>
                </span>
                <span className="font-mono-geist tabular-nums text-hbs-slate-muted">
                  {st.value}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={onOpenSettings}
        className="hbs-subcard w-full p-2.5 flex items-center justify-between gap-2 hover:border-hbs-blue/35 transition text-left cursor-pointer"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-9 h-9 rounded-full bg-hbs-blue text-white text-xs font-bold flex items-center justify-center shrink-0">
            {user.initials}
          </span>
          <div className="min-w-0">
            <div className="text-xs font-bold text-hbs-slate-dark truncate">{user.name}</div>
            <div className="text-[11px] text-hbs-slate-muted truncate">{user.role}</div>
          </div>
        </div>
        <Settings className="w-4 h-4 text-hbs-slate-muted shrink-0" />
      </button>
    </div>
  );

  return (
    <div className="hbs-ground min-h-screen">
      <div className="w-full max-w-[1920px] mx-auto p-3 sm:p-4 lg:p-5">
        {/* Mobile / Tablet Header */}
        <div className="xl:hidden mb-3 hbs-card p-3 flex items-center justify-between gap-2 print:hidden">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-[12px] bg-white p-1 border border-hbs-blue/20 shrink-0">
              <img
                src="/Siegel_bunt.png"
                alt="Heimbürgeschule Kahla Siegel"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <div className="font-mono-geist text-[10px] uppercase tracking-wider text-hbs-blue truncate">
                {appSubtitle}
              </div>
              <div className="text-sm font-bold text-hbs-slate-dark truncate">{pageTitle}</div>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <KitButton
              variant="secondary"
              size="sm"
              aria-label="Suchen"
              onClick={() => setSearchOpen(true)}
              className="px-3 min-h-[44px]"
            >
              <Search className="w-4 h-4" />
            </KitButton>
            <KitButton
              variant="dark"
              size="sm"
              aria-label="Navigation öffnen"
              onClick={() => setDrawerOpen(true)}
              className="px-3 min-h-[44px]"
            >
              <Menu className="w-5 h-5" />
            </KitButton>
          </div>
        </div>

        {/* 3-Spalten Skyline Layout */}
        <div className="flex items-stretch gap-3 lg:gap-4">
          {/* 1. Far-Left Dark Icon Rail */}
          <aside className="hidden lg:flex flex-col gap-3 w-[76px] shrink-0 print:hidden">
            <div className="hbs-rail-upper p-2.5 flex flex-col items-center gap-2">
              <button
                type="button"
                onClick={() => navItems[0] && go(navItems[0].id)}
                aria-label={`${appName} Start`}
                className="w-11 h-11 rounded-[14px] bg-white p-1.5 flex items-center justify-center shadow-sm cursor-pointer hover:scale-[1.03] transition"
              >
                <img
                  src="/Siegel_bunt.png"
                  alt="Heimbürgeschule Kahla Siegel"
                  className="w-full h-full object-contain"
                />
              </button>

              <div className="w-8 h-[1px] bg-white/15 my-1" />

              {navItems.slice(0, 7).map((item) => {
                const active = activeId === item.id;
                return (
                  <div key={item.id} className="relative w-full flex items-center justify-center">
                    {active && (
                      <motion.span
                        layoutId="hbs-starter-rail-indicator"
                        transition={SPRING_SNAPPY}
                        className="hbs-rail-indicator absolute -left-2.5"
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => go(item.id)}
                      aria-label={item.label}
                      title={item.label}
                      className={`relative w-12 h-12 rounded-[16px] flex items-center justify-center transition-colors cursor-pointer ${
                        active
                          ? 'hbs-rail-btn-active text-white'
                          : 'text-slate-300 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      {item.icon}
                      {item.railDot && (
                        <span className="absolute top-2.5 right-2.5 w-2 h-2 rounded-full bg-hbs-teal shadow-[0_0_8px_#00A896]" />
                      )}
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="hbs-rail-lower flex-1 p-3 flex flex-col items-center justify-between gap-4 min-h-[180px]">
              <div
                className="font-mono-geist text-[10px] tracking-[0.22em] text-hbs-slate-muted uppercase select-none my-auto"
                style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
              >
                HBS KAHLA
              </div>
              {onOpenSettings && (
                <button
                  type="button"
                  onClick={onOpenSettings}
                  aria-label="Einstellungen öffnen"
                  className="w-11 h-11 rounded-[14px] hover:bg-white/80 flex items-center justify-center text-hbs-slate-dark transition cursor-pointer"
                >
                  <Settings className="w-[18px] h-[18px]" />
                </button>
              )}
            </div>
          </aside>

          {/* 2. Secondary Sidebar */}
          <aside className="hidden xl:block w-[272px] shrink-0 print:hidden">
            <div className="hbs-sidebar p-4 h-full">{renderSidebar()}</div>
          </aside>

          {/* 3. Main Rounded Stage */}
          <section className="flex-1 min-w-0 hbs-stage p-4 sm:p-6 space-y-5">
            <header className="flex flex-col md:flex-row md:items-end justify-between gap-3 print:hidden">
              <div>
                <div className="font-mono-geist text-[11px] uppercase tracking-[0.14em] text-hbs-blue font-medium">
                  {breadcrumb}
                </div>
                <h1 className="text-2xl sm:text-3xl font-medium tracking-tight text-hbs-slate-dark font-outfit mt-0.5">
                  {pageTitle}
                </h1>
                {pageSubtitle && (
                  <p className="text-xs sm:text-sm text-hbs-slate-muted mt-0.5">{pageSubtitle}</p>
                )}
              </div>
              {headerActions && <div className="flex flex-wrap items-center gap-2">{headerActions}</div>}
            </header>

            <motion.div
              key={activeId}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            >
              {children}
            </motion.div>
          </section>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 xl:hidden flex"
          >
            <div
              className="fixed inset-0 bg-hbs-slate-dark/50 backdrop-blur-xs"
              onClick={() => setDrawerOpen(false)}
            />
            <motion.div
              initial={{ x: -300 }}
              animate={{ x: 0 }}
              exit={{ x: -300 }}
              transition={SPRING_SNAPPY}
              className="relative z-10 w-[290px] max-w-[85vw] h-full overflow-y-auto hbs-sidebar rounded-none rounded-r-[28px] p-4"
            >
              <div className="flex justify-end mb-2">
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Menü schließen"
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl hover:bg-white/70"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              {renderSidebar()}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Cmd+K Search Modal */}
      <KitModal
        isOpen={searchOpen}
        onClose={() => setSearchOpen(false)}
        title="Schnellsuche (⌘K)"
        subtitle={`In ${appName} navigieren und Einträge finden.`}
      >
        <div className="space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-hbs-slate-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Suchen…"
              className="w-full min-h-[46px] pl-10 pr-4 rounded-xl border border-hbs-slate-border bg-hbs-bg text-sm focus:outline-none focus:ring-2 focus:ring-hbs-blue/30"
            />
          </div>
          <div className="max-h-72 overflow-y-auto divide-y divide-hbs-blue/10 rounded-xl border border-hbs-blue/15 bg-white">
            {filteredSearch.map((res) => (
              <button
                key={res.id}
                type="button"
                onClick={() => {
                  res.onSelect();
                  setSearchOpen(false);
                }}
                className="w-full min-h-[44px] px-4 py-2.5 text-left hbs-row-hover flex items-center justify-between gap-3 cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-hbs-slate-dark truncate">
                    {res.title}
                  </div>
                  <div className="text-xs text-hbs-slate-muted truncate">{res.subtitle}</div>
                </div>
                <span className="font-mono-geist text-[10px] uppercase px-2 py-0.5 rounded-full bg-[#E8F0F5] text-hbs-slate-muted shrink-0">
                  {res.group}
                </span>
              </button>
            ))}
          </div>
        </div>
      </KitModal>

      {/* Toast Stack */}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm pointer-events-none print:hidden">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 16, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              transition={SPRING_SNAPPY}
              className="pointer-events-auto hbs-card px-4 py-3 flex items-center justify-between gap-3 shadow-lg"
            >
              <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-hbs-slate-dark">
                <CheckCircle2
                  className={`w-4 h-4 shrink-0 ${
                    t.tone === 'amber'
                      ? 'text-hbs-amber'
                      : t.tone === 'danger'
                      ? 'text-rose-600'
                      : t.tone === 'blue'
                      ? 'text-hbs-blue'
                      : 'text-hbs-teal'
                  }`}
                />
                <span>{t.title}</span>
              </span>
              {onDismissToast && (
                <button
                  type="button"
                  onClick={() => onDismissToast(t.id)}
                  aria-label="Hinweis schließen"
                  className="text-hbs-slate-muted hover:text-hbs-slate-dark cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
};
