import React, { useMemo, useState } from 'react';
import {
  BedDouble,
  Bus,
  Calendar,
  CopyCheck,
  MapPin,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { DAY_TYPE_OPTIONS, DayActivity, DayType, TripDay, TripStop } from '../../types/trip';
import { KitButton, SegmentedControl, StatusPill } from '../ui/Primitives';

interface ThreeWeekPlannerScreenProps {
  days: TripDay[];
  stops: TripStop[];
  onUpdateDay: (dayNumber: number, patch: Partial<TripDay>) => void;
  onAddActivity: (dayNumber: number, activity: Omit<DayActivity, 'id'>) => void;
  onRemoveActivity: (dayNumber: number, activityId: string) => void;
  onCopyAccommodationForward: (fromDay: number, countDays: number) => void;
}

type WeekFilter = 'w1' | 'w2' | 'w3' | 'all';

export const ThreeWeekPlannerScreen: React.FC<ThreeWeekPlannerScreenProps> = ({
  days,
  stops,
  onUpdateDay,
  onAddActivity,
  onRemoveActivity,
  onCopyAccommodationForward,
}) => {
  const [week, setWeek] = useState<WeekFilter>('w1');
  const [activeAddDay, setActiveAddDay] = useState<number | null>(null);
  const [actTitle, setActTitle] = useState('');
  const [actTime, setActTime] = useState<DayActivity['timeOfDay']>('Vormittag');
  const [actNotes, setActNotes] = useState('');
  const [actCost, setActCost] = useState('');

  const visibleDays = useMemo(() => {
    if (week === 'w1') return days.slice(0, 7);
    if (week === 'w2') return days.slice(7, 14);
    if (week === 'w3') return days.slice(14, 21);
    return days;
  }, [days, week]);

  const plannedDaysCount = useMemo(
    () => days.filter((d) => d.activities.length > 0 || d.transportNote.trim()).length,
    [days]
  );

  const handleSubmitActivity = (e: React.FormEvent, dayNumber: number) => {
    e.preventDefault();
    if (!actTitle.trim()) return;
    const costNum = actCost.trim() ? Math.max(0, Number(actCost.replace(',', '.'))) : undefined;
    onAddActivity(dayNumber, {
      title: actTitle.trim(),
      timeOfDay: actTime,
      notes: actNotes.trim(),
      estimatedCostEur: Number.isFinite(costNum) ? costNum : undefined,
    });
    setActTitle('');
    setActNotes('');
    setActCost('');
    setActiveAddDay(null);
  };

  const getStopForDay = (day: TripDay): TripStop | undefined => {
    if (day.stopId) return stops.find((s) => s.id === day.stopId);
    return stops.find((s) => day.dayNumber >= s.arrivalDay && day.dayNumber <= s.departureDay);
  };

  return (
    <div className="space-y-5">
      <div className="hbs-card p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-hbs-blue" />
            <h2 className="text-base sm:text-lg font-bold text-hbs-slate-dark">
              3-Wochen-Reiseplan (Tag 1 bis Tag 21)
            </h2>
          </div>
          <p className="text-xs text-hbs-slate-muted mt-0.5">
            Plane für jeden Tag Station, Verkehrsmittel, Unterkunft und Unternehmungen für eure 4er-Gruppe.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <StatusPill
            tone={plannedDaysCount >= 18 ? 'healthy' : plannedDaysCount >= 7 ? 'running' : 'attention'}
            label={`${plannedDaysCount}/21 Tage gefüllt`}
          />
          <SegmentedControl
            layoutGroupId="planner-week-tabs"
            ariaLabel="Reisewoche wählen"
            value={week}
            onChange={setWeek}
            options={[
              { id: 'w1', label: 'Woche 1 (1–7)' },
              { id: 'w2', label: 'Woche 2 (8–14)' },
              { id: 'w3', label: 'Woche 3 (15–21)' },
              { id: 'all', label: 'Alle 21' },
            ]}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-4">
        {visibleDays.map((day) => {
          const matchedStop = getStopForDay(day);
          const isDepartureDay = day.dayNumber === 1;
          const isReturnDay = day.dayNumber === 21;

          return (
            <div key={day.dayNumber} className="hbs-card p-4 space-y-3 flex flex-col justify-between">
              <div className="space-y-3">
                {/* Tag Header */}
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-hbs-blue/10">
                  <div className="flex items-center gap-2.5">
                    <span className="w-9 h-9 rounded-xl bg-hbs-slate-dark text-white font-mono-geist text-sm font-bold flex items-center justify-center shrink-0">
                      {day.dayNumber}
                    </span>
                    <div>
                      <div className="text-sm font-bold text-hbs-slate-dark">
                        Tag {day.dayNumber} · Woche {Math.floor((day.dayNumber - 1) / 7) + 1}
                      </div>
                      <div className="text-[11px] text-hbs-slate-muted">
                        {isDepartureDay
                          ? 'Hinreise & Ankunft'
                          : isReturnDay
                          ? 'Rückreise nach Hause'
                          : matchedStop
                          ? `${matchedStop.name} (${matchedStop.country})`
                          : 'Reisetag'}
                      </div>
                    </div>
                  </div>

                  {stops.length > 0 && (
                    <select
                      aria-label={`Station für Tag ${day.dayNumber}`}
                      value={day.stopId || matchedStop?.id || ''}
                      onChange={(e) => onUpdateDay(day.dayNumber, { stopId: e.target.value || undefined })}
                      className="max-w-[145px] min-h-[36px] px-2 rounded-xl border border-hbs-slate-border bg-white text-xs font-medium text-hbs-slate-dark"
                    >
                      <option value="">Ort wählen…</option>
                      {stops.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                {/* Tages-Typ-Chips (Strukturhilfe) */}
                <div className="flex flex-wrap gap-1">
                  {DAY_TYPE_OPTIONS.map((typeOption: DayType) => {
                    const active = day.dayType === typeOption;
                    return (
                      <button
                        key={typeOption}
                        type="button"
                        onClick={() =>
                          onUpdateDay(day.dayNumber, {
                            dayType: active ? undefined : typeOption,
                          })
                        }
                        className={`min-h-[28px] px-2 rounded-full text-[10px] font-semibold transition cursor-pointer ${
                          active
                            ? 'bg-hbs-blue text-white shadow-xs'
                            : 'bg-hbs-blue-soft/70 text-hbs-slate-muted hover:text-hbs-slate-dark hover:bg-hbs-blue-soft'
                        }`}
                      >
                        {typeOption}
                      </button>
                    );
                  })}
                </div>

                {/* Verkehrsmittel */}
                <div>
                  <label className="flex items-center gap-1.5 text-[11px] font-semibold text-hbs-slate-muted mb-1">
                    <Bus className="w-3.5 h-3.5 text-hbs-blue" />
                    <span>Verkehrsmittel / Weg an diesem Tag</span>
                  </label>
                  <input
                    type="text"
                    value={day.transportNote}
                    onChange={(e) => onUpdateDay(day.dayNumber, { transportNote: e.target.value })}
                    placeholder={
                      isDepartureDay
                        ? 'z. B. ICE + Flug nach …'
                        : isReturnDay
                        ? 'z. B. Rückflug / Zug nach Kahla'
                        : 'z. B. U-Bahn, zu Fuß oder Mietwagen'
                    }
                    className="w-full min-h-[40px] px-3 rounded-xl border border-hbs-slate-border bg-white text-xs sm:text-sm"
                  />
                </div>

                {/* Unterkunft (für Nächte 1-20) */}
                {!isReturnDay ? (
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <label className="flex items-center gap-1.5 text-[11px] font-semibold text-hbs-slate-muted">
                        <BedDouble className="w-3.5 h-3.5 text-hbs-teal" />
                        <span>Unterkunft (Nacht {day.dayNumber}/20)</span>
                      </label>
                      {day.accommodation.trim() && day.dayNumber < 20 && (
                        <button
                          type="button"
                          onClick={() => onCopyAccommodationForward(day.dayNumber, 6)}
                          title="Unterkunft für die nächsten Tage dieser Woche übernehmen"
                          className="text-[11px] font-semibold text-hbs-blue hover:underline inline-flex items-center gap-1 cursor-pointer"
                        >
                          <CopyCheck className="w-3 h-3" />
                          <span>Auf Folgetage</span>
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      value={day.accommodation}
                      onChange={(e) => onUpdateDay(day.dayNumber, { accommodation: e.target.value })}
                      placeholder={matchedStop?.stayName || 'z. B. Jugendherberge / Ferienwohnung'}
                      className="w-full min-h-[40px] px-3 rounded-xl border border-hbs-slate-border bg-white text-xs sm:text-sm"
                    />
                  </div>
                ) : (
                  <div className="hbs-subcard px-3 py-2 text-xs text-hbs-teal-deep font-medium flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    <span>Ankunft wieder zu Hause – keine weitere Übernachtung nötig.</span>
                  </div>
                )}

                {/* Unternehmungen */}
                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-[11px] font-semibold text-hbs-slate-muted">
                      <Sparkles className="w-3.5 h-3.5 text-hbs-amber" />
                      <span>Unternehmungen ({day.activities.length})</span>
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveAddDay(activeAddDay === day.dayNumber ? null : day.dayNumber)
                      }
                      className="min-h-[34px] px-2.5 rounded-lg bg-hbs-blue-soft text-hbs-blue-dark text-xs font-semibold hover:bg-hbs-blue/15 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Aktivität</span>
                    </button>
                  </div>

                  {activeAddDay === day.dayNumber && (
                    <form
                      onSubmit={(e) => handleSubmitActivity(e, day.dayNumber)}
                      className="hbs-subcard p-3 space-y-2 border border-hbs-blue/25"
                    >
                      <input
                        type="text"
                        required
                        autoFocus
                        value={actTitle}
                        onChange={(e) => setActTitle(e.target.value)}
                        placeholder="Was unternehmt ihr? (z. B. Wikinger-Museum)"
                        className="w-full min-h-[40px] px-2.5 rounded-lg border border-hbs-slate-border bg-white text-xs sm:text-sm"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <select
                          value={actTime}
                          onChange={(e) =>
                            setActTime(e.target.value as DayActivity['timeOfDay'])
                          }
                          className="min-h-[38px] px-2 rounded-lg border border-hbs-slate-border bg-white text-xs"
                        >
                          <option value="Vormittag">Vormittag</option>
                          <option value="Nachmittag">Nachmittag</option>
                          <option value="Abend">Abend</option>
                          <option value="Ganztags">Ganztags</option>
                        </select>
                        <input
                          type="text"
                          inputMode="decimal"
                          value={actCost}
                          onChange={(e) => setActCost(e.target.value)}
                          placeholder="Eintritt € (opt.)"
                          className="min-h-[38px] px-2.5 rounded-lg border border-hbs-slate-border bg-white text-xs font-mono"
                        />
                      </div>
                      <input
                        type="text"
                        value={actNotes}
                        onChange={(e) => setActNotes(e.target.value)}
                        placeholder="Kurze Notiz (z. B. Kinder frei)"
                        className="w-full min-h-[38px] px-2.5 rounded-lg border border-hbs-slate-border bg-white text-xs"
                      />
                      <div className="flex justify-end gap-2">
                        <KitButton
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setActiveAddDay(null)}
                        >
                          Abbrechen
                        </KitButton>
                        <KitButton type="submit" variant="teal" size="sm">
                          Speichern
                        </KitButton>
                      </div>
                    </form>
                  )}

                  {day.activities.length === 0 ? (
                    <div className="hbs-hatched px-3 py-2.5 text-[11px] text-hbs-slate-muted">
                      Noch nichts eingetragen (auch „Ruhetag / Strandtag“ kann hier stehen).
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      {day.activities.map((act) => (
                        <div
                          key={act.id}
                          className="hbs-subcard px-3 py-2 flex items-start justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-mono-geist text-[10px] px-1.5 py-0.5 rounded bg-hbs-amber-light text-hbs-amber-dark font-semibold">
                                {act.timeOfDay}
                              </span>
                              <span className="text-xs font-bold text-hbs-slate-dark">
                                {act.title}
                              </span>
                              {act.estimatedCostEur !== undefined && (
                                <span className="font-mono-geist text-[11px] text-hbs-blue font-semibold">
                                  ({act.estimatedCostEur.toLocaleString('de-DE')} €)
                                </span>
                              )}
                            </div>
                            {act.notes && (
                              <div className="text-[11px] text-hbs-slate-muted mt-0.5">
                                {act.notes}
                              </div>
                            )}
                          </div>
                          <button
                            type="button"
                            aria-label={`Aktivität ${act.title} löschen`}
                            onClick={() => onRemoveActivity(day.dayNumber, act.id)}
                            className="min-w-[30px] min-h-[30px] flex items-center justify-center rounded-lg text-hbs-slate-muted hover:text-rose-600 cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
