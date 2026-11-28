import { ArrowUpRight, Building2, Compass, MapPin, Search, X } from 'lucide-react';
import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { formatINR } from '../shared/formatters';
import type { PublicProperty } from '../shared/types';

export interface LocationSelection {
  market?: string;
  city?: string;
  query?: string;
}

export interface SmartSearchBarProps {
  value: string;
  onChange: (nextQuery: string) => void;
  onSubmitQuery: (query: string) => void;
  onSelectLocation: (selection: LocationSelection) => void;
  onSelectProperty: (slug: string) => void;
  properties: PublicProperty[];
  placeholder?: string;
  submitLabel?: string;
  inputId?: string;
  className?: string;
}

interface LocationSuggestion {
  kind: 'location';
  id: string;
  label: string;
  sublabel: string;
  scope: 'City' | 'Locality' | 'Region';
  listingCount: number;
  selection: LocationSelection;
  score: number;
}

interface PropertySuggestion {
  kind: 'property';
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  propertyCode: string;
  priceLabel: string;
  category: string;
  score: number;
}

interface QueryFallbackSuggestion {
  kind: 'query';
  id: string;
  query: string;
}

type FlattenedSuggestion =
  | LocationSuggestion
  | PropertySuggestion
  | QueryFallbackSuggestion;

const KNOWN_LOCATIONS: { city: string; market: 'Uttarakhand' | 'Delhi NCR' }[] = [
  { city: 'Dehradun', market: 'Uttarakhand' },
  { city: 'Mussoorie', market: 'Uttarakhand' },
  { city: 'Rishikesh', market: 'Uttarakhand' },
  { city: 'Haridwar', market: 'Uttarakhand' },
  { city: 'Nainital', market: 'Uttarakhand' },
  { city: 'Gurugram', market: 'Delhi NCR' },
  { city: 'Noida', market: 'Delhi NCR' },
  { city: 'South Delhi', market: 'Delhi NCR' },
];

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function HighlightedText({ text, query }: { text: string; query: string }) {
  const trimmed = query.trim();
  if (!trimmed) return <>{text}</>;

  const tokens = Array.from(
    new Set(
      trimmed
        .split(/\s+/)
        .map((t) => t.trim())
        .filter((t) => t.length >= 2)
    )
  );
  if (tokens.length === 0) return <>{text}</>;

  const pattern = new RegExp(`(${tokens.map(escapeRegExp).join('|')})`, 'gi');
  const parts = text.split(pattern);

  return (
    <>
      {parts.map((part, idx) => {
        const isMatch = tokens.some(
          (token) => token.toLowerCase() === part.toLowerCase()
        );
        return isMatch ? (
          <mark
            key={`${idx}-${part}`}
            className="bg-[#C7A977]/25 text-[#171916] font-semibold rounded-[2px] px-0.5"
          >
            {part}
          </mark>
        ) : (
          <React.Fragment key={`${idx}-${part}`}>{part}</React.Fragment>
        );
      })}
    </>
  );
}

function scoreMatch(haystack: string, queryLower: string, tokens: string[]): number {
  const target = haystack.toLowerCase();
  if (!queryLower) return 1;
  if (target === queryLower) return 100;
  if (target.startsWith(queryLower)) return 85;
  if (target.includes(queryLower)) return 65;

  let matchedTokens = 0;
  let tokenBonus = 0;
  for (const token of tokens) {
    if (target.startsWith(token)) {
      matchedTokens += 1;
      tokenBonus += 20;
    } else if (target.includes(token)) {
      matchedTokens += 1;
      tokenBonus += 12;
    }
  }
  if (matchedTokens === tokens.length && tokens.length > 0) {
    return 40 + tokenBonus;
  }
  return 0;
}

export function SmartSearchBar({
  value,
  onChange,
  onSubmitQuery,
  onSelectLocation,
  onSelectProperty,
  properties,
  placeholder = 'Search project names, localities, cities, or codes (e.g. Rajpur Road, Mussoorie, Villa)…',
  submitLabel = 'Search',
  inputId,
  className = '',
}: SmartSearchBarProps) {
  const generatedId = useId();
  const resolvedInputId = inputId || `smart-search-${generatedId}`;
  const listboxId = `${resolvedInputId}-listbox`;

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
        setActiveIndex(-1);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  // Build deduplicated location directory from live catalog + core corridors
  const locationIndex = useMemo(() => {
    const cityCounts = new Map<string, { market: string; count: number }>();
    const localityCounts = new Map<
      string,
      { locality: string; city: string; market: string; count: number }
    >();
    const marketCounts = new Map<string, number>();

    for (const preset of KNOWN_LOCATIONS) {
      cityCounts.set(preset.city, { market: preset.market, count: 0 });
      if (!marketCounts.has(preset.market)) {
        marketCounts.set(preset.market, 0);
      }
    }

    for (const prop of properties) {
      marketCounts.set(prop.market, (marketCounts.get(prop.market) || 0) + 1);

      const existingCity = cityCounts.get(prop.city);
      cityCounts.set(prop.city, {
        market: prop.market,
        count: (existingCity?.count || 0) + 1,
      });

      if (prop.locality) {
        const locKey = `${prop.locality.toLowerCase()}::${prop.city.toLowerCase()}`;
        const existingLoc = localityCounts.get(locKey);
        localityCounts.set(locKey, {
          locality: prop.locality,
          city: prop.city,
          market: prop.market,
          count: (existingLoc?.count || 0) + 1,
        });
      }
    }

    return { cityCounts, localityCounts, marketCounts };
  }, [properties]);

  const { locationSuggestions, propertySuggestions, flattened } = useMemo(() => {
    const trimmed = value.trim();
    const queryLower = trimmed.toLowerCase();
    const tokens = queryLower.split(/\s+/).filter(Boolean);

    const locResults: LocationSuggestion[] = [];
    const propResults: PropertySuggestion[] = [];

    if (!queryLower) {
      // Curated quick picks when search bar is focused with empty query
      const topCities = Array.from(locationIndex.cityCounts.entries())
        .sort((a, b) => b[1].count - a[1].count)
        .slice(0, 4);

      for (const [city, meta] of topCities) {
        locResults.push({
          kind: 'location',
          id: `loc-city-${city}`,
          label: city,
          sublabel: meta.market,
          scope: 'City',
          listingCount: meta.count,
          selection: { market: meta.market, city, query: '' },
          score: meta.count,
        });
      }

      const featured = [...properties]
        .filter((p) => p.availabilityStatus === 'available')
        .slice(0, 4);

      for (const prop of featured) {
        propResults.push({
          kind: 'property',
          id: `prop-${prop.id}`,
          slug: prop.slug,
          title: prop.title,
          subtitle: `${prop.locality}, ${prop.city}`,
          propertyCode: prop.propertyCode,
          priceLabel: formatINR(prop.priceAmount, prop.priceOnRequest),
          category: prop.category,
          score: 1,
        });
      }
    } else {
      // 1. Regions
      for (const [market, count] of locationIndex.marketCounts.entries()) {
        const score = scoreMatch(market, queryLower, tokens);
        if (score > 0) {
          locResults.push({
            kind: 'location',
            id: `loc-region-${market}`,
            label: market,
            sublabel: 'Corridor Region',
            scope: 'Region',
            listingCount: count,
            selection: { market, city: 'all', query: '' },
            score: score + 6,
          });
        }
      }

      // 2. Cities
      for (const [city, meta] of locationIndex.cityCounts.entries()) {
        const combined = `${city} ${meta.market}`;
        const cityScore = scoreMatch(city, queryLower, tokens);
        const combinedScore = scoreMatch(combined, queryLower, tokens);
        const score = Math.max(cityScore + (cityScore > 0 ? 10 : 0), combinedScore);
        if (score > 0) {
          locResults.push({
            kind: 'location',
            id: `loc-city-${city}`,
            label: city,
            sublabel: meta.market,
            scope: 'City',
            listingCount: meta.count,
            selection: { market: meta.market, city, query: '' },
            score,
          });
        }
      }

      // 3. Localities
      for (const loc of locationIndex.localityCounts.values()) {
        const combined = `${loc.locality} ${loc.city} ${loc.market}`;
        const localityScore = scoreMatch(loc.locality, queryLower, tokens);
        const combinedScore = scoreMatch(combined, queryLower, tokens);
        const score = Math.max(localityScore + (localityScore > 0 ? 5 : 0), combinedScore);
        if (score > 0) {
          locResults.push({
            kind: 'location',
            id: `loc-locality-${loc.locality}-${loc.city}`,
            label: loc.locality,
            sublabel: `${loc.city} · ${loc.market}`,
            scope: 'Locality',
            listingCount: loc.count,
            selection: { market: loc.market, city: loc.city, query: loc.locality },
            score,
          });
        }
      }

      // 4. Projects & Properties
      for (const prop of properties) {
        const titleScore = scoreMatch(prop.title, queryLower, tokens);
        const codeScore = scoreMatch(prop.propertyCode, queryLower, tokens);
        const combinedHaystack = `${prop.title} ${prop.propertyCode} ${prop.locality} ${prop.city} ${prop.market} ${prop.category} ${prop.subtype}`;
        const combinedScore = scoreMatch(combinedHaystack, queryLower, tokens);
        const bestScore = Math.max(
          titleScore + (titleScore > 0 ? 18 : 0),
          codeScore + (codeScore > 0 ? 15 : 0),
          combinedScore
        );

        if (bestScore > 0) {
          propResults.push({
            kind: 'property',
            id: `prop-${prop.id}`,
            slug: prop.slug,
            title: prop.title,
            subtitle: `${prop.locality}, ${prop.city}`,
            propertyCode: prop.propertyCode,
            priceLabel: formatINR(prop.priceAmount, prop.priceOnRequest),
            category: prop.category,
            score: bestScore + (prop.availabilityStatus === 'available' ? 4 : 0),
          });
        }
      }

      locResults.sort((a, b) => b.score - a.score || b.listingCount - a.listingCount);
      propResults.sort((a, b) => b.score - a.score);
    }

    const topLocations = locResults.slice(0, 4);
    const topProperties = propResults.slice(0, 5);
    const flat: FlattenedSuggestion[] = [...topLocations, ...topProperties];

    if (trimmed.length > 0) {
      flat.push({
        kind: 'query',
        id: 'query-fallback',
        query: trimmed,
      });
    }

    return {
      locationSuggestions: topLocations,
      propertySuggestions: topProperties,
      flattened: flat,
    };
  }, [value, properties, locationIndex]);

  useEffect(() => {
    if (activeIndex >= flattened.length) {
      setActiveIndex(-1);
    }
  }, [activeIndex, flattened.length]);

  const handleSelectItem = (item: FlattenedSuggestion) => {
    setIsOpen(false);
    setActiveIndex(-1);

    if (item.kind === 'location') {
      onSelectLocation(item.selection);
    } else if (item.kind === 'property') {
      onSelectProperty(item.slug);
    } else {
      onSubmitQuery(item.query);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isOpen && activeIndex >= 0 && flattened[activeIndex]) {
      handleSelectItem(flattened[activeIndex]);
      return;
    }
    setIsOpen(false);
    setActiveIndex(-1);
    onSubmitQuery(value.trim());
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
        setActiveIndex(flattened.length > 0 ? 0 : -1);
      } else if (flattened.length > 0) {
        setActiveIndex((prev) => (prev + 1) % flattened.length);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
        setActiveIndex(flattened.length > 0 ? flattened.length - 1 : -1);
      } else if (flattened.length > 0) {
        setActiveIndex((prev) => (prev <= 0 ? flattened.length - 1 : prev - 1));
      }
    } else if (e.key === 'Escape') {
      if (isOpen) {
        e.preventDefault();
        setIsOpen(false);
        setActiveIndex(-1);
      }
    }
  };

  const hasTypedQuery = value.trim().length > 0;
  const activeOptionId =
    isOpen && activeIndex >= 0 && flattened[activeIndex]
      ? `${resolvedInputId}-opt-${flattened[activeIndex].id}`
      : undefined;

  return (
    <div ref={containerRef} className={`relative w-full ${className}`}>
      <form
        onSubmit={handleFormSubmit}
        role="search"
        className="flex items-stretch bg-white border border-[#D8D3C8] focus-within:border-[#0F3D2E] focus-within:shadow-[0_0_0_3px_rgba(15,61,46,0.08)] rounded-sm transition-all"
      >
        <div className="relative flex-1 flex items-center min-w-0">
          <Search
            className="w-4 h-4 text-[#9A7B4F] ml-3.5 sm:ml-4 shrink-0 pointer-events-none"
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            id={resolvedInputId}
            type="text"
            role="combobox"
            aria-label="Search projects, properties, or locations"
            aria-expanded={isOpen}
            aria-controls={listboxId}
            aria-autocomplete="list"
            aria-activedescendant={activeOptionId}
            autoComplete="off"
            value={value}
            onFocus={() => setIsOpen(true)}
            onChange={(e) => {
              onChange(e.target.value);
              setIsOpen(true);
              setActiveIndex(-1);
            }}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            className="w-full min-h-[48px] bg-transparent pl-3 pr-9 py-2.5 text-sm text-[#171916] placeholder:text-[#8A857C] focus:outline-none"
          />
          {hasTypedQuery && (
            <button
              type="button"
              onClick={() => {
                onChange('');
                setActiveIndex(-1);
                inputRef.current?.focus();
              }}
              aria-label="Clear search query"
              className="absolute right-2 inline-flex items-center justify-center w-8 h-8 rounded-sm text-[#78746B] hover:text-[#171916] hover:bg-[#F4F1EA] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <button
          type="submit"
          className="inline-flex items-center justify-center gap-2 min-h-[48px] px-4 sm:px-6 bg-[#0F3D2E] hover:bg-[#0A2E22] text-[#FAF9F6] text-xs sm:text-sm font-medium tracking-wide transition-colors whitespace-nowrap shrink-0 rounded-r-sm cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#C7A977]"
        >
          <span>{submitLabel}</span>
        </button>
      </form>

      {/* Architectural Smart Suggestions Dropdown */}
      {isOpen && flattened.length > 0 && (
        <div
          id={listboxId}
          role="listbox"
          aria-label="Search suggestions"
          className="absolute left-0 right-0 top-full mt-1.5 z-40 bg-white border border-[#DED9CE] rounded-sm shadow-[0_22px_50px_-14px_rgba(20,21,19,0.2)] overflow-hidden text-left"
        >
          <div className="max-h-[400px] overflow-y-auto divide-y divide-[#EFECE5]">
            {/* Locations Group */}
            {locationSuggestions.length > 0 && (
              <div className="py-1.5">
                <div className="px-4 py-1.5 flex items-center justify-between text-[11px] font-medium text-[#9A7B4F] bg-[#FAF9F6]/70 border-b border-[#F2EFE8]">
                  <span className="flex items-center gap-2">
                    <Compass className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{hasTypedQuery ? 'Matching Locations' : 'Popular Corridors'}</span>
                  </span>
                  <span className="text-[#8A857C] font-normal">Filter by area</span>
                </div>

                {locationSuggestions.map((item) => {
                  const flatIndex = flattened.findIndex((f) => f.id === item.id);
                  const isActive = flatIndex === activeIndex;
                  return (
                    <button
                      key={item.id}
                      id={`${resolvedInputId}-opt-${item.id}`}
                      type="button"
                      role="option"
                      aria-selected={isActive}
                      onMouseDown={(e) => e.preventDefault()}
                      onMouseEnter={() => setActiveIndex(flatIndex)}
                      onClick={() => handleSelectItem(item)}
                      className={`w-full px-4 py-2.5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                        isActive ? 'bg-[#F4F1EA]' : 'hover:bg-[#FAF9F6]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-8 h-8 rounded-sm border border-[#E7E4DC] bg-[#FAF9F6] text-[#0F3D2E] flex items-center justify-center shrink-0">
                          <MapPin className="w-4 h-4" />
                        </span>
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-[#171916] truncate">
                            <HighlightedText text={item.label} query={value} />
                          </div>
                          <div className="text-xs text-[#64615A] truncate">
                            {item.scope} · <HighlightedText text={item.sublabel} query={value} />
                          </div>
                        </div>
                      </div>

                      {item.listingCount > 0 && (
                        <span className="text-xs font-mono text-[#64615A] tabular-nums shrink-0">
                          {item.listingCount} {item.listingCount === 1 ? 'listing' : 'listings'}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Projects & Properties Group */}
            {propertySuggestions.length > 0 && (
              <div className="py-1.5">
                <div className="px-4 py-1.5 flex items-center justify-between text-[11px] font-medium text-[#9A7B4F] bg-[#FAF9F6]/70 border-b border-[#F2EFE8]">
                  <span className="flex items-center gap-2">
                    <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{hasTypedQuery ? 'Matching Projects & Estates' : 'Featured Verified Estates'}</span>
                  </span>
                  <span className="text-[#8A857C] font-normal">Direct view</span>
                </div>

                {propertySuggestions.map((item) => {
                  const flatIndex = flattened.findIndex((f) => f.id === item.id);
                  const isActive = flatIndex === activeIndex;
                  return (
                    <button
                      key={item.id}
                      id={`${resolvedInputId}-opt-${item.id}`}
                      type="button"
                      role="option"
                      aria-selected={isActive}
                      onMouseDown={(e) => e.preventDefault()}
                      onMouseEnter={() => setActiveIndex(flatIndex)}
                      onClick={() => handleSelectItem(item)}
                      className={`w-full px-4 py-2.5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                        isActive ? 'bg-[#F4F1EA]' : 'hover:bg-[#FAF9F6]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-8 h-8 rounded-sm border border-[#E7E4DC] bg-[#FAF9F6] text-[#9A7B4F] flex items-center justify-center shrink-0">
                          <Building2 className="w-4 h-4" />
                        </span>
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-[#171916] truncate">
                            <HighlightedText text={item.title} query={value} />
                          </div>
                          <div className="text-xs text-[#64615A] truncate flex items-center gap-1.5">
                            <span>
                              <HighlightedText text={item.subtitle} query={value} />
                            </span>
                            <span aria-hidden="true" className="text-[#C8C2B6]">·</span>
                            <span className="font-mono text-[11px] text-[#7A756B]">
                              <HighlightedText text={item.propertyCode} query={value} />
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs font-mono font-medium text-[#0F3D2E] tabular-nums">
                          {item.priceLabel}
                        </span>
                        <ArrowUpRight className="w-3.5 h-3.5 text-[#9A7B4F]" aria-hidden="true" />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Free-text Search Fallback */}
            {hasTypedQuery && (() => {
              const fallbackIndex = flattened.findIndex((f) => f.kind === 'query');
              const isActive = fallbackIndex === activeIndex;
              return (
                <button
                  id={`${resolvedInputId}-opt-query-fallback`}
                  type="button"
                  role="option"
                  aria-selected={isActive}
                  onMouseDown={(e) => e.preventDefault()}
                  onMouseEnter={() => setActiveIndex(fallbackIndex)}
                  onClick={() => onSubmitQuery(value.trim())}
                  className={`w-full px-4 py-3 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                    isActive ? 'bg-[#F4F1EA]' : 'bg-[#FAF9F6] hover:bg-[#F4F1EA]'
                  }`}
                >
                  <span className="flex items-center gap-2.5 text-xs sm:text-sm text-[#171916] min-w-0">
                    <Search className="w-4 h-4 text-[#0F3D2E] shrink-0" aria-hidden="true" />
                    <span className="truncate">
                      Search all verified listings for{' '}
                      <span className="font-medium text-[#0F3D2E]">“{value.trim()}”</span>
                    </span>
                  </span>
                  <span className="text-[11px] text-[#64615A] whitespace-nowrap shrink-0">
                    Press Enter ↵
                  </span>
                </button>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
}
