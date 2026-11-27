import {
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  useAdvancedMarkerRef,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  ArrowRight,
  Bookmark,
  Building2,
  Check,
  Crosshair,
  MapPin,
  Scale,
} from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { formatINR } from '../shared/formatters';
import type { PublicProperty } from '../shared/types';

const MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;

const DEFAULT_CENTER: google.maps.LatLngLiteral = { lat: 29.45, lng: 77.65 };
const DEFAULT_ZOOM = 7;

const MARKET_CENTERS: Record<string, { center: google.maps.LatLngLiteral; zoom: number }> = {
  Uttarakhand: { center: { lat: 30.25, lng: 78.15 }, zoom: 10 },
  'Delhi NCR': { center: { lat: 28.5, lng: 77.22 }, zoom: 10 },
};

const CITY_CENTERS: Record<string, { center: google.maps.LatLngLiteral; zoom: number }> = {
  Dehradun: { center: { lat: 30.365, lng: 78.085 }, zoom: 12 },
  Rishikesh: { center: { lat: 30.1324, lng: 78.3212 }, zoom: 12 },
  Haridwar: { center: { lat: 29.9612, lng: 78.0819 }, zoom: 12 },
  Mussoorie: { center: { lat: 30.4598, lng: 78.0981 }, zoom: 13 },
  Delhi: { center: { lat: 28.5603, lng: 77.1612 }, zoom: 12 },
  Gurugram: { center: { lat: 28.45, lng: 77.04 }, zoom: 12 },
  Noida: { center: { lat: 28.4986, lng: 77.4018 }, zoom: 12 },
  'Greater Noida': { center: { lat: 28.4312, lng: 77.4824 }, zoom: 12 },
  Ghaziabad: { center: { lat: 28.6692, lng: 77.4538 }, zoom: 12 },
  Faridabad: { center: { lat: 28.4089, lng: 77.3178 }, zoom: 12 },
};

const Z_INDEX_HOVER = 999;
const Z_INDEX_SELECTED = 1000;

interface PropertySearchMapProps {
  properties: PublicProperty[];
  marketFilter: string;
  cityFilter: string;
  onSelectProperty: (slug: string) => void;
  compareIds: Set<string>;
  compareFull: boolean;
  onToggleCompare: (property: PublicProperty) => void;
  savedIds: Set<string>;
  onToggleSave: (propertyId: string) => void;
  onSwitchToGrid: () => void;
}

interface AdvancedMarkerWithRefProps {
  property: PublicProperty;
  zIndex: number;
  isSelected: boolean;
  isHovered: boolean;
  isCompared: boolean;
  onMarkerMount: (id: string, marker: google.maps.marker.AdvancedMarkerElement | null) => void;
  onMarkerClick: (property: PublicProperty, marker: google.maps.marker.AdvancedMarkerElement) => void;
  onMouseEnter: (id: string) => void;
  onMouseLeave: () => void;
}

function PropertyAdvancedMarker({
  property,
  zIndex,
  isSelected,
  isHovered,
  isCompared,
  onMarkerMount,
  onMarkerClick,
  onMouseEnter,
  onMouseLeave,
}: AdvancedMarkerWithRefProps) {
  const [markerRef, marker] = useAdvancedMarkerRef();

  useEffect(() => {
    onMarkerMount(property.id, marker);
    return () => onMarkerMount(property.id, null);
  }, [property.id, marker, onMarkerMount]);

  const active = isSelected || isHovered;
  const priceLabel = property.priceOnRequest
    ? 'On Request'
    : formatINR(property.priceAmount, false);

  return (
    <AdvancedMarker
      ref={markerRef}
      position={{ lat: property.latitude, lng: property.longitude }}
      zIndex={zIndex}
      title={`${property.title} — ${priceLabel}`}
      onClick={() => {
        if (marker) {
          onMarkerClick(property, marker);
        }
      }}
    >
      <div
        onMouseEnter={() => onMouseEnter(property.id)}
        onMouseLeave={onMouseLeave}
        className="relative flex flex-col items-center select-none cursor-pointer"
      >
        <div
          className={`px-2.5 py-1 rounded-md border text-xs font-mono font-semibold tabular-nums whitespace-nowrap shadow-md transition-transform ${
            active
              ? 'bg-[#0F4C3A] text-white border-[#0B3B2D] scale-105'
              : isCompared
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-900 border-slate-300 hover:border-[#0F4C3A]'
          }`}
        >
          {priceLabel}
          {!property.priceOnRequest && property.transactionType !== 'buy' ? '/m' : ''}
        </div>
        <div
          className={`w-2 h-2 rotate-45 -mt-1 border-r border-b ${
            active
              ? 'bg-[#0F4C3A] border-[#0B3B2D]'
              : isCompared
                ? 'bg-slate-900 border-slate-900'
                : 'bg-white border-slate-300'
          }`}
        />
      </div>
    </AdvancedMarker>
  );
}

function MapViewportController({
  properties,
  marketFilter,
  cityFilter,
  recenterTick,
  focusedProperty,
}: {
  properties: PublicProperty[];
  marketFilter: string;
  cityFilter: string;
  recenterTick: number;
  focusedProperty: PublicProperty | null;
}) {
  const map = useMap();
  const coreLib = useMapsLibrary('core');

  // Auto-fit bounds whenever filtered properties, location filters, or recenter trigger change
  useEffect(() => {
    if (!map || !coreLib) return;

    const validProps = properties.filter(
      (p) => Number.isFinite(p.latitude) && Number.isFinite(p.longitude)
    );

    if (validProps.length === 1) {
      map.panTo({ lat: validProps[0].latitude, lng: validProps[0].longitude });
      map.setZoom(14);
      return;
    }

    if (validProps.length > 1) {
      const bounds = new coreLib.LatLngBounds();
      validProps.forEach((p) => {
        bounds.extend({ lat: p.latitude, lng: p.longitude });
      });
      map.fitBounds(bounds, { top: 64, right: 48, bottom: 56, left: 48 });

      const listener = map.addListener('idle', () => {
        const currentZoom = map.getZoom();
        if (currentZoom !== undefined && currentZoom > 15) {
          map.setZoom(15);
        }
        listener.remove();
      });
      return () => listener.remove();
    }

    // No properties matched — center on selected city or market fallback
    if (cityFilter !== 'all' && CITY_CENTERS[cityFilter]) {
      map.panTo(CITY_CENTERS[cityFilter].center);
      map.setZoom(CITY_CENTERS[cityFilter].zoom);
    } else if (marketFilter !== 'all' && MARKET_CENTERS[marketFilter]) {
      map.panTo(MARKET_CENTERS[marketFilter].center);
      map.setZoom(MARKET_CENTERS[marketFilter].zoom);
    } else {
      map.panTo(DEFAULT_CENTER);
      map.setZoom(DEFAULT_ZOOM);
    }
  }, [map, coreLib, properties, marketFilter, cityFilter, recenterTick]);

  // Pan smoothly to a property when selected from the synced list below the map
  useEffect(() => {
    if (!map || !focusedProperty) return;
    map.panTo({ lat: focusedProperty.latitude, lng: focusedProperty.longitude });
    const currentZoom = map.getZoom();
    if (currentZoom !== undefined && currentZoom < 12) {
      map.setZoom(13);
    }
  }, [map, focusedProperty]);

  return null;
}

export function PropertySearchMap({
  properties,
  marketFilter,
  cityFilter,
  onSelectProperty,
  compareIds,
  compareFull,
  onToggleCompare,
  savedIds,
  onToggleSave,
  onSwitchToGrid,
}: PropertySearchMapProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedMarker, setSelectedMarker] =
    useState<google.maps.marker.AdvancedMarkerElement | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [recenterTick, setRecenterTick] = useState(0);
  const [focusedFromList, setFocusedFromList] = useState<PublicProperty | null>(null);

  // Dictionary of mounted AdvancedMarker instances (plain Record avoids shadowing global Map)
  const markerInstancesRef = useRef<
    Record<string, google.maps.marker.AdvancedMarkerElement | null>
  >({});

  const sortedProperties = useMemo(() => {
    return [...properties]
      .filter((p) => Number.isFinite(p.latitude) && Number.isFinite(p.longitude))
      .sort((a, b) => b.latitude - a.latitude);
  }, [properties]);

  const selectedProperty = useMemo(
    () => sortedProperties.find((p) => p.id === selectedId) || null,
    [sortedProperties, selectedId]
  );

  // Clear selection if filtered out
  useEffect(() => {
    if (selectedId && !sortedProperties.some((p) => p.id === selectedId)) {
      setSelectedId(null);
      setSelectedMarker(null);
    }
  }, [sortedProperties, selectedId]);

  const handleMarkerMount = useCallback(
    (id: string, marker: google.maps.marker.AdvancedMarkerElement | null) => {
      if (marker) {
        markerInstancesRef.current[id] = marker;
      } else {
        delete markerInstancesRef.current[id];
      }
    },
    []
  );

  const handleMarkerClick = useCallback(
    (property: PublicProperty, marker: google.maps.marker.AdvancedMarkerElement) => {
      setSelectedId(property.id);
      setSelectedMarker(marker);
      setFocusedFromList(null);
    },
    []
  );

  const handleSelectFromList = useCallback((property: PublicProperty) => {
    setSelectedId(property.id);
    const marker = markerInstancesRef.current[property.id] || null;
    setSelectedMarker(marker);
    setFocusedFromList(property);
  }, []);

  const locationScopeLabel = useMemo(() => {
    if (cityFilter !== 'all' && marketFilter !== 'all') {
      return `${cityFilter}, ${marketFilter}`;
    }
    if (cityFilter !== 'all') return cityFilter;
    if (marketFilter !== 'all') return marketFilter;
    return 'Uttarakhand & Delhi NCR';
  }, [cityFilter, marketFilter]);

  if (!MAPS_API_KEY) {
    return (
      <div className="border border-slate-200 rounded-xl p-8 bg-slate-50 text-center space-y-3">
        <MapPin className="w-8 h-8 text-slate-400 mx-auto" />
        <h2 className="font-display text-lg font-semibold text-slate-900">
          Map view is unavailable
        </h2>
        <p className="text-sm text-slate-600 max-w-md mx-auto">
          The Google Maps API key is not configured for this environment. You can continue exploring all filtered listings in grid view.
        </p>
        <button
          type="button"
          onClick={onSwitchToGrid}
          className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[#0F4C3A] text-white text-sm font-medium hover:bg-[#0B3B2D] cursor-pointer"
        >
          Switch to Grid View
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Map Header Bar */}
      <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
        <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-600">
            <span className="font-medium text-slate-900">{locationScopeLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {sortedProperties.length}{' '}
              {sortedProperties.length === 1 ? 'property' : 'properties'} plotted
            </span>
            <span aria-hidden="true" className="hidden sm:inline">
              ·
            </span>
            <span className="hidden sm:inline text-slate-500">
              Select any price marker to inspect listing details
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              setFocusedFromList(null);
              setRecenterTick((t) => t + 1);
            }}
            className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            <Crosshair className="w-3.5 h-3.5 text-[#0F4C3A]" />
            <span>Fit Markers</span>
          </button>
        </div>

        {/* Explicit height container prevents Google Maps 0x0 height collapse */}
        <div className="relative w-full h-[400px] sm:h-[480px] lg:h-[540px] bg-slate-100">
          <APIProvider
            apiKey={MAPS_API_KEY}
            libraries={['marker']}
            language="en"
            region="IN"
          >
            <GoogleMap
              className="w-full h-full"
              mapId="DEMO_MAP_ID"
              defaultCenter={DEFAULT_CENTER}
              defaultZoom={DEFAULT_ZOOM}
              gestureHandling="greedy"
              mapTypeControl={false}
              streetViewControl={false}
              fullscreenControl={true}
              zoomControl={true}
              internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
              onClick={() => {
                setSelectedId(null);
                setSelectedMarker(null);
              }}
            >
              <MapViewportController
                properties={sortedProperties}
                marketFilter={marketFilter}
                cityFilter={cityFilter}
                recenterTick={recenterTick}
                focusedProperty={focusedFromList}
              />

              {sortedProperties.map((prop, index) => {
                let zIndex = index + 1;
                if (hoveredId === prop.id) zIndex = Z_INDEX_HOVER;
                if (selectedId === prop.id) zIndex = Z_INDEX_SELECTED;

                return (
                  <PropertyAdvancedMarker
                    key={prop.id}
                    property={prop}
                    zIndex={zIndex}
                    isSelected={selectedId === prop.id}
                    isHovered={hoveredId === prop.id}
                    isCompared={compareIds.has(prop.id)}
                    onMarkerMount={handleMarkerMount}
                    onMarkerClick={handleMarkerClick}
                    onMouseEnter={setHoveredId}
                    onMouseLeave={() => setHoveredId(null)}
                  />
                );
              })}

              {selectedProperty && selectedMarker && (
                <InfoWindow
                  anchor={selectedMarker}
                  maxWidth={300}
                  onCloseClick={() => {
                    setSelectedId(null);
                    setSelectedMarker(null);
                  }}
                >
                  <div className="w-[260px] sm:w-[272px] p-1 text-left space-y-2.5">
                    <div className="aspect-16/10 w-full rounded-md overflow-hidden bg-slate-100 border border-slate-200">
                      {selectedProperty.media[0] ? (
                        <img
                          src={selectedProperty.media[0].url}
                          alt={selectedProperty.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-slate-400">
                          <Building2 className="w-6 h-6" />
                        </div>
                      )}
                    </div>

                    <div className="space-y-1">
                      <div className="text-[11px] text-slate-500">
                        <span className="font-medium text-[#0F4C3A]">
                          {selectedProperty.category}
                        </span>
                        {' · '}
                        <span>{selectedProperty.sourceLabel}</span>
                      </div>

                      <h3 className="font-display text-sm font-semibold text-slate-900 leading-snug">
                        {selectedProperty.title}
                      </h3>

                      <div className="text-xs text-slate-600">
                        {selectedProperty.locality}, {selectedProperty.city}
                      </div>

                      {selectedProperty.publicLocationPrecision === 'approximate' && (
                        <div className="text-[11px] text-slate-500">
                          Approximate zone shown for owner privacy
                        </div>
                      )}
                    </div>

                    <div className="pt-2 border-t border-slate-100">
                      <div className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                        {formatINR(
                          selectedProperty.priceAmount,
                          selectedProperty.priceOnRequest
                        )}
                        {!selectedProperty.priceOnRequest &&
                          selectedProperty.transactionType !== 'buy' && (
                            <span className="text-xs font-sans font-normal text-slate-500">
                              {' '}
                              / mo
                            </span>
                          )}
                      </div>
                      <div className="text-[11px] text-slate-500 tabular-nums mt-0.5">
                        {selectedProperty.bedrooms ? `${selectedProperty.bedrooms} BHK · ` : ''}
                        {selectedProperty.areaValue.toLocaleString('en-IN')}{' '}
                        {selectedProperty.areaUnit} · {selectedProperty.possessionStatus}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onToggleCompare(selectedProperty)}
                          disabled={compareFull && !compareIds.has(selectedProperty.id)}
                          className={`inline-flex items-center justify-center gap-1 min-h-[36px] px-2.5 py-1 rounded-md text-xs font-medium border transition-colors whitespace-nowrap ${
                            compareIds.has(selectedProperty.id)
                              ? 'bg-[#0F4C3A] border-[#0F4C3A] text-white cursor-pointer'
                              : compareFull
                                ? 'bg-slate-50 border-slate-200 text-slate-400 cursor-not-allowed'
                                : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50 cursor-pointer'
                          }`}
                        >
                          {compareIds.has(selectedProperty.id) ? (
                            <Check className="w-3.5 h-3.5" />
                          ) : (
                            <Scale className="w-3.5 h-3.5" />
                          )}
                          <span>
                            {compareIds.has(selectedProperty.id) ? 'In Compare' : 'Compare'}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onToggleSave(selectedProperty.id)}
                          aria-label={savedIds.has(selectedProperty.id) ? 'Remove from shortlist' : 'Save to shortlist'}
                          className={`inline-flex items-center justify-center min-h-[36px] w-9 rounded-md border transition-colors cursor-pointer ${
                            savedIds.has(selectedProperty.id)
                              ? 'bg-emerald-50 border-[#0F4C3A] text-[#0F4C3A]'
                              : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <Bookmark
                            className={`w-3.5 h-3.5 ${
                              savedIds.has(selectedProperty.id) ? 'fill-[#0F4C3A]' : ''
                            }`}
                          />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => onSelectProperty(selectedProperty.slug)}
                        className="inline-flex items-center gap-1 min-h-[36px] px-3 py-1 rounded-md bg-[#0F4C3A] hover:bg-[#0B3B2D] text-white text-xs font-medium transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <span>View Details</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </InfoWindow>
              )}
            </GoogleMap>
          </APIProvider>
        </div>
      </div>

      {/* Synchronized Listing Strip Below Map */}
      {sortedProperties.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Filtered Properties on Map ({sortedProperties.length})
            </h2>
            <span className="text-xs text-slate-500">
              Tap a listing to center its marker
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {sortedProperties.map((prop) => {
              const isSelected = selectedId === prop.id;
              const isCompared = compareIds.has(prop.id);
              const cover = prop.media.find((m) => m.isCover) || prop.media[0];

              return (
                <div
                  key={prop.id}
                  onMouseEnter={() => setHoveredId(prop.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  className={`rounded-xl border bg-white p-3.5 flex gap-3.5 transition-colors ${
                    isSelected
                      ? 'border-[#0F4C3A] ring-1 ring-[#0F4C3A]/15 bg-emerald-50/20'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleSelectFromList(prop)}
                    className="w-20 h-20 sm:w-24 sm:h-24 rounded-lg overflow-hidden bg-slate-100 shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F4C3A]"
                  >
                    {cover ? (
                      <img
                        src={cover.url}
                        alt={prop.title}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-400">
                        <Building2 className="w-5 h-5" />
                      </div>
                    )}
                  </button>

                  <div className="min-w-0 flex-1 flex flex-col justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => handleSelectFromList(prop)}
                      className="text-left cursor-pointer space-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F4C3A]"
                    >
                      <div className="text-[11px] text-slate-500 truncate">
                        <span className="font-medium text-[#0F4C3A]">{prop.category}</span>
                        {' · '}
                        <span>
                          {prop.locality}, {prop.city}
                        </span>
                      </div>
                      <div className="font-display text-sm font-semibold text-slate-900 truncate">
                        {prop.title}
                      </div>
                      <div className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                        {formatINR(prop.priceAmount, prop.priceOnRequest)}
                        {!prop.priceOnRequest && prop.transactionType !== 'buy' ? ' / mo' : ''}
                        <span className="font-sans font-normal text-slate-500">
                          {' · '}
                          {prop.areaValue.toLocaleString('en-IN')} {prop.areaUnit}
                        </span>
                      </div>
                    </button>

                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onToggleCompare(prop)}
                          disabled={compareFull && !isCompared}
                          className={`inline-flex items-center gap-1 min-h-[36px] px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                            isCompared
                              ? 'bg-[#0F4C3A] border-[#0F4C3A] text-white cursor-pointer'
                              : compareFull
                                ? 'bg-slate-50 border-slate-200 text-slate-400 cursor-not-allowed'
                                : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50 cursor-pointer'
                          }`}
                        >
                          {isCompared ? (
                            <Check className="w-3.5 h-3.5" />
                          ) : (
                            <Scale className="w-3.5 h-3.5" />
                          )}
                          <span>{isCompared ? 'In Compare' : 'Compare'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onToggleSave(prop.id)}
                          aria-pressed={savedIds.has(prop.id)}
                          className={`inline-flex items-center gap-1 min-h-[36px] px-2.5 py-1 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                            savedIds.has(prop.id)
                              ? 'bg-emerald-50 border-[#0F4C3A] text-[#0F4C3A]'
                              : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <Bookmark
                            className={`w-3.5 h-3.5 ${
                              savedIds.has(prop.id) ? 'fill-[#0F4C3A]' : ''
                            }`}
                          />
                          <span>{savedIds.has(prop.id) ? 'Saved' : 'Save'}</span>
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => onSelectProperty(prop.slug)}
                        className="inline-flex items-center gap-1 min-h-[36px] px-2 text-xs font-medium text-[#0F4C3A] hover:underline whitespace-nowrap cursor-pointer"
                      >
                        <span>View Details</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
