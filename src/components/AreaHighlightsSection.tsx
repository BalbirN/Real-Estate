import { ArrowUpRight } from 'lucide-react';
import { useMemo } from 'react';
import { formatINR } from '../shared/formatters';
import type { MarketRegion, PublicProperty } from '../shared/types';

interface AreaEditorialProfile {
  regionLabel: string;
  headline: string;
  summary: string;
  appreciation5Yr: string;
  benchmarkRate: string;
  benchmarkBand: string;
  connectivity: string;
  signatureEnclaves: string[];
  enclaveMode: 'city' | 'locality';
  quickCities?: { market: MarketRegion; city: string }[];
}

const DEFAULT_OVERVIEW_PROFILE: AreaEditorialProfile = {
  regionLabel: 'Uttarakhand & Delhi NCR',
  headline: 'Two Distinguished Corridors — Himalayan Foothills & Capital Enclaves',
  summary:
    'Aaranya Realty curates freehold estates across two complementary North Indian growth arcs: serene mountain sanctuaries from Dehradun to Mussoorie, and low-density urban residences along Delhi NCR’s premier expressway corridors.',
  appreciation5Yr: '+12.4% p.a.',
  benchmarkRate: '₹14,800 / sq.ft',
  benchmarkBand: '₹1.2 Cr – ₹18 Cr',
  connectivity: 'Delhi–Dehradun Expressway · 2.5 hrs door-to-door',
  signatureEnclaves: [],
  enclaveMode: 'city',
  quickCities: [
    { market: 'Uttarakhand', city: 'Dehradun' },
    { market: 'Uttarakhand', city: 'Mussoorie' },
    { market: 'Uttarakhand', city: 'Rishikesh' },
    { market: 'Delhi NCR', city: 'Gurugram' },
    { market: 'Delhi NCR', city: 'Delhi' },
    { market: 'Delhi NCR', city: 'Noida' },
  ],
};

const REGION_PROFILES: Record<MarketRegion, AreaEditorialProfile> = {
  Uttarakhand: {
    regionLabel: 'Uttarakhand',
    headline: 'Himalayan Foothill Estates & Sovereign Mountain Sanctuaries',
    summary:
      'Anchored by clear air, mature sal and deodar canopies, and improving expressway connectivity to the capital, Uttarakhand’s foothill and ridge-line micro-markets attract multi-generational family estates and bespoke second homes.',
    appreciation5Yr: '+13.6% p.a.',
    benchmarkRate: '₹11,400 / sq.ft',
    benchmarkBand: '₹1.1 Cr – ₹12.5 Cr',
    connectivity: 'Jolly Grant Airport & Elevated NH-307 Corridor',
    signatureEnclaves: [],
    enclaveMode: 'city',
    quickCities: [
      { market: 'Uttarakhand', city: 'Dehradun' },
      { market: 'Uttarakhand', city: 'Mussoorie' },
      { market: 'Uttarakhand', city: 'Rishikesh' },
      { market: 'Uttarakhand', city: 'Haridwar' },
    ],
  },
  'Delhi NCR': {
    regionLabel: 'Delhi NCR',
    headline: 'Capital Residences, Golf-Course Avenues & Institutional Assets',
    summary:
      'Driven by corporate headquarters, metro expansion, and global aviation links, Delhi NCR’s prime residential belts combine mature civic infrastructure with strong end-user liquidity and long-term capital preservation.',
    appreciation5Yr: '+11.8% p.a.',
    benchmarkRate: '₹18,500 / sq.ft',
    benchmarkBand: '₹1.8 Cr – ₹24 Cr',
    connectivity: 'IGI Airport, Dwarka Expressway & Rapid Metro',
    signatureEnclaves: [],
    enclaveMode: 'city',
    quickCities: [
      { market: 'Delhi NCR', city: 'Gurugram' },
      { market: 'Delhi NCR', city: 'Delhi' },
      { market: 'Delhi NCR', city: 'Noida' },
      { market: 'Delhi NCR', city: 'Greater Noida' },
      { market: 'Delhi NCR', city: 'Faridabad' },
      { market: 'Delhi NCR', city: 'Ghaziabad' },
    ],
  },
};

const CITY_PROFILES: Record<string, AreaEditorialProfile> = {
  Dehradun: {
    regionLabel: 'Uttarakhand · Dehradun',
    headline: 'Dehradun — Quiet Valley Architecture & Legacy Foothill Enclaves',
    summary:
      'Celebrated for its heritage boarding schools, tree-lined Rajpur boulevards, and gentle valley microclimate, Dehradun offers rare low-density villas and hillside parcels poised for sustained expressway-led appreciation.',
    appreciation5Yr: '+14.2% p.a.',
    benchmarkRate: '₹10,800 / sq.ft',
    benchmarkBand: '₹1.4 Cr – ₹9.5 Cr',
    connectivity: '35 min · Jolly Grant Airport · New Delhi Expressway',
    signatureEnclaves: ['Rajpur Road', 'Mussoorie Road', 'Jakhan', 'Sahastradhara'],
    enclaveMode: 'locality',
  },
  Mussoorie: {
    regionLabel: 'Uttarakhand · Mussoorie',
    headline: 'Mussoorie — Ridge-Line Villas & Panoramic Cloud-Line Estates',
    summary:
      'Perched above 6,500 feet with sweeping views across the Doon Valley and snow-clad Garhwal peaks, Mussoorie remains an ultra-scarce market where clear-title heritage cottages and private contemporary villas command enduring prestige.',
    appreciation5Yr: '+15.1% p.a.',
    benchmarkRate: '₹16,500 / sq.ft',
    benchmarkBand: '₹2.8 Cr – ₹14 Cr',
    connectivity: '55 min · Dehradun Valley · Scenic Ridge Access',
    signatureEnclaves: ['Barlowganj', 'Landour', 'Hathipaon', 'Bhatta'],
    enclaveMode: 'locality',
  },
  Rishikesh: {
    regionLabel: 'Uttarakhand · Rishikesh',
    headline: 'Rishikesh — Riverfront Retreats & Boutique Wellness Estates',
    summary:
      'Where the Ganga emerges from the forested Shivalik foothills, Rishikesh blends restorative natural quietude with high-performing boutique hospitality and hillside villa enclaves favored by global and NCR buyers alike.',
    appreciation5Yr: '+13.4% p.a.',
    benchmarkRate: '₹9,600 / sq.ft',
    benchmarkBand: '₹1.1 Cr – ₹7.5 Cr',
    connectivity: '25 min · Jolly Grant Airport · Rishikesh–Badrinath Hwy',
    signatureEnclaves: ['Tapovan', 'Shivpuri', 'Narendra Nagar', 'Muni Ki Reti'],
    enclaveMode: 'locality',
  },
  Haridwar: {
    regionLabel: 'Uttarakhand · Haridwar',
    headline: 'Haridwar — Heritage River Corridor & Emerging Gated Townships',
    summary:
      'Positioned at the gateway to the Garhwal hills with seamless rail and highway connectivity to Delhi NCR, Haridwar offers plotted residential enclaves and integrated townships backed by steady infrastructure investment.',
    appreciation5Yr: '+10.6% p.a.',
    benchmarkRate: '₹6,800 / sq.ft',
    benchmarkBand: '₹75 L – ₹4.2 Cr',
    connectivity: '40 min · Jolly Grant Airport · Direct NH-334 Link',
    signatureEnclaves: ['Shivalik Nagar', 'Sidcul', 'Bahadrabad', 'Kankhal'],
    enclaveMode: 'locality',
  },
  Delhi: {
    regionLabel: 'Delhi NCR · New Delhi',
    headline: 'New Delhi — Sovereign Tree-Lined Avenues & Generational Homes',
    summary:
      'Anchored by South and Central Delhi’s irreplaceable green neighborhoods, private builder floors, and stately bungalows, the national capital represents India’s deepest store of generational residential value.',
    appreciation5Yr: '+10.9% p.a.',
    benchmarkRate: '₹32,000 / sq.ft',
    benchmarkBand: '₹4.5 Cr – ₹35 Cr',
    connectivity: '20 min · IGI Airport · Diplomatic & Cultural Core',
    signatureEnclaves: ['Vasant Vihar', 'Panchsheel Park', 'Greater Kailash', 'Chattarpur'],
    enclaveMode: 'locality',
  },
  Gurugram: {
    regionLabel: 'Delhi NCR · Gurugram',
    headline: 'Gurugram — Golf-Course Residences & Low-Density Luxury Towers',
    summary:
      'Home to Fortune 500 regional campuses and India’s most active luxury residential corridor, Gurugram’s Golf Course Road, Extension, and Dwarka Expressway belts deliver institutional-grade amenities and strong resale velocity.',
    appreciation5Yr: '+14.8% p.a.',
    benchmarkRate: '₹19,400 / sq.ft',
    benchmarkBand: '₹2.6 Cr – ₹22 Cr',
    connectivity: '20 min · IGI Terminal 3 · Dwarka Expressway',
    signatureEnclaves: ['Golf Course Road', 'Golf Course Ext.', 'DLF Phase', 'Dwarka Expressway'],
    enclaveMode: 'locality',
  },
  Noida: {
    regionLabel: 'Delhi NCR · Noida',
    headline: 'Noida — Planned Green Sectors & Expressway Sky Residences',
    summary:
      'Distinguished by wide sector boulevards, generous urban tree cover, and direct access to the Noida–Greater Noida Expressway and upcoming Jewar International Airport, Noida draws end-user families seeking contemporary scale.',
    appreciation5Yr: '+12.7% p.a.',
    benchmarkRate: '₹13,200 / sq.ft',
    benchmarkBand: '₹1.6 Cr – ₹10.5 Cr',
    connectivity: 'Noida–Greater Noida Exp. · Aqua & Blue Line Metro',
    signatureEnclaves: ['Sector 150', 'Sector 44', 'Noida Expressway', 'Sector 128'],
    enclaveMode: 'locality',
  },
  'Greater Noida': {
    regionLabel: 'Delhi NCR · Greater Noida',
    headline: 'Greater Noida — Expansive Plotted Estates & Airport Growth Corridor',
    summary:
      'Engineered with low-density residential sectors, championship golf courses, and direct proximity to the Noida International Airport at Jewar, Greater Noida offers spacious plots and resort-scale gated living.',
    appreciation5Yr: '+13.1% p.a.',
    benchmarkRate: '₹8,900 / sq.ft',
    benchmarkBand: '₹95 L – ₹6.5 Cr',
    connectivity: 'Yamuna Expressway · Jewar International Airport Belt',
    signatureEnclaves: ['Jaypee Greens', 'Omega', 'Alpha', 'Yamuna Expressway'],
    enclaveMode: 'locality',
  },
  Ghaziabad: {
    regionLabel: 'Delhi NCR · Ghaziabad',
    headline: 'Ghaziabad — Integrated Townships & Elevated Delhi-Meerut Access',
    summary:
      'Transformed by the Delhi–Meerut Expressway and RapidX regional rail, Ghaziabad’s established western enclaves provide generous family residences with swift daily connectivity into Central Delhi and Noida.',
    appreciation5Yr: '+9.8% p.a.',
    benchmarkRate: '₹8,400 / sq.ft',
    benchmarkBand: '₹90 L – ₹4.5 Cr',
    connectivity: 'Delhi–Meerut Expressway · RRTS RapidX Corridor',
    signatureEnclaves: ['Indirapuram', 'Vaishali', 'Raj Nagar', 'Crossings Republik'],
    enclaveMode: 'locality',
  },
  Faridabad: {
    regionLabel: 'Delhi NCR · Faridabad',
    headline: 'Faridabad — Aravalli Foothill Enclaves & Independent Plots',
    summary:
      'Bordered by the green Aravalli ridge and newly connected to South Delhi and Gurugram via the Surajkund and Delhi–Mumbai Expressway corridors, Faridabad appeals to buyers prioritizing plotted independence and quiet avenues.',
    appreciation5Yr: '+10.4% p.a.',
    benchmarkRate: '₹9,200 / sq.ft',
    benchmarkBand: '₹1.2 Cr – ₹7.5 Cr',
    connectivity: '25 min · South Delhi · Delhi–Mumbai Expressway',
    signatureEnclaves: ['Surajkund', 'Sector 15', 'Greenfields', 'Neharpar'],
    enclaveMode: 'locality',
  },
};

function computeSqFt(property: PublicProperty): number {
  if (property.areaUnit === 'sq.ft') return property.areaValue;
  if (property.areaUnit === 'sq.yd') return property.areaValue * 9;
  if (property.areaUnit === 'acres') return property.areaValue * 43560;
  return property.areaValue * 27000;
}

interface AreaHighlightsSectionProps {
  market: string;
  city: string;
  searchQuery: string;
  properties: PublicProperty[];
  onSelectLocation: (market: string, city: string) => void;
  onSelectLocalityQuery: (query: string) => void;
}

export function AreaHighlightsSection({
  market,
  city,
  searchQuery,
  properties,
  onSelectLocation,
  onSelectLocalityQuery,
}: AreaHighlightsSectionProps) {
  const profile: AreaEditorialProfile = useMemo(() => {
    if (city !== 'all' && CITY_PROFILES[city]) {
      return CITY_PROFILES[city];
    }
    if (market === 'Uttarakhand' || market === 'Delhi NCR') {
      return REGION_PROFILES[market];
    }
    return DEFAULT_OVERVIEW_PROFILE;
  }, [market, city]);

  const metrics = useMemo(() => {
    const totalCount = properties.length;
    const readyCount = properties.filter(
      (p) =>
        p.possessionStatus === 'Ready to Move' ||
        p.possessionStatus === 'Immediate Possession'
    ).length;

    const priced = properties.filter((p) => !p.priceOnRequest && p.priceAmount > 0);
    let priceBandDisplay = profile.benchmarkBand;
    let priceBandSub = 'Corridor benchmark range';

    if (priced.length === 1) {
      priceBandDisplay = formatINR(priced[0].priceAmount);
      priceBandSub = 'Active verified asking price';
    } else if (priced.length > 1) {
      const amounts = priced.map((p) => p.priceAmount).sort((a, b) => a - b);
      priceBandDisplay = `${formatINR(amounts[0])} – ${formatINR(amounts[amounts.length - 1])}`;
      priceBandSub = `Across ${priced.length} priced ${priced.length === 1 ? 'listing' : 'listings'}`;
    }

    const rates = priced
      .map((p) => {
        const sqft = computeSqFt(p);
        return sqft > 0 ? p.priceAmount / sqft : 0;
      })
      .filter((r) => r > 0);

    const avgRateDisplay =
      rates.length > 0
        ? `₹${Math.round(rates.reduce((a, b) => a + b, 0) / rates.length).toLocaleString('en-IN')} / sq.ft`
        : profile.benchmarkRate;
    const avgRateSub =
      rates.length > 0 ? 'Live average across matches' : 'Indicative prime corridor rate';

    return {
      totalCount,
      readyCount,
      priceBandDisplay,
      priceBandSub,
      avgRateDisplay,
      avgRateSub,
    };
  }, [properties, profile]);

  const trimmedQuery = searchQuery.trim();

  return (
    <section
      aria-labelledby="area-highlights-heading"
      className="mb-7 rounded-md border border-[#E7E4DC] bg-[#F4F1EA]/70 p-6 sm:p-7"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* Left Editorial Column */}
        <div className="lg:col-span-7 space-y-4">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#64615A]">
              <span className="font-medium text-[#9A7B4F]">Area Highlights</span>
              <span aria-hidden="true">·</span>
              <span>{profile.regionLabel}</span>
              {trimmedQuery && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#171916]">Focus: {trimmedQuery}</span>
                </>
              )}
            </div>

            <div className="w-8 h-px bg-[#9A7B4F]" />

            <h2
              id="area-highlights-heading"
              className="font-display text-2xl sm:text-[28px] font-medium text-[#171916] leading-snug headline-balance"
            >
              {profile.headline}
            </h2>
          </div>

          <p className="text-sm text-[#3E3C37] leading-relaxed max-w-2xl">
            {profile.summary}
          </p>

          {/* Interactive Micro-Market / Destination Links */}
          <div className="pt-2 border-t border-[#E2DDD1] flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="text-xs text-[#64615A]">
              {profile.enclaveMode === 'city' ? 'Explore corridors:' : 'Signature enclaves:'}
            </span>

            {profile.enclaveMode === 'city' && profile.quickCities ? (
              <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5">
                {profile.quickCities.map((item) => (
                  <button
                    key={item.city}
                    type="button"
                    onClick={() => onSelectLocation(item.market, item.city)}
                    className="inline-flex items-center gap-0.5 text-xs font-medium text-[#0F3D2E] hover:text-[#9A7B4F] transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F3D2E]"
                  >
                    <span>{item.city}</span>
                    <ArrowUpRight className="w-3 h-3" />
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5">
                {profile.signatureEnclaves.map((enclave) => {
                  const isActive = trimmedQuery.toLowerCase() === enclave.toLowerCase();
                  return (
                    <button
                      key={enclave}
                      type="button"
                      onClick={() => onSelectLocalityQuery(isActive ? '' : enclave)}
                      aria-pressed={isActive}
                      className={`text-xs font-medium transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F3D2E] ${
                        isActive
                          ? 'text-[#0F3D2E] underline underline-offset-4 decoration-[#9A7B4F]'
                          : 'text-[#3F3D37] hover:text-[#0F3D2E]'
                      }`}
                    >
                      {enclave}
                    </button>
                  );
                })}
                {market !== 'all' && (
                  <button
                    type="button"
                    onClick={() => onSelectLocation(market, 'all')}
                    className="text-xs text-[#64615A] hover:text-[#171916] transition-colors whitespace-nowrap cursor-pointer ml-1"
                  >
                    All {market} →
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Data-Driven Market Snapshot */}
        <div className="lg:col-span-5 lg:border-l lg:border-[#DFD9CC] lg:pl-7 space-y-4">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-xs font-medium text-[#9A7B4F]">Market Intelligence</span>
            <span className="text-xs text-[#64615A] tabular-nums">
              {metrics.totalCount > 0 ? 'Live inventory & 5-yr data' : 'Corridor benchmarks'}
            </span>
          </div>

          <dl className="grid grid-cols-2 gap-x-5 gap-y-4">
            <div className="border-b border-[#E2DDD1] pb-3">
              <dt className="text-xs text-[#64615A]">Verified Supply</dt>
              <dd className="font-mono text-base sm:text-lg font-medium text-[#171916] mt-0.5 tabular-nums">
                {metrics.totalCount} {metrics.totalCount === 1 ? 'Property' : 'Properties'}
              </dd>
              <div className="text-[11px] text-[#64615A] mt-0.5 tabular-nums">
                {metrics.totalCount > 0
                  ? `${metrics.readyCount} ready for possession`
                  : 'Broaden filters to view'}
              </div>
            </div>

            <div className="border-b border-[#E2DDD1] pb-3">
              <dt className="text-xs text-[#64615A]">5-Yr Appreciation</dt>
              <dd className="font-mono text-base sm:text-lg font-medium text-[#0F3D2E] mt-0.5 tabular-nums">
                {profile.appreciation5Yr}
              </dd>
              <div className="text-[11px] text-[#64615A] mt-0.5">2021–2026 corridor avg.</div>
            </div>

            <div className="border-b border-[#E2DDD1] pb-3">
              <dt className="text-xs text-[#64615A]">Asking Price Band</dt>
              <dd className="font-mono text-sm sm:text-[15px] font-medium text-[#171916] mt-0.5 tabular-nums">
                {metrics.priceBandDisplay}
              </dd>
              <div className="text-[11px] text-[#64615A] mt-0.5">{metrics.priceBandSub}</div>
            </div>

            <div className="border-b border-[#E2DDD1] pb-3">
              <dt className="text-xs text-[#64615A]">Indicative Rate</dt>
              <dd className="font-mono text-sm sm:text-[15px] font-medium text-[#171916] mt-0.5 tabular-nums">
                {metrics.avgRateDisplay}
              </dd>
              <div className="text-[11px] text-[#64615A] mt-0.5">{metrics.avgRateSub}</div>
            </div>
          </dl>

          <div className="text-xs text-[#524F48] leading-relaxed">
            <span className="font-medium text-[#171916]">Connectivity: </span>
            <span>{profile.connectivity}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
