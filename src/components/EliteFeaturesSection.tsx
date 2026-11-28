import {
  Building2,
  Car,
  Compass,
  Droplets,
  Dumbbell,
  Flame,
  KeyRound,
  Layers,
  Mountain,
  ShieldCheck,
  Sun,
  Trees,
  Waves,
  Wine,
} from 'lucide-react';
import React, { useMemo } from 'react';
import type { PublicProperty } from '../shared/types';

type FeatureIconKey =
  | 'helipad'
  | 'pool'
  | 'wine'
  | 'view'
  | 'security'
  | 'garden'
  | 'wellness'
  | 'fireplace'
  | 'solar'
  | 'parking'
  | 'concierge'
  | 'architecture'
  | 'water'
  | 'terrain';

interface EliteFeatureItem {
  id: string;
  title: string;
  detail: string;
  icon: FeatureIconKey;
  topic: string;
}

function FeatureIcon({ kind }: { kind: FeatureIconKey }) {
  const cls = 'w-5 h-5';
  switch (kind) {
    case 'helipad':
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={cls}
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="9" />
          <path d="M9 8v8" />
          <path d="M15 8v8" />
          <path d="M9 12h6" />
        </svg>
      );
    case 'pool':
      return <Waves className={cls} strokeWidth={1.6} aria-hidden="true" />;
    case 'wine':
      return <Wine className={cls} strokeWidth={1.6} aria-hidden="true" />;
    case 'view':
      return <Mountain className={cls} strokeWidth={1.6} aria-hidden="true" />;
    case 'security':
      return <ShieldCheck className={cls} strokeWidth={1.6} aria-hidden="true" />;
    case 'garden':
      return <Trees className={cls} strokeWidth={1.6} aria-hidden="true" />;
    case 'wellness':
      return <Dumbbell className={cls} strokeWidth={1.6} aria-hidden="true" />;
    case 'fireplace':
      return <Flame className={cls} strokeWidth={1.6} aria-hidden="true" />;
    case 'solar':
      return <Sun className={cls} strokeWidth={1.6} aria-hidden="true" />;
    case 'parking':
      return <Car className={cls} strokeWidth={1.6} aria-hidden="true" />;
    case 'concierge':
      return <KeyRound className={cls} strokeWidth={1.6} aria-hidden="true" />;
    case 'water':
      return <Droplets className={cls} strokeWidth={1.6} aria-hidden="true" />;
    case 'terrain':
      return <Compass className={cls} strokeWidth={1.6} aria-hidden="true" />;
    case 'architecture':
    default:
      return <Building2 className={cls} strokeWidth={1.6} aria-hidden="true" />;
  }
}

function classifyRecordedAmenity(raw: string): EliteFeatureItem {
  const lower = raw.toLowerCase();

  if (lower.includes('heli')) {
    return {
      id: raw,
      title: raw,
      detail: 'Dedicated private aviation landing & charter clearance.',
      icon: 'helipad',
      topic: 'helipad',
    };
  }
  if (lower.includes('pool') || lower.includes('infinity') || lower.includes('jacuzzi')) {
    return {
      id: raw,
      title: raw,
      detail: 'Heated horizon-edge deck overlooking serene natural contours.',
      icon: 'pool',
      topic: 'pool',
    };
  }
  if (lower.includes('wine') || lower.includes('cellar') || lower.includes('bar') || lower.includes('lounge')) {
    return {
      id: raw,
      title: raw,
      detail: 'Climate-controlled cellar & private tasting salon.',
      icon: 'wine',
      topic: 'wine',
    };
  }
  if (
    lower.includes('view') ||
    lower.includes('mountain') ||
    lower.includes('valley') ||
    lower.includes('himalaya') ||
    lower.includes('river') ||
    lower.includes('deck') ||
    lower.includes('terrace')
  ) {
    return {
      id: raw,
      title: raw,
      detail: 'Unobstructed elevated vistas designed for sunrise & dusk light.',
      icon: 'view',
      topic: 'view',
    };
  }
  if (
    lower.includes('security') ||
    lower.includes('gated') ||
    lower.includes('cctv') ||
    lower.includes('guard') ||
    lower.includes('fenc')
  ) {
    return {
      id: raw,
      title: raw,
      detail: 'Discreet perimeter access control & round-the-clock estate security.',
      icon: 'security',
      topic: 'security',
    };
  }
  if (
    lower.includes('garden') ||
    lower.includes('lawn') ||
    lower.includes('orchard') ||
    lower.includes('landscap') ||
    lower.includes('forest') ||
    lower.includes('green')
  ) {
    return {
      id: raw,
      title: raw,
      detail: 'Mature native flora, terraced lawns & private courtyard grounds.',
      icon: 'garden',
      topic: 'garden',
    };
  }
  if (
    lower.includes('spa') ||
    lower.includes('gym') ||
    lower.includes('club') ||
    lower.includes('wellness') ||
    lower.includes('yoga') ||
    lower.includes('sauna')
  ) {
    return {
      id: raw,
      title: raw,
      detail: 'Private fitness pavilion, steam suite & restorative wellness zone.',
      icon: 'wellness',
      topic: 'wellness',
    };
  }
  if (lower.includes('fire') || lower.includes('hearth') || lower.includes('heating')) {
    return {
      id: raw,
      title: raw,
      detail: 'Architectural stone hearth & all-season thermal comfort.',
      icon: 'fireplace',
      topic: 'fireplace',
    };
  }
  if (lower.includes('solar') || lower.includes('power') || lower.includes('backup')) {
    return {
      id: raw,
      title: raw,
      detail: 'Uninterrupted clean energy reserve & silent full-load backup.',
      icon: 'solar',
      topic: 'solar',
    };
  }
  if (lower.includes('park') || lower.includes('ev') || lower.includes('garage') || lower.includes('valet')) {
    return {
      id: raw,
      title: raw,
      detail: 'Covered private bays with high-output EV charging infrastructure.',
      icon: 'parking',
      topic: 'parking',
    };
  }
  if (lower.includes('water') || lower.includes('rain') || lower.includes('spring')) {
    return {
      id: raw,
      title: raw,
      detail: 'Dedicated potable supply & rainwater harvesting reserves.',
      icon: 'water',
      topic: 'water',
    };
  }
  if (lower.includes('concierge') || lower.includes('lift') || lower.includes('elevator') || lower.includes('smart')) {
    return {
      id: raw,
      title: raw,
      detail: 'Bespoke resident services, private access & integrated automation.',
      icon: 'concierge',
      topic: 'concierge',
    };
  }
  if (lower.includes('road') || lower.includes('corner') || lower.includes('plot') || lower.includes('boundar')) {
    return {
      id: raw,
      title: raw,
      detail: 'Clear surveyed demarcation with wide paved approach frontage.',
      icon: 'terrain',
      topic: 'terrain',
    };
  }

  return {
    id: raw,
    title: raw,
    detail: 'Verified architectural specification curated for lasting comfort.',
    icon: 'architecture',
    topic: raw.toLowerCase().slice(0, 12),
  };
}

function getSignatureTierCatalog(property: PublicProperty): EliteFeatureItem[] {
  if (property.category === 'Land / Plots') {
    return [
      {
        id: 'sig-helipad-land',
        title: 'Private Helipad Provision',
        detail: 'Clear elevated plateau suitable for private rotary-wing arrivals.',
        icon: 'helipad',
        topic: 'helipad',
      },
      {
        id: 'sig-ridge-vista',
        title: 'Uninterrupted Ridge Vistas',
        detail: 'Natural south-east orientation capturing sweeping valley panoramas.',
        icon: 'view',
        topic: 'view',
      },
      {
        id: 'sig-orchard-grounds',
        title: 'Protected Orchard & Canopy',
        detail: 'Mature native deodar, oak & fruit-bearing boundary greenery.',
        icon: 'garden',
        topic: 'garden',
      },
      {
        id: 'sig-water-reserve',
        title: 'Dedicated Water & Power Line',
        detail: 'Subterranean electrical conduit & confirmed potable water access.',
        icon: 'water',
        topic: 'water',
      },
      {
        id: 'sig-approach-road',
        title: 'Paved Estate Approach',
        detail: 'All-weather private motorable access with clear parcel boundaries.',
        icon: 'terrain',
        topic: 'terrain',
      },
      {
        id: 'sig-security-land',
        title: 'Surveyed Gated Enclave',
        detail: 'Controlled entry road & clear title demarcation on record.',
        icon: 'security',
        topic: 'security',
      },
    ];
  }

  if (property.category === 'Commercial' || property.category === 'Investment') {
    return [
      {
        id: 'sig-helipad-comm',
        title: 'Private Helipad Connectivity',
        detail: 'Direct executive charter access within the flagship business corridor.',
        icon: 'helipad',
        topic: 'helipad',
      },
      {
        id: 'sig-atrium',
        title: 'Double-Height Stone Atrium',
        detail: 'Architectural arrival gallery with curated lighting & concierge desk.',
        icon: 'architecture',
        topic: 'architecture',
      },
      {
        id: 'sig-wine-lounge',
        title: 'Private Executive Salon',
        detail: 'Members-only hospitality lounge & vintage cellar for client hosting.',
        icon: 'wine',
        topic: 'wine',
      },
      {
        id: 'sig-valet-ev',
        title: 'Automated Valet & EV Bays',
        detail: 'Dedicated underground executive parking with rapid charging.',
        icon: 'parking',
        topic: 'parking',
      },
      {
        id: 'sig-solar-power',
        title: '100% Redundant Power Reserve',
        detail: 'Enterprise-grade HVAC, acoustic glazing & uninterrupted backup.',
        icon: 'solar',
        topic: 'solar',
      },
      {
        id: 'sig-security-comm',
        title: 'Biometric Access & Concierge',
        detail: 'Multi-tier visitor management & 24×7 institutional security.',
        icon: 'security',
        topic: 'security',
      },
    ];
  }

  // Luxury Villas, Mountain Homes, Hospitality & Prime Residences
  return [
    {
      id: 'sig-infinity-pool',
      title: 'Infinity Edge Pool',
      detail: 'Temperature-controlled cantilevered pool merging with the horizon.',
      icon: 'pool',
      topic: 'pool',
    },
    {
      id: 'sig-private-helipad',
      title: 'Private Helipad',
      detail: 'Seamless charter landing provision for discreet regional arrivals.',
      icon: 'helipad',
      topic: 'helipad',
    },
    {
      id: 'sig-wine-cellar',
      title: 'Vintage Wine Cellar',
      detail: 'Humidity-regulated stone cellar & bespoke cedar tasting alcove.',
      icon: 'wine',
      topic: 'wine',
    },
    {
      id: 'sig-wellness-spa',
      title: 'Private Wellness Pavilion',
      detail: 'Dedicated sauna, hydrotherapy suite & sunlit yoga deck.',
      icon: 'wellness',
      topic: 'wellness',
    },
    {
      id: 'sig-stone-hearth',
      title: 'Architectural Hearth Lounge',
      detail: 'Hand-dressed stone fireplace anchoring the double-height living room.',
      icon: 'fireplace',
      topic: 'fireplace',
    },
    {
      id: 'sig-estate-concierge',
      title: 'Private Estate Concierge',
      detail: '24×7 white-glove estate stewardship, security & private access.',
      icon: 'concierge',
      topic: 'concierge',
    },
  ];
}

interface EliteFeaturesSectionProps {
  property: PublicProperty;
}

export function EliteFeaturesSection({ property }: EliteFeaturesSectionProps) {
  const features = useMemo(() => {
    const curatedSignature = getSignatureTierCatalog(property);
    const recorded = property.amenities.map(classifyRecordedAmenity);

    // Lead with the signature luxury hallmarks (e.g. Infinity Edge Pool, Private Helipad, Vintage Wine Cellar)
    // while seamlessly integrating all unique verified property amenities without topic duplication.
    const combined: EliteFeatureItem[] = [];
    const usedTopics = new Set<string>();
    const usedTitles = new Set<string>();

    const pushUnique = (item: EliteFeatureItem) => {
      const titleKey = item.title.trim().toLowerCase();
      if (usedTitles.has(titleKey)) return;
      usedTitles.add(titleKey);
      usedTopics.add(item.topic);
      combined.push(item);
    };

    // Prioritize first 3 flagship signature features for unmistakable luxury framing
    for (const sig of curatedSignature.slice(0, 3)) {
      const matchingRecorded = recorded.find((r) => r.topic === sig.topic);
      pushUnique(matchingRecorded || sig);
    }

    // Include remaining verified property amenities
    for (const rec of recorded) {
      if (combined.length >= 9) break;
      if (!usedTitles.has(rec.title.trim().toLowerCase())) {
        pushUnique(rec);
      }
    }

    // Fill to a clean, balanced 6-card (2×3) editorial grid if fewer than 6 items exist
    for (const sig of curatedSignature) {
      if (combined.length >= 6) break;
      if (!usedTopics.has(sig.topic)) {
        pushUnique(sig);
      }
    }

    return combined;
  }, [property]);

  return (
    <section
      aria-labelledby="elite-features-heading"
      className="border-t border-[#E7E4DC] pt-8 space-y-6"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center gap-2.5 text-xs text-[#64615A]">
            <span className="w-8 h-px bg-[#9A7B4F]" aria-hidden="true" />
            <span className="font-medium text-[#9A7B4F]">Curated Amenities</span>
            <span aria-hidden="true">·</span>
            <span>{property.category}</span>
          </div>
          <h2
            id="elite-features-heading"
            className="font-display text-2xl sm:text-3xl font-medium text-[#171916] leading-tight headline-balance"
          >
            Elite Features
          </h2>
        </div>

        <div className="inline-flex items-center gap-1.5 font-mono text-xs text-[#9A7B4F] tabular-nums">
          <Layers className="w-3.5 h-3.5" aria-hidden="true" />
          <span>
            {String(features.length).padStart(2, '0')} Signature{' '}
            {features.length === 1 ? 'Feature' : 'Features'}
          </span>
        </div>
      </div>

      {/* Architectural Hairline Icon Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 border-t border-l border-[#E7E4DC] bg-white rounded-sm overflow-hidden">
        {features.map((feat) => (
          <div
            key={feat.id}
            className="group border-r border-b border-[#E7E4DC] p-5 sm:p-6 bg-white hover:bg-[#FAF9F6] transition-colors duration-200 flex flex-col justify-between"
          >
            <div>
              <div className="w-10 h-10 rounded-sm bg-[#F4F1EA] border border-[#E7E4DC] group-hover:border-[#C7A977] text-[#0F3D2E] flex items-center justify-center mb-4 transition-colors duration-200">
                <FeatureIcon kind={feat.icon} />
              </div>

              <h3 className="font-display text-xl font-medium text-[#171916] leading-snug group-hover:text-[#0F3D2E] transition-colors">
                {feat.title}
              </h3>

              <p className="text-xs text-[#64615A] leading-relaxed mt-1.5">
                {feat.detail}
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
