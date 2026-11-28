import {
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  useAdvancedMarkerRef,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { Crosshair, ExternalLink, MapPin, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { PublicProperty } from '../shared/types';

const MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;

interface LocationMapOverlayProps {
  property: PublicProperty;
  center: google.maps.LatLngLiteral;
  recenterTick: number;
  infoOpen: boolean;
  onToggleInfo: (open: boolean) => void;
}

function LocationMapOverlay({
  property,
  center,
  recenterTick,
  infoOpen,
  onToggleInfo,
}: LocationMapOverlayProps) {
  const map = useMap();
  const mapsLib = useMapsLibrary('maps');
  const [markerRef, marker] = useAdvancedMarkerRef();

  const isApproximate = property.publicLocationPrecision === 'approximate';

  // Keep map centered smoothly when switching properties or pressing Recenter
  useEffect(() => {
    if (!map) return;
    map.panTo(center);
    map.setZoom(isApproximate ? 14 : 15);
  }, [map, center.lat, center.lng, isApproximate, recenterTick]);

  // Render an owner-privacy zone circle when location precision is approximate
  useEffect(() => {
    if (!map || !mapsLib || !isApproximate) return;

    const circle = new mapsLib.Circle({
      map,
      center,
      radius: 650,
      strokeColor: '#0F3D2E',
      strokeOpacity: 0.75,
      strokeWeight: 1.75,
      fillColor: '#0F3D2E',
      fillOpacity: 0.14,
      clickable: false,
    });

    return () => {
      circle.setMap(null);
    };
  }, [map, mapsLib, center.lat, center.lng, isApproximate]);

  const googleMapsExternalUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${center.lat},${center.lng}`
  )}`;

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={center}
        title={`${property.locality}, ${property.city}`}
        onClick={() => onToggleInfo(!infoOpen)}
      >
        {isApproximate ? (
          <div className="flex flex-col items-center select-none cursor-pointer">
            <div className="px-3 py-1.5 rounded-sm bg-[#141513]/92 border border-[#C7A977]/70 text-[#FAF9F6] text-xs font-medium shadow-lg whitespace-nowrap">
              {property.locality} · Approx. Zone
            </div>
            <div className="w-2.5 h-2.5 rounded-full bg-[#0F3D2E] border-2 border-[#FAF9F6] shadow mt-1" />
          </div>
        ) : (
          <div className="flex flex-col items-center select-none cursor-pointer">
            <div className="px-3 py-1.5 rounded-sm bg-[#0F3D2E] border border-[#C7A977] text-[#FAF9F6] text-xs font-medium shadow-lg whitespace-nowrap flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#E7D7BA] shrink-0" />
              <span>{property.locality}</span>
            </div>
            <div className="w-2.5 h-2.5 rotate-45 -mt-1.5 bg-[#0F3D2E] border-r border-b border-[#C7A977]" />
          </div>
        )}
      </AdvancedMarker>

      {infoOpen && marker && (
        <InfoWindow
          anchor={marker}
          maxWidth={270}
          onCloseClick={() => onToggleInfo(false)}
        >
          <div className="p-1 space-y-1.5 text-left">
            <div className="text-[11px] font-mono text-[#9A7B4F]">{property.propertyCode}</div>
            <div className="font-display text-base font-medium text-[#171916] leading-snug">
              {property.title}
            </div>
            <div className="text-xs text-[#524F48]">
              {isApproximate
                ? `${property.locality}, ${property.city}, ${property.state} (Approximate zone)`
                : property.publicAddressLabel}
            </div>
            <a
              href={googleMapsExternalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 pt-1 text-xs font-medium text-[#0F3D2E] hover:underline"
            >
              <span>Open in Google Maps</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

interface PropertyLocationMapProps {
  property: PublicProperty;
}

export function PropertyLocationMap({ property }: PropertyLocationMapProps) {
  const [mapType, setMapType] = useState<'roadmap' | 'hybrid'>('roadmap');
  const [recenterTick, setRecenterTick] = useState(0);
  const [infoOpen, setInfoOpen] = useState(false);

  const hasValidCoords =
    Number.isFinite(property.latitude) && Number.isFinite(property.longitude);

  const center: google.maps.LatLngLiteral = hasValidCoords
    ? { lat: property.latitude, lng: property.longitude }
    : { lat: 30.3165, lng: 78.0322 };

  const isApproximate = property.publicLocationPrecision === 'approximate';
  const externalMapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${center.lat},${center.lng}`
  )}`;

  useEffect(() => {
    setInfoOpen(false);
  }, [property.id]);

  return (
    <section
      aria-labelledby="location-context-heading"
      className="border-t border-[#E7E4DC] pt-8 space-y-4"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2.5 text-xs text-[#64615A]">
            <span className="w-8 h-px bg-[#9A7B4F]" aria-hidden="true" />
            <span className="font-medium text-[#9A7B4F]">
              {isApproximate ? 'Approximate Zone' : 'Verified Pin'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {center.lat.toFixed(4)}°N, {center.lng.toFixed(4)}°E
            </span>
          </div>
          <h2
            id="location-context-heading"
            className="font-display text-2xl sm:text-3xl font-medium text-[#171916] leading-tight"
          >
            Location Context
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Map layer"
            className="inline-flex rounded-sm border border-[#DED9CE] bg-[#F4F1EA] p-0.5"
          >
            <button
              type="button"
              onClick={() => setMapType('roadmap')}
              aria-pressed={mapType === 'roadmap'}
              className={`min-h-[34px] px-3 py-1 rounded-sm text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                mapType === 'roadmap'
                  ? 'bg-[#141513] text-[#FAF9F6]'
                  : 'text-[#64615A] hover:text-[#171916]'
              }`}
            >
              Map
            </button>
            <button
              type="button"
              onClick={() => setMapType('hybrid')}
              aria-pressed={mapType === 'hybrid'}
              className={`min-h-[34px] px-3 py-1 rounded-sm text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                mapType === 'hybrid'
                  ? 'bg-[#0F3D2E] text-white'
                  : 'text-[#64615A] hover:text-[#171916]'
              }`}
            >
              Satellite
            </button>
          </div>

          <button
            type="button"
            onClick={() => setRecenterTick((t) => t + 1)}
            className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-sm border border-[#DED9CE] bg-white hover:bg-[#FAF9F6] text-xs font-medium text-[#3F3D37] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Crosshair className="w-3.5 h-3.5 text-[#0F3D2E]" />
            <span>Recenter</span>
          </button>

          <a
            href={externalMapUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-sm border border-[#DED9CE] bg-white hover:border-[#9A7B4F] text-xs font-medium text-[#0F3D2E] transition-colors whitespace-nowrap"
          >
            <span>Google Maps</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* Interactive Google Map Card */}
      <div className="rounded-md border border-[#E7E4DC] bg-white overflow-hidden">
        {MAPS_API_KEY ? (
          <div className="relative w-full h-[320px] sm:h-[380px] bg-[#F4F1EA]">
            <APIProvider
              apiKey={MAPS_API_KEY}
              libraries={['marker', 'maps']}
              language="en"
              region="IN"
            >
              <GoogleMap
                className="w-full h-full"
                mapId="DEMO_MAP_ID"
                defaultCenter={center}
                defaultZoom={isApproximate ? 14 : 15}
                mapTypeId={mapType}
                gestureHandling="cooperative"
                mapTypeControl={false}
                streetViewControl={true}
                fullscreenControl={true}
                zoomControl={true}
                internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                onClick={() => setInfoOpen(false)}
              >
                <LocationMapOverlay
                  property={property}
                  center={center}
                  recenterTick={recenterTick}
                  infoOpen={infoOpen}
                  onToggleInfo={setInfoOpen}
                />
              </GoogleMap>
            </APIProvider>
          </div>
        ) : (
          <div className="p-8 bg-[#F4F1EA]/70 text-center space-y-2">
            <MapPin className="w-6 h-6 text-[#9A7B4F] mx-auto" />
            <div className="text-sm font-medium text-[#171916]">
              Interactive Google Map is initializing
            </div>
            <p className="text-xs text-[#64615A] max-w-md mx-auto">
              Ensure the Google Maps API key is active in your environment or open this location directly on Google Maps.
            </p>
          </div>
        )}

        {/* Privacy & Address Footer Strip */}
        <div className="px-5 py-4 border-t border-[#E7E4DC] bg-[#FAF9F6] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="text-sm font-medium text-[#171916]">
              {property.locality}, {property.city}, {property.state}
              {property.pincode ? ` — ${property.pincode}` : ''}
            </div>
            <p className="text-xs text-[#64615A] leading-relaxed">
              {isApproximate
                ? 'Exact street address and parcel boundaries are role-restricted to protect owner privacy and are shared after verified buyer enquiry.'
                : `Address verified: ${property.publicAddressLabel}`}
            </p>
          </div>

          <div className="inline-flex items-center gap-1.5 text-xs text-[#0F3D2E] font-medium whitespace-nowrap shrink-0">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>{isApproximate ? 'Privacy Radius Shown' : 'Verified Location'}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
