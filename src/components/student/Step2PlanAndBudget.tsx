import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowRight,
  BedDouble,
  BookOpen,
  Bus,
  Calculator,
  Calendar,
  CalendarPlus,
  Check,
  ChevronDown,
  ChevronUp,
  Coins,
  Compass,
  ExternalLink,
  Plus,
  Trash2,
  Wallet,
} from 'lucide-react';
import {
  CURRENCY_PRESETS,
  CURATED_RESEARCH_LINKS,
  PRICE_COMPASS_ROWS,
} from '../../data/researchShelf';
import { formatEur } from '../../lib/realism';
import {
  BUDGET_CATEGORY_META,
  BudgetCategory,
  BudgetItem,
  ClassTripConfig,
  DayActivity,
  formatDurationLabel,
  ResearchCard,
  TripDay,
  TripProject,
  TripStop,
} from '../../types/trip';
import { KitButton, SegmentedControl } from '../ui/Primitives';

interface Step2PlanAndBudgetProps {
  project: TripProject;
  classConfig: ClassTripConfig;
  onUpdateDay: (dayNumber: number, patch: Partial<TripDay>) => void;
  onApplyWeekStay: (startDay: number, endDay: number, stayText: string) => void;
  onApplyWeekTransport: (startDay: number, endDay: number, transportText: string) => void;
  onAddActivity: (dayNumber: number, activity: Omit<DayActivity, 'id'>) => void;
  onRemoveActivity: (dayNumber: number, activityId: string) => void;
  onAddBudgetItem: (item: Omit<BudgetItem, 'id' | 'createdAt'>) => void;
  onDeleteBudgetItem: (id: string) => void;
  onPromoteCardToBudget: (card: ResearchCard) => void;
  onPromoteCardToDay: (card: ResearchCard, targetDay: number) => void;
  onDeleteCard: (id: string) => void;
  onPrevStep: () => void;
  onNextStep: () => void;
}

export const Step2PlanAndBudget: React.FC<Step2PlanAndBudgetProps> = ({
  project,
  classConfig,
  onUpdateDay,
  onApplyWeekStay,
  onApplyWeekTransport,
  onAddActivity,
  onRemoveActivity,
  onAddBudgetItem,
  onDeleteBudgetItem,
  onPromoteCardToBudget,
  onPromoteCardToDay,
  onDeleteCard,
  onPrevStep,
  onNextStep,
}) => {
  const totalDays = classConfig.totalDays;
  const totalNights = Math.max(0, totalDays - 1);
  const personCount = classConfig.personCount;
  const weekCount = Math.max(1, Math.ceil(totalDays / 7));

  // Wochen-Navigation im Planer
  const [activeWeekIdx, setActiveWeekIdx] = useState(0);
  const safeWeekIdx = Math.min(activeWeekIdx, weekCount - 1);
  const weekStartDay = safeWeekIdx * 7 + 1;
  const weekEndDay = Math.min(totalDays, (safeWeekIdx + 1) * 7);
  const weekDays = useMemo(
    () => project.days.slice(safeWeekIdx * 7, (safeWeekIdx + 1) * 7),
    [project.days, safeWeekIdx]
  );

  // Pro-Tag Schnell-Eingabe
  const [dayDrafts, setDayDrafts] = useState<Record<number, string>>({});

  // Wochen-Kopf-Eingaben (Unterkunft & Verkehrsmittel)
  const currentWeekStay = useMemo(() => {
    const firstWithStay = weekDays.find((d) => d.dayNumber < totalDays && d.accommodation.trim());
    return firstWithStay?.accommodation || '';
  }, [weekDays, totalDays]);

  const currentWeekTransport = useMemo(() => {
    const firstWithTr = weekDays.find((d) => d.transportNote.trim());
    return firstWithTr?.transportNote || '';
  }, [weekDays]);

  // Kassenbuch-Eingabe
  const [category, setCategory] = useState<BudgetCategory>('travel_main');
  const [title, setTitle] = useState('');
  const [unitPrice, setUnitPrice] = useState('');
  const [quantity, setQuantity] = useState(String(personCount));
  const [quantityUnit, setQuantityUnit] = useState('Personen');
  const [sourceNote, setSourceNote] = useState('');

  // Ausklappbare Hilfen (standardmäßig eingeklappt für Ruhe)
  const [researchOpen, setResearchOpen] = useState(false);
  const [researchTab, setResearchTab] = useState<'links' | 'compass'>('links');
  const [converterOpen, setConverterOpen] = useState(false);
  const [converterMode, setConverterMode] = useState<'currency' | 'split'>('currency');
  const [foreignAmount, setForeignAmount] = useState('');
  const [selectedCurrency, setSelectedCurrency] = useState('SEK');
  const [customRate, setCustomRate] = useState('0.088');
  const [splitTotal, setSplitTotal] = useState('');
  const [splitDivisor, setSplitDivisor] = useState(String(personCount));

  const parsedUnitPrice = Math.max(0, Number(unitPrice.replace(',', '.')) || 0);
  const parsedQty = Math.max(0, Number(quantity.replace(',', '.')) || 0);
  const previewLineTotal = parsedUnitPrice * parsedQty;

  const currencyResult = useMemo(() => {
    const amt = Math.max(0, Number(foreignAmount.replace(',', '.')) || 0);
    const rate = Math.max(0, Number(customRate.replace(',', '.')) || 0);
    return Number((amt * rate).toFixed(2));
  }, [foreignAmount, customRate]);

  const splitResult = useMemo(() => {
    const t = Math.max(0, Number(splitTotal.replace(',', '.')) || 0);
    const d = Math.max(1, Number(splitDivisor.replace(',', '.')) || 1);
    return Number((t / d).toFixed(2));
  }, [splitTotal, splitDivisor]);

  const getStopForDay = (day: TripDay): TripStop | undefined => {
    if (day.stopId) return project.stops.find((s) => s.id === day.stopId);
    return project.stops.find((s) => day.dayNumber >= s.arrivalDay && day.dayNumber <= s.departureDay);
  };

  const handleQuickAddActivity = (e: React.FormEvent, dayNumber: number) => {
    e.preventDefault();
    const text = (dayDrafts[dayNumber] || '').trim();
    if (!text) return;
    onAddActivity(dayNumber, {
      title: text,
      timeOfDay: 'Ganztags',
      notes: '',
    });
    setDayDrafts((prev) => ({ ...prev, [dayNumber]: '' }));
  };

  const handleAddBudgetSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || parsedUnitPrice <= 0 || parsedQty <= 0) return;
    onAddBudgetItem({
      title: title.trim(),
      category,
      unitPrice: parsedUnitPrice,
      quantity: parsedQty,
      quantityUnit: quantityUnit.trim() || '×',
      sourceNote: sourceNote.trim(),
    });
    setTitle('');
    setUnitPrice('');
    setSourceNote('');
  };

  // Bestehende ältere Fundstücke (nur sichtbar, falls Schüler bereits welche gespeichert haben)
  const unpromotedCards = useMemo(
    () => project.researchCards.filter((c) => !c.addedToBudget || !c.addedToPlanner),
    [project.researchCards]
  );

  return (
    <div className="space-y-5">
      {/* Aufklappbare Recherche- & Preis-Kompass-Hilfe direkt oben */}
      <div className="hbs-card p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="text-xs sm:text-sm text-hbs-slate">
            <strong className="text-hbs-slate-dark">Braucht ihr echte Preise oder Ideen?</strong>{' '}
            Öffnet hier direkt unsere Link-Tipps oder den Preis-Kompass – und tragt alles gleich ins
            Kassenbuch ein.
          </div>
          <KitButton
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => setResearchOpen((v) => !v)}
            className="shrink-0"
          >
            <BookOpen className="w-4 h-4 text-hbs-blue" />
            <span>{researchOpen ? 'Recherche-Hilfe schließen' : 'Recherche-Links & Preis-Kompass'}</span>
            {researchOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </KitButton>
        </div>

        {researchOpen && (
          <div className="pt-3 border-t border-hbs-blue/15 space-y-3">
            <div className="flex items-center gap-2">
              <SegmentedControl
                layoutGroupId="step2-research-help"
                ariaLabel="Recherche-Hilfe wählen"
                compact
                value={researchTab}
                onChange={setResearchTab}
                options={[
                  { id: 'links', label: 'Geprüfte Link-Tipps' },
                  { id: 'compass', label: 'Was kostet ungefähr…? (Kompass)' },
                ]}
              />
            </div>

            {researchTab === 'links' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {CURATED_RESEARCH_LINKS.map((res) => (
                  <div
                    key={res.id}
                    className="hbs-subcard p-3 flex flex-col justify-between gap-2"
                  >
                    <div>
                      <div className="text-[11px] font-semibold text-hbs-blue">{res.provider}</div>
                      <div className="text-xs font-bold text-hbs-slate-dark mt-0.5">{res.title}</div>
                      <div className="text-[11px] text-hbs-slate-muted mt-1">{res.grade6Tip}</div>
                    </div>
                    <a
                      href={res.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[34px] px-2.5 rounded-lg bg-white border border-hbs-blue/20 text-xs font-semibold text-hbs-blue hover:bg-hbs-blue-soft inline-flex items-center justify-center gap-1.5"
                    >
                      <span>Öffnen</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
                {PRICE_COMPASS_ROWS.map((row) => (
                  <div
                    key={row.area}
                    className="hbs-subcard p-3 space-y-1 bg-white"
                  >
                    <div className="flex items-center gap-1.5 text-xs font-bold text-hbs-slate-dark">
                      <Compass className="w-3.5 h-3.5 text-hbs-blue shrink-0" />
                      <span>{row.area}</span>
                    </div>
                    <div className="text-[11px] text-hbs-slate-muted">{row.examples}</div>
                    <div className="font-mono-geist text-xs font-bold text-hbs-blue-dark">
                      {row.typicalRange}
                    </div>
                    <div className="text-[11px] text-hbs-teal-deep">✓ {row.grade6Note}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* 2-Spalten-Werkbank: Links Wochen-/Tagesplan, Rechts Kassenbuch */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Linke Spalte: Wochen- & vereinfachte Tageszeilen */}
        <div className="xl:col-span-7 hbs-card p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-hbs-blue" />
              <div>
                <h2 className="text-base sm:text-lg font-bold text-hbs-slate-dark">
                  Unser Reiseplan ({formatDurationLabel(totalDays)})
                </h2>
                <p className="text-xs text-hbs-slate-muted">
                  Tragt einmal pro Woche Schlafplatz & Weg ein – und darunter kurz, was ihr jeden Tag
                  macht.
                </p>
              </div>
            </div>

            {weekCount > 1 && (
              <div className="flex flex-wrap gap-1.5">
                {Array.from({ length: weekCount }, (_, idx) => {
                  const s = idx * 7 + 1;
                  const e = Math.min(totalDays, (idx + 1) * 7);
                  const active = safeWeekIdx === idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setActiveWeekIdx(idx)}
                      className={`min-h-[38px] px-3 rounded-xl text-xs font-bold transition cursor-pointer ${
                        active
                          ? 'bg-hbs-blue text-white shadow-xs'
                          : 'bg-hbs-blue-soft text-hbs-blue-dark hover:bg-hbs-blue/15'
                      }`}
                    >
                      Woche {idx + 1} ({s}–{e})
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Wochen-Kopf: Unterkunft & Verkehrsmittel für die ganze Woche */}
          <div className="hbs-subcard p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-3 bg-hbs-blue-soft/40">
            <div>
              <label className="flex items-center gap-1.5 text-xs font-bold text-hbs-slate-dark mb-1">
                <BedDouble className="w-3.5 h-3.5 text-hbs-teal" />
                <span>
                  Schlafplatz in Woche {safeWeekIdx + 1} (Tag {weekStartDay}–
                  {Math.min(weekEndDay, totalNights)})
                </span>
              </label>
              <input
                type="text"
                value={currentWeekStay}
                onChange={(e) =>
                  onApplyWeekStay(
                    weekStartDay,
                    Math.min(weekEndDay, totalNights),
                    e.target.value
                  )
                }
                placeholder="z. B. Jugendherberge Stockholm (gilt für alle Tage der Woche)"
                className="w-full min-h-[40px] px-3 rounded-xl border border-hbs-slate-border bg-white text-xs sm:text-sm"
              />
            </div>
            <div>
              <label className="flex items-center gap-1.5 text-xs font-bold text-hbs-slate-dark mb-1">
                <Bus className="w-3.5 h-3.5 text-hbs-blue" />
                <span>Wichtigstes Verkehrsmittel (Woche {safeWeekIdx + 1})</span>
              </label>
              <input
                type="text"
                value={currentWeekTransport}
                onChange={(e) =>
                  onApplyWeekTransport(weekStartDay, weekEndDay, e.target.value)
                }
                placeholder="z. B. Nachtzug & U-Bahn"
                className="w-full min-h-[40px] px-3 rounded-xl border border-hbs-slate-border bg-white text-xs sm:text-sm"
              />
            </div>
          </div>

          {/* Einfache Tageszeilen */}
          <div className="space-y-2.5">
            {weekDays.map((day) => {
              const matchedStop = getStopForDay(day);
              const isDeparture = day.dayNumber === 1;
              const isReturn = day.dayNumber === totalDays;

              return (
                <div key={day.dayNumber} className="hbs-subcard p-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-8 h-8 rounded-lg bg-hbs-slate-dark text-white font-mono-geist text-xs font-bold flex items-center justify-center shrink-0">
                        {day.dayNumber}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-bold text-hbs-slate-dark flex items-center gap-2 flex-wrap">
                          <span>Tag {day.dayNumber}</span>
                          {isDeparture && (
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-hbs-blue-light text-hbs-blue-dark">
                              Hinreise
                            </span>
                          )}
                          {isReturn && (
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-hbs-teal-light text-hbs-teal-deep">
                              Rückreise
                            </span>
                          )}
                          {matchedStop && (
                            <span className="text-[11px] font-medium text-hbs-blue truncate">
                              · {matchedStop.name}
                            </span>
                          )}
                        </div>
                        {!isReturn && day.accommodation.trim() && (
                          <div className="text-[11px] text-hbs-teal-deep truncate">
                            Schlafplatz: {day.accommodation}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Falls schon ein anderer Schlafplatz für diesen einzelnen Tag nötig ist */}
                    {!isReturn && (
                      <input
                        type="text"
                        aria-label={`Unterkunft an Tag ${day.dayNumber}`}
                        value={day.accommodation}
                        onChange={(e) =>
                          onUpdateDay(day.dayNumber, { accommodation: e.target.value })
                        }
                        placeholder="Unterkunft (optional ändern)"
                        className="w-full sm:w-44 min-h-[34px] px-2.5 rounded-lg border border-hbs-slate-border/70 bg-white text-[11px]"
                      />
                    )}
                  </div>

                  {/* Aktivitäten als einfache Pills */}
                  {day.activities.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {day.activities.map((act) => (
                        <span
                          key={act.id}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-hbs-blue/20 text-xs text-hbs-slate-dark"
                        >
                          <span className="font-semibold">{act.title}</span>
                          {act.estimatedCostEur !== undefined && (
                            <span className="font-mono-geist text-[11px] text-hbs-blue">
                              ({act.estimatedCostEur} €)
                            </span>
                          )}
                          <button
                            type="button"
                            aria-label={`${act.title} entfernen`}
                            onClick={() => onRemoveActivity(day.dayNumber, act.id)}
                            className="text-hbs-slate-muted hover:text-rose-600 cursor-pointer ml-0.5"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Ein einfaches Textfeld pro Tag */}
                  <form
                    onSubmit={(e) => handleQuickAddActivity(e, day.dayNumber)}
                    className="flex items-center gap-2"
                  >
                    <input
                      type="text"
                      value={dayDrafts[day.dayNumber] || ''}
                      onChange={(e) =>
                        setDayDrafts((prev) => ({
                          ...prev,
                          [day.dayNumber]: e.target.value,
                        }))
                      }
                      placeholder={
                        isDeparture
                          ? 'Was passiert am Anreisetag? (z. B. Ankunft & Einchecken)'
                          : isReturn
                          ? 'Was passiert am Rückreisetag? (z. B. Koffer packen & Zug heim)'
                          : `Was machen wir an Tag ${day.dayNumber}? (z. B. Altstadt, Strand, Museum)`
                      }
                      className="flex-1 min-h-[40px] px-3 rounded-xl border border-hbs-slate-border bg-white text-xs sm:text-sm"
                    />
                    <KitButton type="submit" variant="teal" size="sm">
                      <Plus className="w-4 h-4" />
                      <span>Hinzufügen</span>
                    </KitButton>
                  </form>
                </div>
              );
            })}
          </div>
        </div>

        {/* Rechte Spalte: Kassenbuch (inkl. bestehender Alt-Fundstücke falls vorhanden) */}
        <div className="xl:col-span-5 space-y-4">
          {unpromotedCards.length > 0 && (
            <div className="hbs-card p-4 space-y-2.5 border border-hbs-amber/30">
              <div className="text-xs font-bold uppercase tracking-wider text-hbs-amber-dark">
                Eure früheren Merkzettel-Fundstücke ({unpromotedCards.length})
              </div>
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {unpromotedCards.map((card) => (
                  <div
                    key={card.id}
                    className="hbs-subcard p-2.5 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-hbs-slate-dark truncate">{card.title}</div>
                      {card.estimatedPriceEur !== undefined && (
                        <div className="font-mono-geist text-hbs-blue-dark">
                          {card.estimatedPriceEur} € ({card.pricePerUnitNote})
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {!card.addedToPlanner && (
                        <button
                          type="button"
                          onClick={() => onPromoteCardToDay(card, card.assignedDay || weekStartDay)}
                          title="In aktuellen Reisetag übernehmen"
                          className="min-h-[32px] px-2 rounded-lg bg-hbs-blue-soft text-hbs-blue-dark font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <CalendarPlus className="w-3.5 h-3.5" />
                          <span>Tag {card.assignedDay || weekStartDay}</span>
                        </button>
                      )}
                      {card.category !== 'destination' && !card.addedToBudget && (
                        <button
                          type="button"
                          onClick={() => onPromoteCardToBudget(card)}
                          title="Ins Kassenbuch übernehmen"
                          className="min-h-[32px] px-2 rounded-lg bg-hbs-teal-light text-hbs-teal-deep font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Kosten</span>
                        </button>
                      )}
                      <button
                        type="button"
                        aria-label="Fundstück entfernen"
                        onClick={() => onDeleteCard(card.id)}
                        className="min-w-[30px] min-h-[30px] flex items-center justify-center text-hbs-slate-muted hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Direktes Kassenbuch-Formular */}
          <form onSubmit={handleAddBudgetSubmit} className="hbs-card p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Calculator className="w-5 h-5 text-hbs-blue" />
                <h2 className="text-base font-bold text-hbs-slate-dark">
                  Ausgabe ins Kassenbuch eintragen
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setConverterOpen((v) => !v)}
                className="min-h-[32px] px-2 rounded-lg text-[11px] font-semibold text-hbs-blue hover:bg-hbs-blue-soft inline-flex items-center gap-1 cursor-pointer"
              >
                <Coins className="w-3.5 h-3.5" />
                <span>{converterOpen ? 'Helfer zu' : 'Umrechner'}</span>
              </button>
            </div>

            {converterOpen && (
              <div className="hbs-subcard p-3 space-y-2.5 border border-hbs-blue/20">
                <SegmentedControl
                  layoutGroupId="step2-converter-mode"
                  ariaLabel="Umrechner wählen"
                  compact
                  value={converterMode}
                  onChange={setConverterMode}
                  options={[
                    { id: 'currency', label: 'Fremdwährung → €' },
                    { id: 'split', label: 'Gesamtpreis teilen' },
                  ]}
                />
                {converterMode === 'currency' ? (
                  <div className="space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        inputMode="decimal"
                        value={foreignAmount}
                        onChange={(e) => setForeignAmount(e.target.value)}
                        placeholder="Betrag (z. B. 500)"
                        className="min-h-[38px] px-2.5 rounded-lg border border-hbs-slate-border bg-white text-xs font-mono"
                      />
                      <select
                        value={selectedCurrency}
                        onChange={(e) => {
                          const code = e.target.value;
                          setSelectedCurrency(code);
                          const preset = CURRENCY_PRESETS.find((p) => p.code === code);
                          if (preset) setCustomRate(String(preset.eurPerUnit));
                        }}
                        className="min-h-[38px] px-2 rounded-lg border border-hbs-slate-border bg-white text-xs"
                      >
                        {CURRENCY_PRESETS.map((p) => (
                          <option key={p.code} value={p.code}>
                            {p.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-hbs-slate-muted">
                        1 {selectedCurrency} ≈{' '}
                        <input
                          type="text"
                          inputMode="decimal"
                          value={customRate}
                          onChange={(e) => setCustomRate(e.target.value)}
                          aria-label="Kurs"
                          className="w-14 px-1 py-0.5 rounded border border-hbs-slate-border bg-white font-mono text-xs"
                        />{' '}
                        € = <strong>{formatEur(currencyResult)}</strong>
                      </span>
                      <KitButton
                        type="button"
                        variant="teal"
                        size="sm"
                        onClick={() => {
                          if (currencyResult > 0) setUnitPrice(String(currencyResult));
                        }}
                      >
                        <ArrowDownLeft className="w-3.5 h-3.5" />
                        <span>Übernehmen</span>
                      </KitButton>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        inputMode="decimal"
                        value={splitTotal}
                        onChange={(e) => setSplitTotal(e.target.value)}
                        placeholder="Gesamt € (z. B. 1400)"
                        className="min-h-[38px] px-2.5 rounded-lg border border-hbs-slate-border bg-white text-xs font-mono"
                      />
                      <input
                        type="text"
                        inputMode="decimal"
                        value={splitDivisor}
                        onChange={(e) => setSplitDivisor(e.target.value)}
                        placeholder="Durch (z. B. 7)"
                        className="min-h-[38px] px-2.5 rounded-lg border border-hbs-slate-border bg-white text-xs font-mono"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-hbs-slate-muted">
                        Pro Einheit: <strong>{formatEur(splitResult)}</strong>
                      </span>
                      <KitButton
                        type="button"
                        variant="teal"
                        size="sm"
                        onClick={() => {
                          if (splitResult > 0) setUnitPrice(String(splitResult));
                        }}
                      >
                        <ArrowDownLeft className="w-3.5 h-3.5" />
                        <span>Übernehmen</span>
                      </KitButton>
                    </div>
                  </div>
                )}
              </div>
            )}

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
                    setQuantity(String(Math.max(1, totalNights)));
                    setQuantityUnit('Nächte');
                  } else if (next === 'food') {
                    setQuantity(String(personCount * totalDays));
                    setQuantityUnit(`Pers.-Tage (${personCount}×${totalDays})`);
                  } else if (next === 'travel_main' || next === 'activities') {
                    setQuantity(String(personCount));
                    setQuantityUnit('Personen');
                  } else {
                    setQuantity('1');
                    setQuantityUnit('Pauschal');
                  }
                }}
                className="w-full min-h-[42px] px-3 rounded-xl border border-hbs-slate-border bg-white text-sm font-medium"
              >
                {(Object.keys(BUDGET_CATEGORY_META) as BudgetCategory[]).map((cat) => (
                  <option key={cat} value={cat}>
                    {BUDGET_CATEGORY_META[cat].label}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-hbs-blue-dark bg-hbs-blue-soft rounded-lg px-2.5 py-1.5 mt-1">
                {BUDGET_CATEGORY_META[category].tip}
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-hbs-slate-dark mb-1">
                Was kostet es?
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="z. B. Bahntickets hin & zurück oder Supermarkt"
                className="w-full min-h-[42px] px-3 rounded-xl border border-hbs-slate-border bg-white text-sm"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-xs font-semibold text-hbs-slate-dark mb-1">
                  Preis (€)
                </label>
                <input
                  type="text"
                  required
                  inputMode="decimal"
                  value={unitPrice}
                  onChange={(e) => setUnitPrice(e.target.value)}
                  placeholder="z. B. 120"
                  className="w-full min-h-[42px] px-2.5 rounded-xl border border-hbs-slate-border bg-white text-sm font-mono"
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
                  className="w-full min-h-[42px] px-2.5 rounded-xl border border-hbs-slate-border bg-white text-sm font-mono"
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
                  className="w-full min-h-[42px] px-2 rounded-xl border border-hbs-slate-border bg-white text-xs"
                />
              </div>
            </div>

            <div className="hbs-subcard px-3 py-2 flex items-center justify-between text-xs">
              <span className="text-hbs-slate-muted">
                {parsedUnitPrice.toLocaleString('de-DE')} € × {parsedQty} ({quantityUnit})
              </span>
              <span className="font-mono-geist font-bold text-hbs-blue-dark">
                = {formatEur(previewLineTotal)}
              </span>
            </div>

            <input
              type="text"
              value={sourceNote}
              onChange={(e) => setSourceNote(e.target.value)}
              placeholder="Wo gefunden / Notiz? (optional, z. B. bahn.de)"
              className="w-full min-h-[40px] px-3 rounded-xl border border-hbs-slate-border bg-white text-xs"
            />

            <KitButton type="submit" variant="primary" className="w-full">
              <Plus className="w-4 h-4" />
              <span>Ins Kassenbuch speichern</span>
            </KitButton>
          </form>

          {/* Eingetragene Ausgaben */}
          <div className="hbs-card p-4 space-y-3">
            <div className="flex items-center gap-2">
              <Wallet className="w-4 h-4 text-hbs-teal" />
              <h3 className="text-sm font-bold text-hbs-slate-dark">
                Eure Ausgaben ({project.budgetItems.length})
              </h3>
            </div>

            {project.budgetItems.length === 0 ? (
              <div className="hbs-hatched p-4 text-center text-xs text-hbs-slate-muted">
                Noch keine Kosten eingetragen.
              </div>
            ) : (
              <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
                {project.budgetItems.map((item) => {
                  const meta = BUDGET_CATEGORY_META[item.category];
                  return (
                    <div
                      key={item.id}
                      className="hbs-subcard p-2.5 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: meta.color }}
                          />
                          <span className="text-xs font-bold text-hbs-slate-dark truncate">
                            {item.title}
                          </span>
                        </div>
                        <div className="text-[11px] text-hbs-slate-muted font-mono-geist">
                          {meta.shortLabel} · {formatEur(item.unitPrice)} × {item.quantity}{' '}
                          {item.quantityUnit}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="font-mono-geist text-xs font-bold text-hbs-slate-dark">
                          {formatEur(item.unitPrice * item.quantity)}
                        </span>
                        <button
                          type="button"
                          aria-label={`Posten ${item.title} löschen`}
                          onClick={() => onDeleteBudgetItem(item.id)}
                          className="min-w-[32px] min-h-[32px] flex items-center justify-center rounded-lg text-hbs-slate-muted hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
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

      {/* Navigation unten */}
      <div className="flex items-center justify-between gap-3 pt-1">
        <KitButton type="button" variant="secondary" onClick={onPrevStep}>
          <ArrowLeft className="w-4 h-4" />
          <span>Zurück zu Schritt 1</span>
        </KitButton>
        <KitButton type="button" variant="primary" onClick={onNextStep}>
          <span>Weiter zu Schritt 3: Check & Abgabe</span>
          <ArrowRight className="w-4 h-4" />
        </KitButton>
      </div>
    </div>
  );
};
