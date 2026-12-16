import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import {
  ArrowRight,
  MapPin,
  Navigation,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { OFFLINE_PLACE_PRESETS } from '../../data/researchShelf';
import {
  TRANSPORT_MODE_META,
  TransportMode,
  TripStop,
} from '../../types/trip';
import { KitButton } from '../ui/Primitives';

interface InteractiveRouteMapProps {
  stops: TripStop[];
  totalDays?: number;
  onAddStop: (stop: Omit<TripStop, 'id' | 'order'>) => void;
  onRemoveStop: (stopId: string) => void;
  onUpdateStop: (stopId: string, patch: Partial<TripStop>) => void;
}

interface SearchCandidate {
  name: string;
  country: string;
  lat: number;
  lng: number;
  source: 'offline' | 'osm';
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export const InteractiveRouteMap: React.FC<InteractiveRouteMapProps> = ({
  stops,
  totalDays = 21,
  onAddStop,
  onRemoveStop,
  onUpdateStop,
}) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<SearchCandidate[]>([]);
  const [selectedCandidate, setSelectedCandidate] = useState<SearchCandidate | null>(null);

  // Form fields for new stop
  const [customName, setCustomName] = useState('');
  const [customCountry, setCustomCountry] = useState('');
  const [arrivalDay, setArrivalDay] = useState(1);
  const [departureDay, setDepartureDay] = useState(7);
  const [transportFromPrev, setTransportFromPrev] = useState<TransportMode>(
    stops.length === 0 ? 'start' : 'train'
  );
  const [transportNote, setTransportNote] = useState('');
  const [stayName, setStayName] = useState('');

  useEffect(() => {
    setTransportFromPrev(stops.length === 0 ? 'start' : 'train');
    if (stops.length > 0) {
      const last = stops[stops.length - 1];
      setArrivalDay(Math.min(totalDays, last.departureDay));
      setDepartureDay(Math.min(totalDays, Math.max(last.departureDay, last.departureDay + 3)));
    } else {
      setArrivalDay(1);
      setDepartureDay(1);
    }
  }, [stops.length, totalDays]);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [48.5, 11.5],
      zoom: 4,
      minZoom: 2,
      worldCopyJump: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 18,
    }).addTo(map);

    const layers = L.layerGroup().addTo(map);

    map.on('click', (e: L.LeafletMouseEvent) => {
      const lat = Number(e.latlng.lat.toFixed(4));
      const lng = Number(e.latlng.lng.toFixed(4));
      setSelectedCandidate({
        name: `Kartenpunkt (${lat.toFixed(2)}, ${lng.toFixed(2)})`,
        country: 'Eigener Punkt',
        lat,
        lng,
        source: 'offline',
      });
      setCustomName('');
      setCustomCountry('');
    });

    mapInstanceRef.current = map;
    layerGroupRef.current = layers;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  // Re-render pins and polylines whenever stops change
  useEffect(() => {
    const map = mapInstanceRef.current;
    const layers = layerGroupRef.current;
    if (!map || !layers) return;

    layers.clearLayers();

    const sorted = [...stops].sort((a, b) => a.order - b.order);

    for (let i = 0; i < sorted.length; i++) {
      const stop = sorted[i];
      const isStart = i === 0 && stop.transportFromPrev === 'start';
      const pinColor = isStart ? '#091D2E' : '#0B7BA7';

      const icon = L.divIcon({
        className: 'hbs-map-pin',
        iconSize: [32, 32],
        iconAnchor: [16, 16],
        html: `<div style="width:32px;height:32px;border-radius:999px;background:${pinColor};color:#fff;font-weight:700;font-size:12px;display:flex;align-items:center;justify-content:center;border:2.5px solid #fff;box-shadow:0 4px 12px rgba(9,29,46,0.35);font-family:'Geist Mono',monospace;">${
          isStart ? 'S' : i + 1
        }</div>`,
      });

      const marker = L.marker([stop.lat, stop.lng], { icon }).addTo(layers);
      marker.bindPopup(
        `<div style="font-family:Plus Jakarta Sans,sans-serif;min-width:160px;">
          <strong style="color:#091D2E;">${stop.name}</strong><br/>
          <span style="font-size:12px;color:#4A5568;">${stop.country} · Tag ${stop.arrivalDay}–${stop.departureDay}</span>
          ${stop.stayName ? `<br/><span style="font-size:11px;color:#00A896;">Unterkunft: ${stop.stayName}</span>` : ''}
        </div>`
      );

      if (i > 0) {
        const prev = sorted[i - 1];
        const modeMeta = TRANSPORT_MODE_META[stop.transportFromPrev] || TRANSPORT_MODE_META.train;
        L.polyline(
          [
            [prev.lat, prev.lng],
            [stop.lat, stop.lng],
          ],
          {
            color: modeMeta.color,
            weight: 3.5,
            opacity: 0.85,
            dashArray: modeMeta.dashArray,
          }
        ).addTo(layers);
      }
    }

    if (sorted.length === 1) {
      map.setView([sorted[0].lat, sorted[0].lng], 5, { animate: true });
    } else if (sorted.length > 1) {
      const bounds = L.latLngBounds(sorted.map((s) => [s.lat, s.lng] as [number, number]));
      map.fitBounds(bounds, { padding: [45, 45], maxZoom: 7 });
    }
  }, [stops]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;

    const offlineMatches: SearchCandidate[] = OFFLINE_PLACE_PRESETS.filter(
      (p) =>
        p.name.toLowerCase().includes(q.toLowerCase()) ||
        p.country.toLowerCase().includes(q.toLowerCase())
    )
      .slice(0, 5)
      .map((p) => ({ ...p, source: 'offline' }));

    setSearchResults(offlineMatches);
    setSearching(true);

    try {
      const resp = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=5&accept-language=de&q=${encodeURIComponent(
          q
        )}`
      );
      if (resp.ok) {
        const data = (await resp.json()) as Array<{
          display_name: string;
          lat: string;
          lon: string;
        }>;
        const osmResults: SearchCandidate[] = data.map((item) => {
          const parts = item.display_name.split(',').map((s) => s.trim());
          return {
            name: parts[0] || q,
            country: parts[parts.length - 1] || '',
            lat: Number(item.lat),
            lng: Number(item.lon),
            source: 'osm',
          };
        });
        const merged = [...osmResults, ...offlineMatches].slice(0, 6);
        setSearchResults(merged);
        if (merged[0] && mapInstanceRef.current) {
          mapInstanceRef.current.setView([merged[0].lat, merged[0].lng], 6, { animate: true });
        }
      }
    } catch {
      // Offline / blocked school Wi-Fi falls back cleanly to offlineMatches
    } finally {
      setSearching(false);
    }
  };

  const handleConfirmCandidate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCandidate) return;
    const finalName = customName.trim() || selectedCandidate.name;
    const finalCountry = customCountry.trim() || selectedCandidate.country;

    onAddStop({
      name: finalName,
      country: finalCountry,
      lat: selectedCandidate.lat,
      lng: selectedCandidate.lng,
      arrivalDay: Math.max(1, Math.min(totalDays, arrivalDay)),
      departureDay: Math.max(arrivalDay, Math.min(totalDays, departureDay)),
      transportFromPrev,
      transportNote: transportNote.trim(),
      stayName: stayName.trim(),
    });

    setSelectedCandidate(null);
    setCustomName('');
    setCustomCountry('');
    setTransportNote('');
    setStayName('');
    setSearchResults([]);
    setQuery('');
  };

  const sortedStops = useMemo(() => [...stops].sort((a, b) => a.order - b.order), [stops]);

  const totalDistanceKm = useMemo(() => {
    let sum = 0;
    for (let i = 1; i < sortedStops.length; i++) {
      sum += haversineKm(
        sortedStops[i - 1].lat,
        sortedStops[i - 1].lng,
        sortedStops[i].lat,
        sortedStops[i].lng
      );
    }
    return sum;
  }, [sortedStops]);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Linke Spalte: Karte + Suche */}
        <div className="lg:col-span-7 xl:col-span-8 hbs-card p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-hbs-slate-dark">
                Reiseroute auf der Karte planen
              </h2>
              <p className="text-xs text-hbs-slate-muted">
                Suche einen Ort oder tippe direkt auf die Weltkarte, um eine Station hinzuzufügen.
              </p>
            </div>
            <div className="hbs-subcard px-3 py-1.5 text-xs font-mono-geist text-hbs-slate-dark shrink-0">
              Luftlinie gesamt: <strong className="text-hbs-blue">{totalDistanceKm.toLocaleString('de-DE')} km</strong>
            </div>
          </div>

          <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-hbs-slate-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Stadt, Insel oder Land suchen (z. B. Kahla, Bergen, Barcelona, Tokio)…"
                className="w-full min-h-[44px] pl-10 pr-4 rounded-xl border border-hbs-slate-border bg-white text-sm focus:outline-none focus:ring-2 focus:ring-hbs-blue/35"
              />
            </div>
            <KitButton type="submit" variant="primary" disabled={searching}>
              <Search className="w-4 h-4" />
              <span>{searching ? 'Suche…' : 'Ort suchen'}</span>
            </KitButton>
          </form>

          {searchResults.length > 0 && (
            <div className="hbs-subcard p-2 divide-y divide-hbs-blue/10">
              {searchResults.map((cand, idx) => (
                <button
                  key={`${cand.name}-${cand.lat}-${idx}`}
                  type="button"
                  onClick={() => {
                    setSelectedCandidate(cand);
                    setCustomName(cand.name);
                    setCustomCountry(cand.country);
                    mapInstanceRef.current?.setView([cand.lat, cand.lng], 6, { animate: true });
                  }}
                  className="w-full min-h-[44px] px-3 py-2 text-left rounded-xl hbs-row-hover flex items-center justify-between gap-2 cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <MapPin className="w-4 h-4 text-hbs-blue shrink-0" />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-hbs-slate-dark truncate">
                        {cand.name}
                      </div>
                      <div className="text-xs text-hbs-slate-muted truncate">{cand.country}</div>
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-hbs-blue shrink-0">Auswählen →</span>
                </button>
              ))}
            </div>
          )}

          <div
            ref={mapContainerRef}
            className="w-full h-[360px] sm:h-[440px] rounded-[20px] border border-hbs-blue/15 overflow-hidden bg-[#E6F4F8]"
          />

          {/* Legende der Verkehrsmittel */}
          <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-hbs-slate-muted">
            <span className="font-mono-geist text-[10px] uppercase tracking-wider text-hbs-slate-dark">
              Linien-Legende:
            </span>
            {Object.entries(TRANSPORT_MODE_META).map(([key, meta]) => (
              <span key={key} className="inline-flex items-center gap-1.5">
                <span
                  className="w-4 h-1 rounded-full inline-block"
                  style={{ backgroundColor: meta.color }}
                />
                <span>{meta.label}</span>
              </span>
            ))}
          </div>
        </div>

        {/* Rechte Spalte: Neue Station / Etappenliste */}
        <div className="lg:col-span-5 xl:col-span-4 space-y-4">
          {selectedCandidate ? (
            <form onSubmit={handleConfirmCandidate} className="hbs-card p-4 sm:p-5 space-y-3 border-2 border-hbs-blue/30">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-hbs-slate-dark">
                  Neue Station anlegen
                </h3>
                <button
                  type="button"
                  onClick={() => setSelectedCandidate(null)}
                  className="text-xs text-hbs-slate-muted hover:text-hbs-slate-dark underline cursor-pointer"
                >
                  Abbrechen
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-hbs-slate-dark mb-1">
                  Ortsname
                </label>
                <input
                  type="text"
                  required
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder={selectedCandidate.name}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-hbs-slate-border bg-white text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-hbs-slate-dark mb-1">Land</label>
                  <input
                    type="text"
                    value={customCountry}
                    onChange={(e) => setCustomCountry(e.target.value)}
                    placeholder={selectedCandidate.country}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-hbs-slate-border bg-white text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-hbs-slate-dark mb-1">
                    Verkehrsmittel
                  </label>
                  <select
                    value={transportFromPrev}
                    onChange={(e) => setTransportFromPrev(e.target.value as TransportMode)}
                    className="w-full min-h-[44px] px-2.5 rounded-xl border border-hbs-slate-border bg-white text-xs font-medium"
                  >
                    {Object.entries(TRANSPORT_MODE_META).map(([key, meta]) => (
                      <option key={key} value={key}>
                        {meta.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-hbs-slate-dark mb-1">
                    Ankunft (Tag)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={totalDays}
                    value={arrivalDay}
                    onChange={(e) => setArrivalDay(Number(e.target.value))}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-hbs-slate-border bg-white text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-hbs-slate-dark mb-1">
                    Abreise (Tag)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={totalDays}
                    value={departureDay}
                    onChange={(e) => setDepartureDay(Number(e.target.value))}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-hbs-slate-border bg-white text-sm font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-hbs-slate-dark mb-1">
                  Unterkunft / Verkehrsmittel-Notiz (optional)
                </label>
                <input
                  type="text"
                  value={transportNote}
                  onChange={(e) => setTransportNote(e.target.value)}
                  placeholder="z. B. ICE ab Jena oder Nachtfähre"
                  className="w-full min-h-[44px] px-3 rounded-xl border border-hbs-slate-border bg-white text-sm mb-2"
                />
                <input
                  type="text"
                  value={stayName}
                  onChange={(e) => setStayName(e.target.value)}
                  placeholder="Unterkunft (z. B. Jugendherberge Hafen)"
                  className="w-full min-h-[44px] px-3 rounded-xl border border-hbs-slate-border bg-white text-sm"
                />
              </div>

              <KitButton type="submit" variant="teal" className="w-full">
                <Plus className="w-4 h-4" />
                <span>Auf der Route speichern</span>
              </KitButton>
            </form>
          ) : (
            <div className="hbs-subcard p-4 text-xs text-hbs-slate-muted space-y-2">
              <div className="font-semibold text-hbs-slate-dark flex items-center gap-2">
                <Navigation className="w-4 h-4 text-hbs-blue" />
                <span>So baust du deine Route:</span>
              </div>
              <p>
                1. Setze zuerst euren <strong>Startpunkt</strong> (z. B. Kahla / Jena).
                <br />
                2. Suche danach euer <strong>Reiseziel</strong> und wähle das Verkehrsmittel dorthin.
                <br />
                3. Vergiss am Ende nicht die <strong>Rückkehr zum Startort</strong> bis Tag {totalDays}!
              </p>
              {stops.length === 0 && (
                <KitButton
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    const kahla = OFFLINE_PLACE_PRESETS[0];
                    setSelectedCandidate({
                      name: 'Kahla (Schule / Zuhause)',
                      country: kahla.country,
                      lat: kahla.lat,
                      lng: kahla.lng,
                      source: 'offline',
                    });
                    setCustomName('Kahla (Start)');
                    setCustomCountry('Deutschland');
                    setTransportFromPrev('start');
                    setArrivalDay(1);
                    setDepartureDay(1);
                  }}
                >
                  <MapPin className="w-3.5 h-3.5" />
                  <span>Kahla als Startpunkt auswählen</span>
                </KitButton>
              )}
            </div>
          )}

          {/* Etappenliste */}
          <div className="hbs-card p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-hbs-slate-dark">
                Eure Etappen ({sortedStops.length})
              </h3>
              <span className="font-mono-geist text-[11px] text-hbs-slate-muted">TAG 1–{totalDays}</span>
            </div>

            {sortedStops.length === 0 ? (
              <div className="hbs-hatched p-5 text-center text-xs text-hbs-slate-muted">
                Noch keine Reisestationen eingetragen.
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
                {sortedStops.map((stop, idx) => {
                  const prev = idx > 0 ? sortedStops[idx - 1] : null;
                  const dist = prev ? haversineKm(prev.lat, prev.lng, stop.lat, stop.lng) : 0;
                  const modeMeta = TRANSPORT_MODE_META[stop.transportFromPrev];

                  return (
                    <div key={stop.id} className="hbs-subcard p-3 space-y-2">
                      {prev && (
                        <div className="flex items-center gap-1.5 text-[11px] font-medium text-hbs-slate-muted pb-1 border-b border-hbs-blue/10">
                          <ArrowRight className="w-3 h-3" style={{ color: modeMeta.color }} />
                          <span style={{ color: modeMeta.color }} className="font-semibold">
                            {modeMeta.label}
                          </span>
                          <span>· ca. {dist.toLocaleString('de-DE')} km</span>
                          {stop.transportNote && (
                            <span className="truncate">({stop.transportNote})</span>
                          )}
                        </div>
                      )}

                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2.5 min-w-0">
                          <span
                            className="w-6 h-6 rounded-full text-white text-[11px] font-bold font-mono-geist flex items-center justify-center shrink-0 mt-0.5"
                            style={{
                              backgroundColor:
                                idx === 0 && stop.transportFromPrev === 'start'
                                  ? '#091D2E'
                                  : '#0B7BA7',
                            }}
                          >
                            {idx === 0 && stop.transportFromPrev === 'start' ? 'S' : idx + 1}
                          </span>
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-hbs-slate-dark truncate">
                              {stop.name}
                            </div>
                            <div className="text-xs text-hbs-slate-muted">
                              {stop.country} · Tag {stop.arrivalDay}–{stop.departureDay}
                            </div>
                            {stop.stayName && (
                              <div className="text-[11px] text-hbs-teal-deep mt-0.5 truncate">
                                Unterkunft: {stop.stayName}
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <select
                            aria-label={`Verkehrsmittel nach ${stop.name}`}
                            value={stop.transportFromPrev}
                            onChange={(e) =>
                              onUpdateStop(stop.id, {
                                transportFromPrev: e.target.value as TransportMode,
                              })
                            }
                            className="text-[11px] rounded-lg border border-hbs-slate-border bg-white px-1.5 py-1 min-h-[32px]"
                          >
                            {Object.entries(TRANSPORT_MODE_META).map(([k, m]) => (
                              <option key={k} value={k}>
                                {m.label}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            aria-label={`Station ${stop.name} löschen`}
                            onClick={() => onRemoveStop(stop.id)}
                            className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-hbs-slate-muted hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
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
