import React, { useMemo, useState } from 'react';
import { Calculator, ExternalLink, Plus, Trash2, Wallet } from 'lucide-react';
import { calculateBudgetSummary, formatEur } from '../../lib/realism';
import {
  BUDGET_CATEGORY_META,
  BudgetCategory,
  BudgetItem,
  TRIP_CONSTRAINTS,
  TripProject,
} from '../../types/trip';
import { KitButton, StatusPill } from '../ui/Primitives';

interface BudgetLedgerScreenProps {
  project: TripProject;
  onAddBudgetItem: (item: Omit<BudgetItem, 'id' | 'createdAt'>) => void;
  onDeleteBudgetItem: (id: string) => void;
}

export const BudgetLedgerScreen: React.FC<BudgetLedgerScreenProps> = ({
  project,
  onAddBudgetItem,
  onDeleteBudgetItem,
}) => {
  const summary = useMemo(() => calculateBudgetSummary(project), [project]);
  const [filterCategory, setFilterCategory] = useState<'all' | BudgetCategory>('all');

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<BudgetCategory>('travel_main');
  const [unitPrice, setUnitPrice] = useState('');
  const [quantity, setQuantity] = useState('4');
  const [quantityUnit, setQuantityUnit] = useState('Personen');
  const [sourceNote, setSourceNote] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');

  const parsedUnitPrice = Math.max(0, Number(unitPrice.replace(',', '.')) || 0);
  const parsedQty = Math.max(0, Number(quantity.replace(',', '.')) || 0);
  const previewLineTotal = parsedUnitPrice * parsedQty;

  const filteredItems = useMemo(() => {
    if (filterCategory === 'all') return project.budgetItems;
    return project.budgetItems.filter((i) => i.category === filterCategory);
  }, [project.budgetItems, filterCategory]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || parsedUnitPrice <= 0 || parsedQty <= 0) return;

    onAddBudgetItem({
      title: title.trim(),
      category,
      unitPrice: parsedUnitPrice,
      quantity: parsedQty,
      quantityUnit: quantityUnit.trim() || '×',
      sourceNote: sourceNote.trim(),
      sourceUrl: sourceUrl.trim() || undefined,
    });

    setTitle('');
    setUnitPrice('');
    setSourceNote('');
    setSourceUrl('');
  };

  const isOverBudget = summary.remaining < 0;

  return (
    <div className="space-y-5">
      {/* Budget Hero Waage */}
      <div className="hbs-card p-5 sm:p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <div className="font-mono-geist text-[11px] uppercase tracking-[0.14em] text-hbs-blue font-semibold">
              Kassenbuch · 4 Personen · 3 Wochen
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-hbs-slate-dark mt-0.5">
              Eure 15.000 €-Budget-Waage
            </h2>
          </div>
          <StatusPill
            tone={isOverBudget ? 'failed' : summary.percentUsed >= 95 ? 'attention' : 'healthy'}
            label={
              isOverBudget
                ? `${formatEur(Math.abs(summary.remaining))} über Limit!`
                : `${formatEur(summary.remaining)} Restbudget`
            }
          />
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
          <div className="hbs-subcard p-3 sm:p-3.5 min-w-0">
            <div className="font-mono-geist text-[10px] uppercase tracking-wider text-hbs-slate-muted">
              Verplant gesamt
            </div>
            <div
              className={`font-outfit font-light text-lg sm:text-2xl xl:text-3xl tabular-nums mt-1 truncate ${
                isOverBudget ? 'text-rose-600' : 'text-hbs-slate-dark'
              }`}
            >
              {formatEur(summary.totalSpent)}
            </div>
          </div>

          <div className="hbs-subcard p-3 sm:p-3.5 min-w-0">
            <div className="font-mono-geist text-[10px] uppercase tracking-wider text-hbs-slate-muted">
              Noch übrig
            </div>
            <div
              className={`font-outfit font-light text-lg sm:text-2xl xl:text-3xl tabular-nums mt-1 truncate ${
                isOverBudget ? 'text-rose-600' : 'text-hbs-teal-deep'
              }`}
            >
              {formatEur(summary.remaining)}
            </div>
          </div>

          <div className="hbs-subcard p-3 sm:p-3.5 min-w-0">
            <div className="font-mono-geist text-[10px] uppercase tracking-wider text-hbs-slate-muted">
              Pro Person (÷ 4)
            </div>
            <div className="font-outfit font-light text-lg sm:text-2xl xl:text-3xl tabular-nums text-hbs-blue-dark mt-1 truncate">
              {formatEur(summary.perPerson)}
            </div>
          </div>

          <div className="hbs-subcard p-3 sm:p-3.5 min-w-0">
            <div className="font-mono-geist text-[10px] uppercase tracking-wider text-hbs-slate-muted">
              Pro Tag (÷ 21)
            </div>
            <div className="font-outfit font-light text-lg sm:text-2xl xl:text-3xl tabular-nums text-hbs-slate-dark mt-1 truncate">
              {formatEur(summary.perDay)}
            </div>
          </div>
        </div>

        {/* Gestapelter Budget-Balken */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-hbs-slate-muted">
            <span>Auslastung des 15.000 €-Budgets</span>
            <span className="font-mono-geist tabular-nums font-bold text-hbs-slate-dark">
              {Math.min(999, summary.percentUsed).toFixed(1)} %
            </span>
          </div>
          <div className="hbs-recessed h-5 rounded-full overflow-hidden flex p-0.5">
            {(Object.keys(BUDGET_CATEGORY_META) as BudgetCategory[]).map((cat) => {
              const value = summary.byCategory[cat];
              if (value <= 0) return null;
              const widthPct = Math.min(
                100,
                (value / Math.max(TRIP_CONSTRAINTS.MAX_BUDGET_EUR, summary.totalSpent)) * 100
              );
              return (
                <div
                  key={cat}
                  style={{
                    width: `${widthPct}%`,
                    backgroundColor: BUDGET_CATEGORY_META[cat].color,
                  }}
                  title={`${BUDGET_CATEGORY_META[cat].shortLabel}: ${formatEur(value)}`}
                  className="h-full first:rounded-l-full last:rounded-r-full transition-all duration-300"
                />
              );
            })}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 pt-1">
            {(Object.keys(BUDGET_CATEGORY_META) as BudgetCategory[]).map((cat) => {
              const meta = BUDGET_CATEGORY_META[cat];
              return (
                <div key={cat} className="hbs-subcard px-2.5 py-2">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-hbs-slate-dark">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: meta.color }}
                    />
                    <span className="truncate">{meta.shortLabel}</span>
                  </div>
                  <div className="font-mono-geist text-xs font-bold text-hbs-slate-dark mt-0.5 tabular-nums">
                    {formatEur(summary.byCategory[cat])}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Formular + Liste */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <form onSubmit={handleSubmit} className="xl:col-span-5 hbs-card p-4 sm:p-5 space-y-3.5">
          <div className="flex items-center gap-2">
            <Calculator className="w-5 h-5 text-hbs-blue" />
            <h3 className="text-base font-bold text-hbs-slate-dark">
              Neuen Kostenpunkt berechnen
            </h3>
          </div>

          <div>
            <label className="block text-xs font-semibold text-hbs-slate-dark mb-1">
              Kategorie
            </label>
            <select
              value={category}
              onChange={(e) => {
                const next = e.target.value as BudgetCategory;
                setCategory(next);
                if (next === 'accommodation') {
                  setQuantity('20');
                  setQuantityUnit('Nächte');
                } else if (next === 'food') {
                  setQuantity('84');
                  setQuantityUnit('Personen-Tage (4×21)');
                } else if (next === 'travel_main' || next === 'activities') {
                  setQuantity('4');
                  setQuantityUnit('Personen');
                } else {
                  setQuantity('1');
                  setQuantityUnit('Pauschal');
                }
              }}
              className="w-full min-h-[44px] px-3 rounded-xl border border-hbs-slate-border bg-white text-sm font-medium"
            >
              {(Object.keys(BUDGET_CATEGORY_META) as BudgetCategory[]).map((cat) => (
                <option key={cat} value={cat}>
                  {BUDGET_CATEGORY_META[cat].label}
                </option>
              ))}
            </select>
            <p className="text-[11px] text-hbs-blue-dark bg-hbs-blue-soft rounded-lg px-2.5 py-1.5 mt-1.5">
              Tipp: {BUDGET_CATEGORY_META[category].tip}
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-hbs-slate-dark mb-1">
              Bezeichnung
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="z. B. Nachtzug Jena–Stockholm hin & zurück"
              className="w-full min-h-[44px] px-3 rounded-xl border border-hbs-slate-border bg-white text-sm"
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-xs font-semibold text-hbs-slate-dark mb-1">
                Einzelpreis (€)
              </label>
              <input
                type="text"
                required
                inputMode="decimal"
                value={unitPrice}
                onChange={(e) => setUnitPrice(e.target.value)}
                placeholder="z. B. 120"
                className="w-full min-h-[44px] px-3 rounded-xl border border-hbs-slate-border bg-white text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-hbs-slate-dark mb-1">
                Anzahl (×)
              </label>
              <input
                type="text"
                required
                inputMode="decimal"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-hbs-slate-border bg-white text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-hbs-slate-dark mb-1">
                Einheit
              </label>
              <input
                type="text"
                value={quantityUnit}
                onChange={(e) => setQuantityUnit(e.target.value)}
                placeholder="Personen / Nächte"
                className="w-full min-h-[44px] px-2.5 rounded-xl border border-hbs-slate-border bg-white text-xs"
              />
            </div>
          </div>

          <div className="hbs-subcard px-3.5 py-2.5 flex items-center justify-between">
            <span className="text-xs font-medium text-hbs-slate-muted">
              Dein Rechenweg: {parsedUnitPrice.toLocaleString('de-DE')} € × {parsedQty} ({quantityUnit})
            </span>
            <span className="font-mono-geist text-sm font-bold text-hbs-blue-dark tabular-nums">
              = {formatEur(previewLineTotal)}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              type="text"
              value={sourceNote}
              onChange={(e) => setSourceNote(e.target.value)}
              placeholder="Quelle / Begründung (optional)"
              className="w-full min-h-[42px] px-3 rounded-xl border border-hbs-slate-border bg-white text-xs sm:text-sm"
            />
            <input
              type="text"
              value={sourceUrl}
              onChange={(e) => setSourceUrl(e.target.value)}
              placeholder="Link https://... (optional)"
              className="w-full min-h-[42px] px-3 rounded-xl border border-hbs-slate-border bg-white text-xs sm:text-sm"
            />
          </div>

          <KitButton type="submit" variant="primary" className="w-full">
            <Plus className="w-4 h-4" />
            <span>Ins Kassenbuch eintragen</span>
          </KitButton>
        </form>

        {/* Liste der Posten */}
        <div className="xl:col-span-7 hbs-card p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Wallet className="w-5 h-5 text-hbs-teal" />
              <h3 className="text-base font-bold text-hbs-slate-dark">
                Eingetragene Ausgaben ({filteredItems.length})
              </h3>
            </div>
            <select
              aria-label="Ausgaben nach Kategorie filtern"
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value as 'all' | BudgetCategory)}
              className="min-h-[40px] px-3 rounded-xl border border-hbs-slate-border bg-white text-xs font-semibold"
            >
              <option value="all">Alle Kategorien</option>
              {(Object.keys(BUDGET_CATEGORY_META) as BudgetCategory[]).map((cat) => (
                <option key={cat} value={cat}>
                  {BUDGET_CATEGORY_META[cat].shortLabel}
                </option>
              ))}
            </select>
          </div>

          {filteredItems.length === 0 ? (
            <div className="hbs-hatched p-6 text-center text-xs sm:text-sm text-hbs-slate-muted">
              Noch keine Kosten in dieser Kategorie eingetragen. Nutze den Rechner links oder
              übernimm Fundstücke aus deiner Recherche!
            </div>
          ) : (
            <div className="space-y-2 max-h-[540px] overflow-y-auto pr-1">
              {filteredItems.map((item) => {
                const meta = BUDGET_CATEGORY_META[item.category];
                const total = item.unitPrice * item.quantity;
                return (
                  <div
                    key={item.id}
                    className="hbs-subcard p-3.5 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: meta.color }}
                        />
                        <span className="font-mono-geist text-[10px] uppercase tracking-wider text-hbs-slate-muted">
                          {meta.shortLabel}
                        </span>
                        <span className="text-sm font-bold text-hbs-slate-dark">{item.title}</span>
                      </div>
                      <div className="text-xs text-hbs-slate-muted flex flex-wrap items-center gap-2">
                        <span className="font-mono-geist">
                          {formatEur(item.unitPrice)} × {item.quantity} {item.quantityUnit}
                        </span>
                        {item.sourceNote && <span>· {item.sourceNote}</span>}
                        {item.sourceUrl && (
                          <a
                            href={
                              item.sourceUrl.startsWith('http')
                                ? item.sourceUrl
                                : `https://${item.sourceUrl}`
                            }
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-hbs-blue hover:underline"
                          >
                            <ExternalLink className="w-3 h-3" />
                            <span>Quelle</span>
                          </a>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono-geist text-sm font-bold text-hbs-slate-dark tabular-nums">
                        {formatEur(total)}
                      </span>
                      <button
                        type="button"
                        aria-label={`Posten ${item.title} löschen`}
                        onClick={() => onDeleteBudgetItem(item.id)}
                        className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-hbs-slate-muted hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
