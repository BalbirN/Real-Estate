import {
  ArrowRight,
  Bookmark,
  Building2,
  Check,
  Compass,
  Layers,
  MapPin,
  Maximize2,
  Orbit,
  Scale,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { formatINR } from '../shared/formatters';
import type { PublicProperty } from '../shared/types';
import { VirtualTour360Viewer } from './VirtualTour360Viewer';

export type QuickViewMediaTab = 'photos' | 'floorplan' | 'tour360';

interface PropertyQuickViewModalProps {
  property: PublicProperty;
  initialTab?: QuickViewMediaTab;
  isCompared: boolean;
  compareDisabled: boolean;
  onToggleCompare: (property: PublicProperty) => void;
  isSaved: boolean;
  onToggleSave: (propertyId: string) => void;
  onClose: () => void;
  onViewDetails: (slug: string) => void;
}

function getFloorPlanZones(property: PublicProperty): {
  title: string;
  subtitle: string;
  zones: { label: string; spec: string }[];
  schematicType: 'villa' | 'apartment' | 'land' | 'commercial';
} {
  const areaText = `${property.areaValue.toLocaleString('en-IN')} ${property.areaUnit}`;
  const beds = property.bedrooms ?? 3;
  const baths = property.bathrooms ?? Math.max(2, beds);

  if (property.category === 'Land / Plots') {
    return {
      title: 'Parcel & Contour Plan',
      subtitle: `${areaText} · ${property.landUseStatus || 'Verified Land Parcel'}`,
      schematicType: 'land',
      zones: [
        { label: 'Total Parcel Area', spec: areaText },
        { label: 'Land Classification', spec: property.landUseStatus || 'Residential / Freehold' },
        { label: 'Approach Road', spec: 'Dedicated Paved Access' },
        { label: 'Setback & Orientation', spec: 'South-East Valley Aspect' },
      ],
    };
  }

  if (property.category === 'Commercial' || property.category === 'Investment') {
    return {
      title: 'Commercial Floorplate Plan',
      subtitle: `${areaText} · ${property.subtype}`,
      schematicType: 'commercial',
      zones: [
        { label: 'Super Built-Up Area', spec: areaText },
        { label: 'Level', spec: property.floorNo !== undefined ? `Floor ${property.floorNo} of ${property.totalFloors || '—'}` : 'Ground / Boulevard Level' },
        { label: 'Core Layout', spec: 'Column-Free Flexible Grid' },
        { label: 'Fit-Out Condition', spec: property.furnishing },
      ],
    };
  }

  if (property.category === 'Villa / Lifestyle' || property.category === 'Hospitality') {
    return {
      title: 'Architectural Estate Plan',
      subtitle: `${beds} Bedroom Estate · ${areaText}`,
      schematicType: 'villa',
      zones: [
        { label: 'Master & Guest Suites', spec: `${beds} Suites · ${baths} Baths` },
        { label: 'Living & Dining Pavilion', spec: 'Double-Height Glass Lounge' },
        { label: 'Outdoor Deck & Grounds', spec: 'Terraced Lawn & Viewing Veranda' },
        { label: 'Built-Up Footprint', spec: areaText },
      ],
    };
  }

  return {
    title: `${beds} BHK Residence Floor Plan`,
    subtitle: `${areaText} · ${property.subtype}`,
    schematicType: 'apartment',
    zones: [
      { label: 'Bedrooms & Baths', spec: `${beds} Bedrooms · ${baths} Bathrooms` },
      { label: 'Living & Balcony', spec: 'Corner Living + Deep Wrap Deck' },
      { label: 'Floor Elevation', spec: property.floorNo !== undefined ? `Level ${property.floorNo} of ${property.totalFloors || '—'}` : property.possessionStatus },
      { label: 'Interior Specification', spec: property.furnishing },
    ],
  };
}

function ArchitecturalSchematic({
  property,
  type,
}: {
  property: PublicProperty;
  type: 'villa' | 'apartment' | 'land' | 'commercial';
}) {
  const areaLabel = `${property.areaValue.toLocaleString('en-IN')} ${property.areaUnit}`;
  const beds = property.bedrooms ?? 3;

  return (
    <div className="relative w-full h-full bg-[#F4F1EA] flex flex-col justify-between p-5 sm:p-6 select-none overflow-hidden">
      {/* Subtle architectural drafting grid */}
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-45"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(154,123,79,0.16) 1px, transparent 1px), linear-gradient(to bottom, rgba(154,123,79,0.16) 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }}
      />

      {/* Top Blueprint Header */}
      <div className="relative z-10 flex items-center justify-between gap-2 text-[10px] font-mono uppercase tracking-[0.14em] text-[#64615A]">
        <span>DWG · {property.propertyCode}</span>
        <span className="inline-flex items-center gap-1 text-[#9A7B4F]">
          <Compass className="w-3.5 h-3.5" />
          <span>N ↑</span>
        </span>
      </div>

      {/* Crisp Vector Floor Plan Schematic */}
      <div className="relative z-10 flex-1 flex items-center justify-center my-3">
        {type === 'land' ? (
          <svg
            viewBox="0 0 360 220"
            className="w-full max-w-[340px] h-auto"
            role="img"
            aria-label={`Indicative parcel boundary plan for ${property.title}`}
          >
            {/* Contour lines */}
            <path d="M18 42 Q 110 22, 195 45 T 342 36" fill="none" stroke="#C7A977" strokeWidth="1" strokeDasharray="4 4" />
            <path d="M18 92 Q 125 70, 210 98 T 342 84" fill="none" stroke="#C7A977" strokeWidth="1" strokeDasharray="4 4" />
            <path d="M18 148 Q 130 128, 220 156 T 342 140" fill="none" stroke="#C7A977" strokeWidth="1" strokeDasharray="4 4" />
            {/* Main parcel boundary */}
            <polygon
              points="64,34 294,48 312,168 52,182"
              fill="#0F3D2E"
              fillOpacity="0.08"
              stroke="#0F3D2E"
              strokeWidth="2"
            />
            {/* Buildable footprint */}
            <rect
              x="108"
              y="66"
              width="142"
              height="74"
              fill="#FAF9F6"
              stroke="#9A7B4F"
              strokeWidth="1.5"
              strokeDasharray="5 3"
            />
            <text x="179" y="98" textAnchor="middle" fill="#171916" fontSize="11" fontFamily="monospace" fontWeight="600">
              BUILDABLE ENVELOPE
            </text>
            <text x="179" y="116" textAnchor="middle" fill="#64615A" fontSize="10" fontFamily="monospace">
              {areaLabel}
            </text>
            {/* Approach road */}
            <line x1="28" y1="202" x2="332" y2="192" stroke="#171916" strokeWidth="1.5" />
            <text x="180" y="213" textAnchor="middle" fill="#64615A" fontSize="9" fontFamily="monospace">
              APPROACH ROAD · CLEAR DEMARCATION
            </text>
          </svg>
        ) : type === 'commercial' ? (
          <svg
            viewBox="0 0 360 220"
            className="w-full max-w-[340px] h-auto"
            role="img"
            aria-label={`Indicative commercial floorplate plan for ${property.title}`}
          >
            <rect x="28" y="22" width="304" height="174" fill="#FAF9F6" stroke="#0F3D2E" strokeWidth="2.2" />
            <line x1="226" y1="22" x2="226" y2="196" stroke="#0F3D2E" strokeWidth="1.4" />
            <line x1="226" y1="108" x2="332" y2="108" stroke="#0F3D2E" strokeWidth="1.4" />
            <line x1="28" y1="146" x2="226" y2="146" stroke="#9A7B4F" strokeWidth="1.2" strokeDasharray="4 3" />
            <text x="127" y="82" textAnchor="middle" fill="#171916" fontSize="11" fontFamily="monospace" fontWeight="600">
              MAIN FLOORPLATE
            </text>
            <text x="127" y="99" textAnchor="middle" fill="#64615A" fontSize="10" fontFamily="monospace">
              {areaLabel}
            </text>
            <text x="127" y="174" textAnchor="middle" fill="#9A7B4F" fontSize="9.5" fontFamily="monospace">
              GLAZED FRONTAGE / RECEPTION
            </text>
            <text x="279" y="68" textAnchor="middle" fill="#171916" fontSize="9.5" fontFamily="monospace">
              EXECUTIVE
            </text>
            <text x="279" y="81" textAnchor="middle" fill="#64615A" fontSize="9" fontFamily="monospace">
              SUITE
            </text>
            <text x="279" y="156" textAnchor="middle" fill="#171916" fontSize="9.5" fontFamily="monospace">
              CORE &amp; LOBBY
            </text>
          </svg>
        ) : type === 'villa' ? (
          <svg
            viewBox="0 0 360 220"
            className="w-full max-w-[340px] h-auto"
            role="img"
            aria-label={`Indicative villa architectural floor plan for ${property.title}`}
          >
            {/* Garden / Terrace Perimeter */}
            <rect x="20" y="16" width="320" height="186" fill="#0F3D2E" fillOpacity="0.05" stroke="#9A7B4F" strokeWidth="1.2" strokeDasharray="4 3" />
            {/* Main Villa Structure */}
            <rect x="44" y="34" width="212" height="122" fill="#FAF9F6" stroke="#0F3D2E" strokeWidth="2.2" />
            {/* Infinity Deck / Pool */}
            <rect x="264" y="44" width="56" height="102" fill="#0F3D2E" fillOpacity="0.14" stroke="#0F3D2E" strokeWidth="1.5" />
            <text x="292" y="92" textAnchor="middle" fill="#0F3D2E" fontSize="8.5" fontFamily="monospace" fontWeight="600">
              VIEWING
            </text>
            <text x="292" y="105" textAnchor="middle" fill="#0F3D2E" fontSize="8.5" fontFamily="monospace">
              DECK
            </text>
            {/* Internal Rooms */}
            <line x1="150" y1="34" x2="150" y2="156" stroke="#0F3D2E" strokeWidth="1.4" />
            <line x1="44" y1="96" x2="150" y2="96" stroke="#0F3D2E" strokeWidth="1.4" />
            <line x1="150" y1="108" x2="256" y2="108" stroke="#0F3D2E" strokeWidth="1.4" />
            <text x="97" y="69" textAnchor="middle" fill="#171916" fontSize="9.5" fontFamily="monospace" fontWeight="600">
              MASTER SUITE
            </text>
            <text x="97" y="129" textAnchor="middle" fill="#171916" fontSize="9.5" fontFamily="monospace">
              {Math.max(1, beds - 1)} GUEST SUITES
            </text>
            <text x="203" y="74" textAnchor="middle" fill="#171916" fontSize="9.5" fontFamily="monospace" fontWeight="600">
              GREAT ROOM
            </text>
            <text x="203" y="135" textAnchor="middle" fill="#64615A" fontSize="9" fontFamily="monospace">
              DINING &amp; KITCHEN
            </text>
            <text x="150" y="182" textAnchor="middle" fill="#9A7B4F" fontSize="9.5" fontFamily="monospace">
              LANDSCAPED LAWN · {areaLabel}
            </text>
          </svg>
        ) : (
          <svg
            viewBox="0 0 360 220"
            className="w-full max-w-[340px] h-auto"
            role="img"
            aria-label={`Indicative residential floor plan for ${property.title}`}
          >
            {/* Residence Outer Walls */}
            <rect x="34" y="24" width="292" height="148" fill="#FAF9F6" stroke="#0F3D2E" strokeWidth="2.2" />
            {/* Wrap Balcony */}
            <rect x="34" y="172" width="292" height="24" fill="#0F3D2E" fillOpacity="0.08" stroke="#9A7B4F" strokeWidth="1.3" />
            <text x="180" y="187" textAnchor="middle" fill="#0F3D2E" fontSize="8.5" fontFamily="monospace">
              PANORAMIC BALCONY DECK
            </text>
            {/* Room Dividers */}
            <line x1="138" y1="24" x2="138" y2="172" stroke="#0F3D2E" strokeWidth="1.4" />
            <line x1="240" y1="24" x2="240" y2="172" stroke="#0F3D2E" strokeWidth="1.4" />
            <line x1="34" y1="98" x2="138" y2="98" stroke="#0F3D2E" strokeWidth="1.4" />
            <line x1="240" y1="98" x2="326" y2="98" stroke="#0F3D2E" strokeWidth="1.4" />
            <text x="86" y="65" textAnchor="middle" fill="#171916" fontSize="9.5" fontFamily="monospace" fontWeight="600">
              PRIMARY SUITE
            </text>
            <text x="86" y="138" textAnchor="middle" fill="#171916" fontSize="9.5" fontFamily="monospace">
              BEDROOM 2
            </text>
            <text x="189" y="92" textAnchor="middle" fill="#171916" fontSize="10" fontFamily="monospace" fontWeight="600">
              LIVING &amp; DINING
            </text>
            <text x="189" y="108" textAnchor="middle" fill="#64615A" fontSize="9" fontFamily="monospace">
              {beds} BHK · {areaLabel}
            </text>
            <text x="283" y="65" textAnchor="middle" fill="#171916" fontSize="9.5" fontFamily="monospace">
              KITCHEN
            </text>
            <text x="283" y="138" textAnchor="middle" fill="#171916" fontSize="9.5" fontFamily="monospace">
              {beds >= 3 ? `SUITE ${beds}` : 'STUDY'}
            </text>
          </svg>
        )}
      </div>

      {/* Bottom Indicative Note */}
      <div className="relative z-10 flex items-center justify-between gap-2 text-[10px] text-[#64615A] border-t border-[#E0DBD0] pt-2.5">
        <span>Indicative architectural schematic</span>
        <span className="font-mono text-[#171916]">{areaLabel}</span>
      </div>
    </div>
  );
}

export function PropertyQuickViewModal({
  property,
  initialTab = 'photos',
  isCompared,
  compareDisabled,
  onToggleCompare,
  isSaved,
  onToggleSave,
  onClose,
  onViewDetails,
}: PropertyQuickViewModalProps) {
  const [activeMediaTab, setActiveMediaTab] = useState<QuickViewMediaTab>(initialTab);
  const [photoIdx, setPhotoIdx] = useState(0);
  const [imgError, setImgError] = useState(false);

  const photos = property.media.length > 0 ? property.media : [];
  const activePhoto = photos[photoIdx] || photos[0];
  const floorPlan = getFloorPlanZones(property);
  const isUnavailable = property.availabilityStatus !== 'available';

  useEffect(() => {
    setPhotoIdx(0);
    setImgError(false);
    setActiveMediaTab(initialTab);
  }, [property.id, initialTab]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  const approxSqFt =
    property.areaUnit === 'sq.ft'
      ? property.areaValue
      : property.areaUnit === 'sq.yd'
        ? property.areaValue * 9
        : property.areaUnit === 'acres'
          ? property.areaValue * 43560
          : property.areaValue * 27000;

  const ratePerSqFt =
    !property.priceOnRequest && property.priceAmount > 0 && approxSqFt > 0
      ? Math.round(property.priceAmount / approxSqFt)
      : null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-view-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#141513]/75 backdrop-blur-[3px]"
    >
      {/* Backdrop click target */}
      <div className="absolute inset-0" onClick={onClose} aria-hidden="true" />

      <div className="relative z-10 w-full max-w-5xl max-h-[92vh] bg-[#FAF9F6] border border-[#E7E4DC] rounded-md shadow-2xl flex flex-col overflow-hidden">
        {/* Top Architectural Bar */}
        <div className="px-5 sm:px-7 py-3.5 bg-white border-b border-[#E7E4DC] flex items-center justify-between gap-3 shrink-0">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs min-w-0">
            <span className="font-mono font-medium text-[#9A7B4F]">{property.propertyCode}</span>
            <span aria-hidden="true" className="text-[#D4CFC4]">
              ·
            </span>
            <span className="text-[#171916] font-medium">{property.category}</span>
            <span aria-hidden="true" className="text-[#D4CFC4]">
              ·
            </span>
            <span className="text-[#64615A]">Quick View</span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onToggleCompare(property)}
              disabled={compareDisabled && !isCompared}
              aria-pressed={isCompared}
              className={`hidden sm:inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-sm border text-xs font-medium transition-colors ${
                isCompared
                  ? 'bg-[#0F3D2E] border-[#0F3D2E] text-white cursor-pointer'
                  : compareDisabled
                    ? 'bg-[#FAF9F6] border-[#E7E4DC] text-[#A4A096] cursor-not-allowed'
                    : 'bg-white border-[#DED9CE] text-[#3F3D37] hover:border-[#9A7B4F] hover:text-[#171916] cursor-pointer'
              }`}
            >
              {isCompared ? <Check className="w-3.5 h-3.5" /> : <Scale className="w-3.5 h-3.5" />}
              <span>{isCompared ? 'In Compare' : 'Compare'}</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleSave(property.id)}
              aria-pressed={isSaved}
              aria-label={isSaved ? 'Remove from shortlist' : 'Save to shortlist'}
              className={`inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-sm border text-xs font-medium transition-colors cursor-pointer ${
                isSaved
                  ? 'bg-[#F4F1EA] border-[#0F3D2E] text-[#0F3D2E]'
                  : 'bg-white border-[#DED9CE] text-[#3F3D37] hover:border-[#9A7B4F] hover:text-[#171916]'
              }`}
            >
              <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-[#0F3D2E]' : ''}`} />
              <span className="hidden sm:inline">{isSaved ? 'Saved' : 'Save'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close quick view"
              className="inline-flex items-center justify-center w-9 h-9 rounded-sm border border-[#E7E4DC] text-[#171916] hover:bg-[#F4F1EA] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable 2-Column Content */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12">
          {/* Left Column: Photography, Floor Plan & 360° Virtual Tour Tabs */}
          <div className="lg:col-span-6 bg-white lg:border-r border-b lg:border-b-0 border-[#E7E4DC] p-5 sm:p-6 flex flex-col gap-4">
            {/* Switcher Tabs */}
            <div
              role="tablist"
              aria-label="Property visual view"
              className="inline-flex flex-wrap rounded-sm border border-[#E7E4DC] bg-[#FAF9F6] p-0.5 self-start"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeMediaTab === 'photos'}
                onClick={() => setActiveMediaTab('photos')}
                className={`inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-sm text-xs font-medium transition-colors cursor-pointer ${
                  activeMediaTab === 'photos'
                    ? 'bg-[#141513] text-[#FAF9F6]'
                    : 'text-[#64615A] hover:text-[#171916]'
                }`}
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>Photography</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeMediaTab === 'floorplan'}
                onClick={() => setActiveMediaTab('floorplan')}
                className={`inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-sm text-xs font-medium transition-colors cursor-pointer ${
                  activeMediaTab === 'floorplan'
                    ? 'bg-[#0F3D2E] text-white'
                    : 'text-[#64615A] hover:text-[#171916]'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Floor Plan</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeMediaTab === 'tour360'}
                onClick={() => setActiveMediaTab('tour360')}
                className={`inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-sm text-xs font-medium transition-colors cursor-pointer ${
                  activeMediaTab === 'tour360'
                    ? 'bg-[#9A7B4F] text-white'
                    : 'text-[#64615A] hover:text-[#171916]'
                }`}
              >
                <Orbit className="w-3.5 h-3.5" />
                <span>360° Tour</span>
              </button>
            </div>

            {activeMediaTab === 'tour360' ? (
              <VirtualTour360Viewer property={property} />
            ) : (
              <>
                {/* Visual Stage */}
                <div className="relative aspect-[4/3] w-full rounded-sm overflow-hidden border border-[#E7E4DC] bg-[#F4F1EA]">
                  {activeMediaTab === 'photos' ? (
                    activePhoto && !imgError ? (
                      <>
                        <img
                          src={activePhoto.url}
                          alt={activePhoto.caption || property.title}
                          referrerPolicy="no-referrer"
                          onError={() => setImgError(true)}
                          className="w-full h-full object-cover"
                        />
                        {activePhoto.caption && (
                          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#141513]/80 via-[#141513]/30 to-transparent px-4 py-3 text-xs text-stone-100">
                            {activePhoto.caption}
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center text-[#64615A] p-6 text-center">
                        <Building2 className="w-8 h-8 mb-2 text-[#9A7B4F]" />
                        <span className="text-xs">{property.title}</span>
                      </div>
                    )
                  ) : (
                    <ArchitecturalSchematic property={property} type={floorPlan.schematicType} />
                  )}
                </div>

                {/* Sub-panel below visual stage */}
                {activeMediaTab === 'photos' ? (
                  photos.length > 1 ? (
                    <div className="flex items-center gap-2 overflow-x-auto pb-1">
                      {photos.map((m, idx) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => {
                            setPhotoIdx(idx);
                            setImgError(false);
                          }}
                          className={`w-16 h-12 rounded-sm overflow-hidden border shrink-0 transition-all cursor-pointer ${
                            idx === photoIdx
                              ? 'border-[#0F3D2E] ring-1 ring-[#0F3D2E]'
                              : 'border-[#E7E4DC] opacity-75 hover:opacity-100'
                          }`}
                        >
                          <img
                            src={m.url}
                            alt={m.caption || `${property.title} view ${idx + 1}`}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-3 pt-1 text-xs text-[#64615A]">
                      <span>Explore this residence interactively in 360°.</span>
                      <button
                        type="button"
                        onClick={() => setActiveMediaTab('tour360')}
                        className="inline-flex items-center gap-1 font-medium text-[#0F3D2E] hover:text-[#9A7B4F] transition-colors cursor-pointer"
                      >
                        <Orbit className="w-3.5 h-3.5" />
                        <span>Launch 360° Tour →</span>
                      </button>
                    </div>
                  )
                ) : (
                  <div className="space-y-3">
                    <div className="flex items-baseline justify-between gap-2">
                      <div className="font-display text-lg font-medium text-[#171916]">
                        {floorPlan.title}
                      </div>
                      <div className="text-[11px] font-mono text-[#9A7B4F]">{floorPlan.subtitle}</div>
                    </div>
                    <dl className="grid grid-cols-2 gap-2.5 text-xs">
                      {floorPlan.zones.map((z) => (
                        <div
                          key={z.label}
                          className="border border-[#E7E4DC] bg-[#FAF9F6] rounded-sm px-3 py-2"
                        >
                          <dt className="text-[11px] text-[#64615A]">{z.label}</dt>
                          <dd className="font-medium text-[#171916] mt-0.5">{z.spec}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Right Column: Essential Property Details */}
          <div className="lg:col-span-6 p-5 sm:p-7 flex flex-col gap-5">
            <div className="space-y-2.5">
              <div className="w-8 h-px bg-[#9A7B4F]" />
              <div className="flex items-start gap-1.5 text-xs text-[#64615A]">
                <MapPin className="w-3.5 h-3.5 mt-0.5 shrink-0 text-[#9A7B4F]" />
                <span>{property.publicAddressLabel}</span>
              </div>
              <h2
                id="quick-view-title"
                className="font-display text-2xl sm:text-3xl font-medium text-[#171916] leading-tight headline-balance"
              >
                {property.title}
              </h2>
            </div>

            {/* Price & Status Band */}
            <div className="flex flex-wrap items-end justify-between gap-3 py-4 border-y border-[#E7E4DC]">
              <div>
                <div className="font-mono text-2xl font-medium text-[#171916] tabular-nums">
                  {formatINR(property.priceAmount, property.priceOnRequest)}
                </div>
                <div className="text-xs text-[#64615A] mt-0.5 tabular-nums">
                  {ratePerSqFt ? `Approx. ₹${ratePerSqFt.toLocaleString('en-IN')} / sq.ft · ` : ''}
                  {property.negotiable ? 'Negotiable commercial terms' : 'Fixed price'}
                </div>
              </div>
              <span
                className={`text-xs font-medium px-2.5 py-1 rounded-sm border ${
                  isUnavailable
                    ? 'border-amber-300 bg-amber-50 text-amber-800'
                    : 'border-[#0F3D2E]/25 bg-[#0F3D2E]/5 text-[#0F3D2E]'
                }`}
              >
                {property.availabilityStatus.replace('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
              </span>
            </div>

            {/* Key Specifications Grid */}
            <dl className="grid grid-cols-2 gap-x-5 gap-y-4 text-xs">
              <div className="border-b border-[#ECE8DF] pb-2.5">
                <dt className="text-[#64615A]">Area</dt>
                <dd className="font-mono font-medium text-[#171916] mt-0.5 tabular-nums">
                  {property.areaValue.toLocaleString('en-IN')} {property.areaUnit}
                </dd>
              </div>
              <div className="border-b border-[#ECE8DF] pb-2.5">
                <dt className="text-[#64615A]">Configuration</dt>
                <dd className="font-medium text-[#171916] mt-0.5">
                  {property.bedrooms
                    ? `${property.bedrooms} BHK${property.bathrooms ? ` · ${property.bathrooms} Bath` : ''}`
                    : property.subtype}
                </dd>
              </div>
              <div className="border-b border-[#ECE8DF] pb-2.5">
                <dt className="text-[#64615A]">Possession</dt>
                <dd className="font-medium text-[#171916] mt-0.5">{property.possessionStatus}</dd>
              </div>
              <div className="border-b border-[#ECE8DF] pb-2.5">
                <dt className="text-[#64615A]">
                  {property.reraProjectNo ? 'RERA Reference' : property.landUseStatus ? 'Land Use' : 'Furnishing'}
                </dt>
                <dd className="font-mono text-[11px] font-medium text-[#171916] mt-0.5 truncate">
                  {property.reraProjectNo || property.landUseStatus || property.furnishing}
                </dd>
              </div>
            </dl>

            {/* Editorial Description Excerpt */}
            <p className="text-sm text-[#3E3C37] leading-relaxed line-clamp-4">
              {property.description}
            </p>

            {/* Key Highlights / Amenities */}
            {property.amenities.length > 0 && (
              <div className="space-y-2">
                <div className="text-[11px] font-medium tracking-[0.08em] uppercase text-[#9A7B4F]">
                  Key Highlights
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {property.amenities.slice(0, 6).map((a) => (
                    <span
                      key={a}
                      className="px-2.5 py-1 rounded-sm border border-[#E7E4DC] bg-white text-xs text-[#3F3D37]"
                    >
                      {a}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Sticky Modal Action Footer */}
        <div className="px-5 sm:px-7 py-4 bg-white border-t border-[#E7E4DC] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 text-xs text-[#64615A]">
            <ShieldCheck className="w-4 h-4 text-[#0F3D2E] shrink-0" />
            <span>
              {property.sourceLabel} · Outright Sale
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() =>
                setActiveMediaTab((prev) => (prev === 'tour360' ? 'photos' : 'tour360'))
              }
              className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-sm border border-[#DED9CE] text-xs sm:text-sm font-medium text-[#171916] hover:border-[#9A7B4F] hover:bg-[#FAF9F6] transition-colors cursor-pointer"
            >
              {activeMediaTab === 'tour360' ? (
                <>
                  <Maximize2 className="w-3.5 h-3.5 text-[#9A7B4F]" />
                  <span>View Photos</span>
                </>
              ) : (
                <>
                  <Orbit className="w-3.5 h-3.5 text-[#9A7B4F]" />
                  <span>360° Virtual Tour</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => onViewDetails(property.slug)}
              className="inline-flex items-center gap-2 min-h-[42px] px-5 sm:px-6 py-2 rounded-sm bg-[#0F3D2E] hover:bg-[#0A2E22] text-white text-xs sm:text-sm font-medium tracking-wide transition-colors cursor-pointer"
            >
              <span>View Details</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
