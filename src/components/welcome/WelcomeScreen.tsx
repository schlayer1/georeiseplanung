import React from 'react';
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Compass,
  FileText,
  Key,
  Lightbulb,
  Map as MapIcon,
  Wallet,
} from 'lucide-react';
import { formatEur } from '../../lib/realism';
import {
  ClassTripConfig,
  DEFAULT_CLASS_CONFIG,
  formatDurationLabel,
  SchoolClassConfig,
} from '../../types/trip';
import { KitButton } from '../ui/Primitives';

interface WelcomeScreenProps {
  onStart: () => void;
  isModalOverlay?: boolean;
  classConfig?: ClassTripConfig;
  schoolClasses?: SchoolClassConfig[];
  selectedClassId?: string;
  onSelectClass?: (classId: string) => void;
}

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Mit deinem Kürzel anmelden',
    desc: 'Erstelle einmalig dein 4-stelliges Kürzel (2 Buchstaben Vorname + 2 Buchstaben Nachname, z. B. LUMU). Damit kannst du in jeder Geografie-Stunde auf jedem iPad weiterarbeiten.',
    icon: Key,
    tone: 'bg-hbs-blue-soft text-hbs-blue-dark border-hbs-blue/20',
  },
  {
    step: '02',
    title: 'Reiseziel & Route auf der Karte pinnen',
    desc: 'Setze euren Startpunkt (z. B. Kahla) und fügt Stationen hinzu. Wählt selbst das passende Verkehrsmittel (Zug, Flugzeug, Bus/Auto, Fähre) und achtet auf die Entfernungen.',
    icon: MapIcon,
    tone: 'bg-hbs-teal-light text-hbs-teal-deep border-hbs-teal/25',
  },
  {
    step: '03',
    title: 'Selber recherchieren & Fundstücke sammeln',
    desc: 'Nutzt das Recherche-Regal (Bahn, Flüge, Jugendherbergen, Klima, Essenspreise) und speichert echte Preise und Links auf eurem Merkzettel.',
    icon: BookOpen,
    tone: 'bg-hbs-amber-light text-hbs-amber-dark border-hbs-amber/25',
  },
  {
    step: '04',
    title: 'Tagesplan & Kassenbuch führen',
    desc: 'Verteilt Schlafplätze und Unternehmungen auf alle Reisetage und berechnet alle Kosten sauber mit Einzelpreis × Anzahl (z. B. Personen oder Nächte).',
    icon: CalendarDays,
    tone: 'bg-hbs-blue-soft text-hbs-blue-dark border-hbs-blue/20',
  },
  {
    step: '05',
    title: 'Realismus-Check & Reise-Dossier abgeben',
    desc: 'Prüft eure Planung mit der Realismus-Checkliste (z. B. Rückreise, Verpflegung, Notfall-Puffer) und druckt euer fertiges DIN-A4-Dossier für den Vortrag.',
    icon: FileText,
    tone: 'bg-hbs-teal-light text-hbs-teal-deep border-hbs-teal/25',
  },
];

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  onStart,
  isModalOverlay = false,
  classConfig = DEFAULT_CLASS_CONFIG,
  schoolClasses = [],
  selectedClassId,
  onSelectClass,
}) => {
  const durationLabel = formatDurationLabel(classConfig.totalDays);
  const nights = Math.max(0, classConfig.totalDays - 1);
  const activeClassObj =
    schoolClasses.find((c) => c.id === selectedClassId) || schoolClasses[0];
  return (
    <div
      className={
        isModalOverlay
          ? 'w-full'
          : 'hbs-ground min-h-screen flex items-center justify-center p-3 sm:p-6'
      }
    >
      <div
        className={
          isModalOverlay
            ? 'space-y-5'
            : 'w-full max-w-5xl hbs-card p-5 sm:p-8 space-y-6'
        }
      >
        {/* Header mit Schulwappen */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-hbs-blue/15">
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-white p-1.5 border border-hbs-blue/20 shadow-xs shrink-0 flex items-center justify-center">
              <img
                src="/Siegel_bunt.png"
                alt="Heimbürgeschule Kahla Siegel"
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <div className="font-mono-geist text-[11px] uppercase tracking-[0.14em] text-hbs-blue font-semibold">
                Willkommen bei Weltentdecker 6 · Geografie
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-hbs-slate-dark font-outfit mt-0.5">
                So plant ihr eure eigene Reise
              </h1>
              <p className="text-xs sm:text-sm text-hbs-slate-muted mt-1">
                Heimbürgeschule Kahla · Eure digitale Werkbank zum Forschen, Rechnen und Planen
              </p>
            </div>
          </div>

          {!isModalOverlay && (
            <KitButton type="button" variant="primary" onClick={onStart} className="shrink-0">
              <span>Los geht’s zum Login</span>
              <ArrowRight className="w-4 h-4" />
            </KitButton>
          )}
        </div>

        {/* Klassenauswahl (falls mehrere Klassen angelegt sind) */}
        {schoolClasses.length > 0 && onSelectClass && (
          <div className="hbs-subcard p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="text-xs font-semibold text-hbs-slate-dark">
              Vorgaben für Klasse anzeigen:
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {schoolClasses.map((cls) => {
                const active = cls.id === activeClassObj?.id;
                return (
                  <button
                    key={cls.id}
                    type="button"
                    onClick={() => onSelectClass(cls.id)}
                    className={`min-h-[36px] px-3 rounded-full text-xs font-bold transition cursor-pointer ${
                      active
                        ? 'bg-hbs-blue text-white shadow-xs'
                        : 'bg-hbs-blue-soft text-hbs-blue-dark hover:bg-hbs-blue/15'
                    }`}
                  >
                    Klasse {cls.name}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Euer Auftrag */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="hbs-subcard p-4 flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-hbs-blue-soft text-hbs-blue-dark flex items-center justify-center shrink-0">
              <Wallet className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <div className="font-mono-geist text-[10px] uppercase tracking-wider text-hbs-slate-muted">
                Maximalbudget
              </div>
              <div className="text-base lg:text-lg font-bold text-hbs-slate-dark font-outfit tabular-nums">
                {formatEur(classConfig.maxBudgetEur)}
              </div>
            </div>
          </div>

          <div className="hbs-subcard p-4 flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-hbs-teal-light text-hbs-teal-deep flex items-center justify-center shrink-0">
              <Compass className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <div className="font-mono-geist text-[10px] uppercase tracking-wider text-hbs-slate-muted">
                Reisegruppe
              </div>
              <div className="text-base lg:text-lg font-bold text-hbs-slate-dark font-outfit">
                {classConfig.personCount} Personen
              </div>
            </div>
          </div>

          <div className="hbs-subcard p-4 flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-hbs-amber-light text-hbs-amber-dark flex items-center justify-center shrink-0">
              <CalendarDays className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <div className="font-mono-geist text-[10px] uppercase tracking-wider text-hbs-slate-muted">
                Reisedauer
              </div>
              <div className="text-base lg:text-lg font-bold text-hbs-slate-dark font-outfit">
                {durationLabel}
              </div>
            </div>
          </div>
        </div>

        {/* Wichtige Spielregel */}
        <div className="hbs-warning-banner p-4 flex items-start gap-3">
          <Lightbulb className="w-5 h-5 text-hbs-amber shrink-0 mt-0.5" />
          <div className="text-xs sm:text-sm text-hbs-slate space-y-1">
            <div className="font-bold text-hbs-slate-dark">
              Wichtig: Eure Ideen zählen – die App hilft nur beim Sortieren und Rechnen!
            </div>
            <p>
              Die App schlägt euch keine fertige Reise vor und erfindet keine Preise. Ihr
              recherchiert echte Verbindungen, Unterkünfte ({nights} Nächte), Essen und Ausflüge für{' '}
              {classConfig.personCount} Personen und entscheidet selbst, ob euer Plan realistisch ist.
            </p>
          </div>
        </div>

        {/* 5 Schritte */}
        <div className="space-y-2.5">
          <div className="font-mono-geist text-[11px] uppercase tracking-[0.14em] text-hbs-slate-muted font-semibold">
            In 5 Schritten zum fertigen Reise-Dossier
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {WORKFLOW_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.step} className="hbs-subcard p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${item.tone}`}
                    >
                      <Icon className="w-4 h-4" />
                    </span>
                    <span className="font-mono-geist text-xs font-bold text-hbs-slate-muted">
                      SCHRITT {item.step}
                    </span>
                  </div>
                  <h2 className="text-sm font-bold text-hbs-slate-dark">{item.title}</h2>
                  <p className="text-xs text-hbs-slate-muted leading-relaxed">{item.desc}</p>
                </div>
              );
            })}

            {/* 6. Karte: Cloud-Speicherung Hinweis */}
            <div className="hbs-subcard p-4 space-y-2 border-hbs-teal/30 bg-hbs-teal-light/40">
              <div className="flex items-center justify-between gap-2">
                <span className="w-9 h-9 rounded-xl border border-hbs-teal/30 bg-white text-hbs-teal-deep flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-4 h-4" />
                </span>
                <span className="font-mono-geist text-xs font-bold text-hbs-teal-deep">
                  SPEICHERN
                </span>
              </div>
              <h2 className="text-sm font-bold text-hbs-slate-dark">
                Automatisch für die nächste Stunde gespeichert
              </h2>
              <p className="text-xs text-hbs-slate-muted leading-relaxed">
                Alles, was ihr eintragt, wird automatisch mit eurem Kürzel in der Schul-Datenbank
                gesichert. Merkt euch euer Kürzel gut – in der nächsten Stunde meldet ihr euch
                einfach wieder damit an!
              </p>
            </div>
          </div>
        </div>

        {/* Footer CTA */}
        <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-hbs-blue/10">
          <p className="text-xs text-hbs-slate-muted">
            Du kannst diese Anleitung später jederzeit oben über <strong>„So funktioniert’s“</strong>{' '}
            noch einmal öffnen.
          </p>
          <KitButton
            type="button"
            variant="teal"
            onClick={onStart}
            className="w-full sm:w-auto"
          >
            <span>{isModalOverlay ? 'Zurück zur Reiseplanung' : 'Verstanden – jetzt anmelden!'}</span>
            <ArrowRight className="w-4 h-4" />
          </KitButton>
        </div>
      </div>
    </div>
  );
};
