import React, { useMemo, useState } from 'react';
import {
  BookmarkPlus,
  CalendarPlus,
  Check,
  ChevronDown,
  ChevronUp,
  Compass,
  ExternalLink,
  Lightbulb,
  PlusCircle,
  Trash2,
} from 'lucide-react';
import {
  CURATED_RESEARCH_LINKS,
  PRICE_COMPASS_ROWS,
} from '../../data/researchShelf';
import {
  BudgetCategory,
  BUDGET_CATEGORY_META,
  ResearchCard,
} from '../../types/trip';
import { KitButton, StatusPill } from '../ui/Primitives';

interface ResearchShelfScreenProps {
  cards: ResearchCard[];
  totalDays?: number;
  onAddCard: (card: Omit<ResearchCard, 'id' | 'addedToBudget' | 'createdAt'>) => void;
  onDeleteCard: (id: string) => void;
  onPromoteToBudget: (card: ResearchCard) => void;
  onPromoteToPlanner: (card: ResearchCard, targetDay: number) => void;
}

type ShelfFilter = 'all' | BudgetCategory | 'destination';

export const ResearchShelfScreen: React.FC<ResearchShelfScreenProps> = ({
  cards,
  totalDays = 21,
  onAddCard,
  onDeleteCard,
  onPromoteToBudget,
  onPromoteToPlanner,
}) => {
  const [filter, setFilter] = useState<ShelfFilter>('all');
  const [compassOpen, setCompassOpen] = useState(false);
  const [cardDaySelection, setCardDaySelection] = useState<Record<string, number>>({});

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<BudgetCategory | 'destination'>('activities');
  const [sourceUrl, setSourceUrl] = useState('');
  const [estimatedPrice, setEstimatedPrice] = useState('');
  const [priceUnitNote, setPriceUnitNote] = useState('gesamt für 4 Personen');
  const [assignedDay, setAssignedDay] = useState<string>('');
  const [notes, setNotes] = useState('');

  const filteredLinks = useMemo(() => {
    if (filter === 'all') return CURATED_RESEARCH_LINKS;
    return CURATED_RESEARCH_LINKS.filter((l) => l.category === filter);
  }, [filter]);

  const handleCreateCard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const parsedPrice = estimatedPrice.trim()
      ? Math.max(0, Number(estimatedPrice.replace(',', '.')))
      : undefined;
    const parsedDay = assignedDay ? Number(assignedDay) : undefined;

    onAddCard({
      title: title.trim(),
      category,
      sourceUrl: sourceUrl.trim(),
      estimatedPriceEur: Number.isFinite(parsedPrice) ? parsedPrice : undefined,
      pricePerUnitNote: priceUnitNote.trim() || 'gesamt',
      notes: notes.trim(),
      assignedDay: parsedDay,
    });

    setTitle('');
    setSourceUrl('');
    setEstimatedPrice('');
    setNotes('');
    setAssignedDay('');
  };

  return (
    <div className="space-y-5">
      {/* Prinzip-Hinweis + Preis-Kompass */}
      <div className="hbs-card p-4 sm:p-5 space-y-3">
        <div className="hbs-warning-banner p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <Lightbulb className="w-5 h-5 text-hbs-amber shrink-0 mt-0.5" />
            <div className="text-xs sm:text-sm text-hbs-slate">
              <strong className="text-hbs-slate-dark">Selber forschen statt raten:</strong> Nutze
              die Quellen unten, speichere deine Fundstücke rechts und übernimm sie dann direkt ins
              Kassenbuch oder in einen Reisetag!
            </div>
          </div>

          <KitButton
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => setCompassOpen((v) => !v)}
            className="shrink-0"
          >
            <Compass className="w-4 h-4 text-hbs-blue" />
            <span>Größenordnungs-Kompass</span>
            {compassOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </KitButton>
        </div>

        {compassOpen && (
          <div className="hbs-subcard p-4 space-y-3">
            <div className="text-xs text-hbs-slate-muted">
              <strong className="text-hbs-slate-dark">Orientierungsspannen (Klasse 6):</strong>{' '}
              Hilft euch einzuschätzen, ob ein recherchierter Preis realistisch ist (auch nützlich,
              falls ein Portal im Schul-WLAN gesperrt ist).
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              {PRICE_COMPASS_ROWS.map((row) => (
                <div key={row.area} className="p-3 rounded-xl bg-white border border-hbs-blue/15 space-y-1">
                  <div className="text-xs font-bold text-hbs-slate-dark">{row.area}</div>
                  <div className="text-[11px] text-hbs-slate-muted">{row.examples}</div>
                  <div className="font-mono-geist text-xs font-bold text-hbs-blue-dark">
                    {row.typicalRange}
                  </div>
                  <div className="text-[11px] text-hbs-teal-deep">✓ {row.grade6Note}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Linke Spalte: Kuratiertes Recherche-Regal */}
        <div className="xl:col-span-7 hbs-card p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-hbs-slate-dark">
                Recherche-Regal (Geprüfte Quellen)
              </h2>
              <p className="text-xs text-hbs-slate-muted">
                Öffnet externe Seiten in einem neuen Tab – mit Klasse-6-Suchtipps.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none touch-pan-x">
            {[
              { id: 'all', label: 'Alle' },
              { id: 'destination', label: 'Ziele & Klima' },
              { id: 'travel_main', label: 'An-/Abreise' },
              { id: 'local_transport', label: 'Vor Ort' },
              { id: 'accommodation', label: 'Unterkunft' },
              { id: 'food', label: 'Verpflegung' },
              { id: 'activities', label: 'Aktivitäten' },
              { id: 'buffer', label: 'Währung' },
            ].map((item) => {
              const active = filter === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setFilter(item.id as ShelfFilter)}
                  className={`min-h-[38px] px-3 rounded-full text-xs font-semibold shrink-0 transition cursor-pointer ${
                    active
                      ? 'bg-hbs-blue text-white shadow-xs'
                      : 'bg-hbs-blue-soft text-hbs-slate hover:bg-hbs-blue/15'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredLinks.map((res) => (
              <div key={res.id} className="hbs-subcard p-3.5 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-mono-geist text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-hbs-blue-light text-hbs-blue-dark">
                      {res.category === 'destination'
                        ? 'Reiseziel'
                        : BUDGET_CATEGORY_META[res.category].shortLabel}
                    </span>
                    <span className="text-[11px] font-medium text-hbs-slate-muted truncate">
                      {res.provider}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-hbs-slate-dark">{res.title}</h3>
                  <p className="text-xs text-hbs-slate leading-relaxed">{res.grade6Tip}</p>
                </div>

                <div className="pt-2 border-t border-hbs-blue/10 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-hbs-teal-deep truncate">
                    ✓ {res.checklistPrompt}
                  </span>
                  <a
                    href={res.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[36px] px-3 rounded-xl bg-white border border-hbs-blue/20 text-xs font-semibold text-hbs-blue hover:bg-hbs-blue-soft inline-flex items-center gap-1.5 shrink-0 transition"
                  >
                    <span>Öffnen</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Rechte Spalte: Fundstück-Sammlung */}
        <div className="xl:col-span-5 space-y-4">
          <form onSubmit={handleCreateCard} className="hbs-card p-4 sm:p-5 space-y-3">
            <div className="flex items-center gap-2">
              <BookmarkPlus className="w-5 h-5 text-hbs-blue" />
              <h2 className="text-base font-bold text-hbs-slate-dark">Neues Fundstück merken</h2>
            </div>

            <div>
              <label className="block text-xs font-semibold text-hbs-slate-dark mb-1">
                Was hast du gefunden?
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="z. B. Vasa-Museum Stockholm Familienticket"
                className="w-full min-h-[44px] px-3 rounded-xl border border-hbs-slate-border bg-white text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-semibold text-hbs-slate-dark mb-1">
                  Bereich
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as BudgetCategory | 'destination')}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-hbs-slate-border bg-white text-xs font-medium"
                >
                  <option value="destination">Reiseziel / Info</option>
                  {Object.entries(BUDGET_CATEGORY_META).map(([key, meta]) => (
                    <option key={key} value={key}>
                      {meta.shortLabel}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-hbs-slate-dark mb-1">
                  Passender Tag (optional)
                </label>
                <select
                  value={assignedDay}
                  onChange={(e) => setAssignedDay(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-hbs-slate-border bg-white text-xs font-medium"
                >
                  <option value="">Kein bestimmter Tag</option>
                  {Array.from({ length: totalDays }, (_, idx) => (
                    <option key={idx + 1} value={String(idx + 1)}>
                      Tag {idx + 1} (Woche {Math.floor(idx / 7) + 1})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-semibold text-hbs-slate-dark mb-1">
                  Gefundener Preis (€)
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={estimatedPrice}
                  onChange={(e) => setEstimatedPrice(e.target.value)}
                  placeholder="z. B. 48"
                  className="w-full min-h-[44px] px-3 rounded-xl border border-hbs-slate-border bg-white text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-hbs-slate-dark mb-1">
                  Wofür gilt der Preis?
                </label>
                <input
                  type="text"
                  value={priceUnitNote}
                  onChange={(e) => setPriceUnitNote(e.target.value)}
                  placeholder="z. B. pro Nacht / gesamt"
                  className="w-full min-h-[44px] px-3 rounded-xl border border-hbs-slate-border bg-white text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-hbs-slate-dark mb-1">
                Link oder Quelle (optional)
              </label>
              <input
                type="text"
                value={sourceUrl}
                onChange={(e) => setSourceUrl(e.target.value)}
                placeholder="https://... oder z. B. Bahn.de Suche"
                className="w-full min-h-[44px] px-3 rounded-xl border border-hbs-slate-border bg-white text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-hbs-slate-dark mb-1">
                Eigene Notiz / Rechenweg
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="z. B. Kinder unter 18 Jahren haben freien Eintritt!"
                className="w-full p-3 rounded-xl border border-hbs-slate-border bg-white text-sm"
              />
            </div>

            <KitButton type="submit" variant="primary" className="w-full">
              <PlusCircle className="w-4 h-4" />
              <span>Auf Merkzettel speichern</span>
            </KitButton>
          </form>

          {/* Merkzettel-Liste */}
          <div className="hbs-card p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-hbs-slate-dark">
                Gesammelte Fundstücke ({cards.length})
              </h3>
            </div>

            {cards.length === 0 ? (
              <div className="hbs-hatched p-5 text-center text-xs text-hbs-slate-muted">
                Noch keine Fundstücke gespeichert. Recherchiere links und lege deine ersten Ideen
                ab!
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
                {cards.map((card) => {
                  const chosenDay = cardDaySelection[card.id] ?? card.assignedDay ?? 1;
                  return (
                    <div key={card.id} className="hbs-subcard p-3 space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5 mb-1">
                            <span className="font-mono-geist text-[10px] uppercase px-2 py-0.5 rounded-full bg-hbs-blue-soft text-hbs-blue-dark">
                              {card.category === 'destination'
                                ? 'Reiseziel'
                                : BUDGET_CATEGORY_META[card.category].shortLabel}
                            </span>
                            {card.assignedDay && (
                              <span className="font-mono-geist text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-hbs-slate-muted">
                                Tag {card.assignedDay}
                              </span>
                            )}
                            {card.addedToBudget && <StatusPill tone="healthy" label="Im Budget" />}
                            {card.addedToPlanner && <StatusPill tone="connected" label="Im Tagesplan" />}
                          </div>
                          <div className="text-sm font-bold text-hbs-slate-dark">{card.title}</div>
                        </div>
                        <button
                          type="button"
                          aria-label={`Fundstück ${card.title} löschen`}
                          onClick={() => onDeleteCard(card.id)}
                          className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-hbs-slate-muted hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      {card.estimatedPriceEur !== undefined && (
                        <div className="text-xs font-mono-geist text-hbs-blue-dark font-semibold">
                          Preis: {card.estimatedPriceEur.toLocaleString('de-DE')} € (
                          {card.pricePerUnitNote})
                        </div>
                      )}

                      {card.notes && <p className="text-xs text-hbs-slate-muted">{card.notes}</p>}

                      {card.sourceUrl && (
                        <a
                          href={
                            card.sourceUrl.startsWith('http')
                              ? card.sourceUrl
                              : `https://${card.sourceUrl}`
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs font-medium text-hbs-blue hover:underline inline-flex items-center gap-1 truncate max-w-full"
                        >
                          <ExternalLink className="w-3 h-3 shrink-0" />
                          <span className="truncate">{card.sourceUrl}</span>
                        </a>
                      )}

                      {/* Aktionen: Ins Kassenbuch + Direkt in Tag X übernehmen */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-hbs-blue/10">
                        {!card.addedToPlanner ? (
                          <div className="flex items-center gap-1.5">
                            <select
                              aria-label={`Ziel-Tag für ${card.title}`}
                              value={chosenDay}
                              onChange={(e) =>
                                setCardDaySelection((prev) => ({
                                  ...prev,
                                  [card.id]: Number(e.target.value),
                                }))
                              }
                              className="min-h-[34px] px-2 rounded-lg border border-hbs-slate-border bg-white text-xs font-mono"
                            >
                              {Array.from({ length: totalDays }, (_, idx) => (
                                <option key={idx + 1} value={idx + 1}>
                                  Tag {idx + 1}
                                </option>
                              ))}
                            </select>
                            <KitButton
                              type="button"
                              variant="secondary"
                              size="sm"
                              onClick={() => onPromoteToPlanner(card, chosenDay)}
                            >
                              <CalendarPlus className="w-3.5 h-3.5 text-hbs-blue" />
                              <span>In Tag {chosenDay}</span>
                            </KitButton>
                          </div>
                        ) : (
                          <span className="text-[11px] text-hbs-teal-deep font-semibold">
                            ✓ Im Tagesplan
                          </span>
                        )}

                        {card.category !== 'destination' && !card.addedToBudget && (
                          <KitButton
                            type="button"
                            variant="teal"
                            size="sm"
                            onClick={() => onPromoteToBudget(card)}
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Ins Kassenbuch</span>
                          </KitButton>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
