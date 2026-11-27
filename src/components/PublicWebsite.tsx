import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpen,
  Building2,
  Calculator,
  Calendar,
  Check,
  CheckCircle2,
  FileText,
  Filter,
  Globe,
  Landmark,
  LayoutGrid,
  Lock,
  Map as MapIcon,
  MapPin,
  MessageSquare,
  Minus,
  Phone,
  Scale,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { ApiError, apiRequest } from '../lib/api';
import { formatINR, formatShortDate } from '../shared/formatters';
import type { MarketRegion, PropertyCategory, PublicProperty, TransactionType } from '../shared/types';
import {
  AdvisoryToolsView,
  MARKET_INSIGHTS,
  MarketInsightModal,
  type MarketInsightArticle,
} from './AdvisoryToolsView';
import { EmiAndYieldCalculator } from './FinancialCalculators';
import type { AppSection } from './Navbar';
import { PropertyCard } from './PropertyCard';
import { PropertySearchMap } from './PropertySearchMap';

const HERO_IMG = '/src/assets/images/hero_dehradun_villa_1795760707404.jpg';
const IMG_NCR_RES = '/src/assets/images/ncr_luxury_residences_1795760706746.jpg';
const IMG_PLOTS = '/src/assets/images/rishikesh_land_plots_1795760710298.jpg';
const IMG_COMMERCIAL = '/src/assets/images/ncr_commercial_hub_1795760709019.jpg';
const IMG_RESORT = '/src/assets/images/mussoorie_boutique_resort_1795760709835.jpg';

export interface SearchFilters {
  market: string;
  city: string;
  category: string;
  transactionType: string;
  bhk: string;
  maxPrice: string;
  possession: string;
  q: string;
  sort: string;
}

export const DEFAULT_FILTERS: SearchFilters = {
  market: 'all',
  city: 'all',
  category: 'all',
  transactionType: 'all',
  bhk: 'all',
  maxPrice: '',
  possession: 'all',
  q: '',
  sort: 'newest',
};

const CITIES_BY_MARKET: Record<MarketRegion, string[]> = {
  Uttarakhand: ['Dehradun', 'Rishikesh', 'Haridwar', 'Mussoorie'],
  'Delhi NCR': ['Delhi', 'Gurugram', 'Noida', 'Greater Noida', 'Ghaziabad', 'Faridabad'],
};

const CATEGORIES: PropertyCategory[] = [
  'Residential',
  'Commercial',
  'Land / Plots',
  'Villa / Lifestyle',
  'Hospitality',
  'Investment',
];

interface PublicWebsiteProps {
  section: Exclude<AppSection, 'crm' | 'partner-portal'>;
  selectedSlug: string | null;
  filters: SearchFilters;
  onUpdateFilters: (next: SearchFilters, navigateToSearch?: boolean) => void;
  onNavigate: (section: AppSection) => void;
  onSelectProperty: (slug: string) => void;
  onOpenAuth: () => void;
}

export function PublicWebsite({
  section,
  selectedSlug,
  filters,
  onUpdateFilters,
  onNavigate,
  onSelectProperty,
  onOpenAuth,
}: PublicWebsiteProps) {
  const [properties, setProperties] = useState<PublicProperty[]>([]);
  const [loadingProps, setLoadingProps] = useState(true);
  const [propError, setPropError] = useState<string | null>(null);

  const [detailProperty, setDetailProperty] = useState<PublicProperty | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const [compareList, setCompareList] = useState<PublicProperty[]>([]);
  const [compareModalOpen, setCompareModalOpen] = useState(false);
  const [compareNotice, setCompareNotice] = useState<string | null>(null);

  const [savedIdsArray, setSavedIdsArray] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem('aaroh_saved_property_ids');
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem('aaroh_saved_property_ids', JSON.stringify(savedIdsArray));
    } catch {
      // Ignore storage quota errors in restricted frames
    }
  }, [savedIdsArray]);

  const savedIds = useMemo(() => new Set(savedIdsArray), [savedIdsArray]);

  const handleToggleSave = (propertyId: string) => {
    setSavedIdsArray((prev) =>
      prev.includes(propertyId) ? prev.filter((id) => id !== propertyId) : [...prev, propertyId]
    );
  };

  useEffect(() => {
    if (!compareNotice) return;
    const timer = window.setTimeout(() => setCompareNotice(null), 4000);
    return () => window.clearTimeout(timer);
  }, [compareNotice]);

  const compareIds = useMemo(() => new Set(compareList.map((item) => item.id)), [compareList]);
  const compareFull = compareList.length >= 3;

  const handleToggleCompare = (property: PublicProperty) => {
    setCompareList((prev) => {
      const exists = prev.some((item) => item.id === property.id);
      if (exists) {
        const next = prev.filter((item) => item.id !== property.id);
        if (next.length === 0) setCompareModalOpen(false);
        setCompareNotice(null);
        return next;
      }
      if (prev.length >= 3) {
        setCompareNotice('You can compare up to 3 properties at once. Remove one to add another.');
        return prev;
      }
      setCompareNotice(null);
      return [...prev, property];
    });
  };

  const handleRemoveCompare = (propertyId: string) => {
    setCompareList((prev) => {
      const next = prev.filter((item) => item.id !== propertyId);
      if (next.length === 0) setCompareModalOpen(false);
      return next;
    });
    setCompareNotice(null);
  };

  const handleClearCompare = () => {
    setCompareList([]);
    setCompareModalOpen(false);
    setCompareNotice(null);
  };

  // Load published public properties whenever filters change
  useEffect(() => {
    let active = true;
    setLoadingProps(true);
    setPropError(null);
    apiRequest<PublicProperty[]>('/public/properties', {
      query:
        section === 'search'
          ? {
              market: filters.market,
              city: filters.city,
              category: filters.category,
              transactionType: filters.transactionType,
              bhk: filters.bhk,
              maxPrice: filters.maxPrice,
              possession: filters.possession,
              q: filters.q,
              sort: filters.sort,
            }
          : {},
    })
      .then((data) => {
        if (active) setProperties(data);
      })
      .catch((err) => {
        if (active) setPropError(err instanceof Error ? err.message : 'Unable to load properties');
      })
      .finally(() => {
        if (active) setLoadingProps(false);
      });
    return () => {
      active = false;
    };
  }, [section, filters]);

  // Load single property detail
  useEffect(() => {
    if (section !== 'property' || !selectedSlug) {
      setDetailProperty(null);
      return;
    }
    let active = true;
    setLoadingDetail(true);
    apiRequest<PublicProperty>(`/public/properties/${encodeURIComponent(selectedSlug)}`)
      .then((data) => {
        if (active) setDetailProperty(data);
      })
      .catch(() => {
        if (active) setDetailProperty(null);
      })
      .finally(() => {
        if (active) setLoadingDetail(false);
      });
    return () => {
      active = false;
    };
  }, [section, selectedSlug]);

  return (
    <div className="min-h-[calc(100vh-4rem)] flex flex-col bg-white">
      <main className="flex-1">
        {section === 'home' && (
          <HomeView
            properties={properties}
            loading={loadingProps}
            onSearch={(partial) => onUpdateFilters({ ...DEFAULT_FILTERS, ...partial }, true)}
            onSelectProperty={onSelectProperty}
            onNavigate={onNavigate}
            compareIds={compareIds}
            compareFull={compareFull}
            onToggleCompare={handleToggleCompare}
            savedIds={savedIds}
            onToggleSave={handleToggleSave}
          />
        )}

        {section === 'search' && (
          <SearchView
            properties={properties}
            loading={loadingProps}
            error={propError}
            filters={filters}
            mobileFilterOpen={mobileFilterOpen}
            setMobileFilterOpen={setMobileFilterOpen}
            onUpdateFilters={(next) => onUpdateFilters(next, false)}
            onSelectProperty={onSelectProperty}
            compareIds={compareIds}
            compareFull={compareFull}
            onToggleCompare={handleToggleCompare}
            savedIds={savedIds}
            onToggleSave={handleToggleSave}
          />
        )}

        {section === 'property' && (
          <PropertyDetailView
            property={detailProperty}
            loading={loadingDetail}
            onBack={() => onNavigate('search')}
            isCompared={detailProperty ? compareIds.has(detailProperty.id) : false}
            compareDisabled={compareFull}
            onToggleCompare={handleToggleCompare}
            isSaved={detailProperty ? savedIds.has(detailProperty.id) : false}
            onToggleSave={handleToggleSave}
            hasCompareBar={compareList.length > 0 && !compareModalOpen}
          />
        )}

        {section === 'locations' && (
          <LocationsView
            properties={properties}
            onExploreLocation={(market, city) =>
              onUpdateFilters({ ...DEFAULT_FILTERS, market, city }, true)
            }
          />
        )}

        {section === 'advisory' && (
          <AdvisoryToolsView onBrowseProperties={() => onNavigate('search')} />
        )}

        {section === 'partner-apply' && (
          <PartnerApplicationView onOpenAuth={onOpenAuth} />
        )}

        {section === 'about' && (
          <AboutAndPrivacyView onNavigate={onNavigate} onOpenAuth={onOpenAuth} />
        )}
      </main>

      <Footer onNavigate={onNavigate} onOpenAuth={onOpenAuth} />

      {/* Compact Sticky Comparison Dock */}
      {compareList.length > 0 && !compareModalOpen && (
        <div
          role="region"
          aria-label="Property comparison tray"
          className="sticky bottom-0 z-30 bg-slate-900 text-white border-t border-slate-800 shadow-lg"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex items-center gap-2 shrink-0">
                <Scale className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="text-xs sm:text-sm font-medium tabular-nums whitespace-nowrap">
                  Compare ({compareList.length}/3)
                </span>
              </div>

              <div className="hidden md:flex items-center gap-2 min-w-0 overflow-x-auto">
                {compareList.map((item) => (
                  <span
                    key={item.id}
                    className="inline-flex items-center gap-1.5 pl-2.5 pr-1 py-1 rounded-md bg-slate-800 border border-slate-700 text-xs text-slate-200 max-w-[200px]"
                  >
                    <span className="truncate">{item.title}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveCompare(item.id)}
                      aria-label={`Remove ${item.title} from comparison`}
                      className="p-0.5 rounded hover:bg-slate-700 text-slate-400 hover:text-white cursor-pointer shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </span>
                ))}
              </div>

              {compareNotice && (
                <span className="hidden lg:inline text-xs text-amber-300 truncate">{compareNotice}</span>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleClearCompare}
                className="min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() => setCompareModalOpen(true)}
                className="min-h-[40px] px-4 py-1.5 rounded-lg bg-[#0F4C3A] hover:bg-[#14634C] text-white text-xs sm:text-sm font-medium transition-colors whitespace-nowrap cursor-pointer"
              >
                {compareList.length >= 2 ? 'Compare Side-by-Side' : 'Open Comparison'}
              </button>
            </div>
          </div>
          {compareNotice && (
            <div className="lg:hidden px-4 pb-2 text-[11px] text-amber-300">{compareNotice}</div>
          )}
        </div>
      )}

      {compareModalOpen && (
        <PropertyCompareModal
          properties={compareList}
          onClose={() => setCompareModalOpen(false)}
          onRemove={handleRemoveCompare}
          onClear={handleClearCompare}
          onViewProperty={(slug) => {
            setCompareModalOpen(false);
            onSelectProperty(slug);
          }}
          onBrowseMore={() => {
            setCompareModalOpen(false);
            onNavigate('search');
          }}
        />
      )}
    </div>
  );
}

/* ==================== HOME VIEW ==================== */
function HomeView({
  properties,
  loading,
  onSearch,
  onSelectProperty,
  onNavigate,
  compareIds,
  compareFull,
  onToggleCompare,
  savedIds,
  onToggleSave,
}: {
  properties: PublicProperty[];
  loading: boolean;
  onSearch: (partial: Partial<SearchFilters>) => void;
  onSelectProperty: (slug: string) => void;
  onNavigate: (section: AppSection) => void;
  compareIds: Set<string>;
  compareFull: boolean;
  onToggleCompare: (property: PublicProperty) => void;
  savedIds: Set<string>;
  onToggleSave: (propertyId: string) => void;
}) {
  const [heroMarket, setHeroMarket] = useState('all');
  const [heroTx, setHeroTx] = useState('buy');
  const [heroCat, setHeroCat] = useState('all');
  const [heroQ, setHeroQ] = useState('');
  const [activeInsight, setActiveInsight] = useState<MarketInsightArticle | null>(null);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch({
      market: heroMarket,
      transactionType: heroTx,
      category: heroCat,
      q: heroQ.trim(),
    });
  };

  const featuredLocations = [
    {
      name: 'Dehradun',
      market: 'Uttarakhand',
      subtitle: 'Rajpur Road villas, builder floors & institutional plots',
      image: HERO_IMG,
    },
    {
      name: 'Gurugram',
      market: 'Delhi NCR',
      subtitle: 'Golf Course Ext. & Dwarka Exp. luxury apartments',
      image: IMG_NCR_RES,
    },
    {
      name: 'Rishikesh',
      market: 'Uttarakhand',
      subtitle: 'Section 143 converted plots & foothill lifestyle retreats',
      image: IMG_PLOTS,
    },
    {
      name: 'Noida',
      market: 'Delhi NCR',
      subtitle: 'Expressway Grade-A commercial floors & retail assets',
      image: IMG_COMMERCIAL,
    },
    {
      name: 'Mussoorie',
      market: 'Uttarakhand',
      subtitle: 'Landour ridge boutique resorts & heritage estates',
      image: IMG_RESORT,
    },
  ];

  const [highlightMarket, setHighlightMarket] = useState<'all' | 'Uttarakhand' | 'Delhi NCR'>('all');
  const [activeHighlightId, setActiveHighlightId] = useState<string | null>(null);

  const featuredVerified = useMemo(() => {
    const eligible = properties.filter((p) => {
      if (p.verificationStatus !== 'approved' || p.availabilityStatus !== 'available') return false;
      if (highlightMarket !== 'all' && p.market !== highlightMarket) return false;
      return true;
    });
    // Sort by complete 4/4 verification checklist first, then most recently verified
    return [...eligible]
      .sort((a, b) => {
        const scoreA = Object.values(a.checklist).filter(Boolean).length;
        const scoreB = Object.values(b.checklist).filter(Boolean).length;
        if (scoreB !== scoreA) return scoreB - scoreA;
        return new Date(b.verifiedAt || b.publishedAt || b.createdAt).getTime() -
          new Date(a.verifiedAt || a.publishedAt || a.createdAt).getTime();
      })
      .slice(0, 4);
  }, [properties, highlightMarket]);

  const activeHighlight = useMemo(() => {
    if (featuredVerified.length === 0) return null;
    return featuredVerified.find((p) => p.id === activeHighlightId) || featuredVerified[0];
  }, [featuredVerified, activeHighlightId]);

  const availableListings = useMemo(
    () => properties.filter((p) => p.availabilityStatus === 'available').slice(0, 6),
    [properties]
  );

  return (
    <div>
      {/* Hero Section */}
      <section className="relative bg-slate-950 text-white overflow-hidden">
        <div className="absolute inset-0">
          <img
            src={HERO_IMG}
            alt="Hillside contemporary stone and timber villa overlooking Dehradun foothills at golden hour"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover opacity-80"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/55 to-slate-950/35" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-16 sm:pt-20 sm:pb-24 lg:pt-28 lg:pb-28">
          <div className="max-w-3xl space-y-5">
            <p className="text-sm font-medium text-slate-200 tracking-wide">
              Uttarakhand &amp; Delhi NCR · Verified Property Discovery
            </p>
            <h1
              className="font-display font-semibold tracking-tight text-white headline-balance leading-[1.12]"
              style={{ fontSize: 'clamp(2.25rem, 4.4vw, 3.75rem)' }}
            >
              Verified homes, land, and commercial assets across the hills and NCR.
            </h1>
            <p className="text-base sm:text-lg text-slate-200 max-w-2xl leading-relaxed">
              Every listing carries documented ownership or partner authorization, 14-day freshness verification, and jurisdiction-specific RERA disclosure before publication.
            </p>
          </div>

          {/* Responsive Search Form */}
          <form
            onSubmit={handleHeroSearch}
            className="mt-8 sm:mt-10 bg-white rounded-xl p-3 sm:p-4 shadow-xl border border-slate-200 text-slate-900"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
              <div className="lg:col-span-2">
                <label htmlFor="hero-tx" className="block text-xs font-medium text-slate-500 mb-1 px-1">
                  Intent
                </label>
                <select
                  id="hero-tx"
                  value={heroTx}
                  onChange={(e) => setHeroTx(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-sm font-medium text-slate-900 focus:outline-none focus:border-[#0F4C3A]"
                >
                  <option value="buy">Buy</option>
                  <option value="lease">Lease</option>
                  <option value="rent">Rent</option>
                  <option value="all">All Types</option>
                </select>
              </div>

              <div className="lg:col-span-2">
                <label htmlFor="hero-market" className="block text-xs font-medium text-slate-500 mb-1 px-1">
                  Market
                </label>
                <select
                  id="hero-market"
                  value={heroMarket}
                  onChange={(e) => setHeroMarket(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-sm font-medium text-slate-900 focus:outline-none focus:border-[#0F4C3A]"
                >
                  <option value="all">All Markets</option>
                  <option value="Uttarakhand">Uttarakhand</option>
                  <option value="Delhi NCR">Delhi NCR</option>
                </select>
              </div>

              <div className="lg:col-span-3">
                <label htmlFor="hero-cat" className="block text-xs font-medium text-slate-500 mb-1 px-1">
                  Property Category
                </label>
                <select
                  id="hero-cat"
                  value={heroCat}
                  onChange={(e) => setHeroCat(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-sm font-medium text-slate-900 focus:outline-none focus:border-[#0F4C3A]"
                >
                  <option value="all">All Categories</option>
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="lg:col-span-3">
                <label htmlFor="hero-q" className="block text-xs font-medium text-slate-500 mb-1 px-1">
                  Locality, City or Code
                </label>
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="hero-q"
                    type="text"
                    value={heroQ}
                    onChange={(e) => setHeroQ(e.target.value)}
                    placeholder="Rajpur Road, Gurugram, Plot..."
                    className="w-full min-h-[44px] pl-9 pr-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0F4C3A]"
                  />
                </div>
              </div>

              <div className="lg:col-span-2 flex items-end">
                <button
                  type="submit"
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-lg bg-[#0F4C3A] hover:bg-[#0B3B2D] text-white text-sm font-medium transition-colors whitespace-nowrap cursor-pointer"
                >
                  Search Listings
                </button>
              </div>
            </div>
          </form>
        </div>
      </section>

      {/* Operating Commitments Strip (full-width below hero split) */}
      <section className="border-b border-slate-200 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
          <div>
            <div className="font-mono text-2xl font-medium text-slate-900 tabular-nums">14 Days</div>
            <div className="text-xs sm:text-sm text-slate-600 mt-1">Mandatory listing freshness re-verification cycle</div>
          </div>
          <div>
            <div className="font-mono text-2xl font-medium text-slate-900 tabular-nums">10 Min</div>
            <div className="text-xs sm:text-sm text-slate-600 mt-1">First human advisor response SLA during business hours</div>
          </div>
          <div>
            <div className="font-mono text-2xl font-medium text-slate-900 tabular-nums">100%</div>
            <div className="text-xs sm:text-sm text-slate-600 mt-1">Partner listings internally reviewed before publication</div>
          </div>
          <div>
            <div className="font-mono text-2xl font-medium text-slate-900 tabular-nums">2 Regions</div>
            <div className="text-xs sm:text-sm text-slate-600 mt-1">Uttarakhand hill markets &amp; Delhi NCR urban corridors</div>
          </div>
        </div>
      </section>

      {/* Featured Verified Property Highlight Section */}
      <section aria-labelledby="featured-highlight-heading" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 sm:pt-20 pb-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-medium text-[#0F4C3A]">
              4/4 Operational Checks Complete · Freshness Verified
            </p>
            <h2
              id="featured-highlight-heading"
              className="font-display text-2xl sm:text-3xl font-semibold text-slate-900 headline-balance mt-1"
            >
              Featured verified highlights
            </h2>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto">
            {(['all', 'Uttarakhand', 'Delhi NCR'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setHighlightMarket(m);
                  setActiveHighlightId(null);
                }}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  highlightMarket === m
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {m === 'all' ? 'All Verified' : m}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="h-[420px] rounded-xl bg-slate-100 animate-pulse border border-slate-200" />
        ) : activeHighlight ? (
          <div className="space-y-5">
            {/* Primary 2-Column Editorial Spotlight Card */}
            <article className="bg-white border border-slate-200 rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
              <div className="lg:col-span-7 relative bg-slate-100 min-h-[260px] sm:min-h-[340px]">
                {activeHighlight.media[0] ? (
                  <img
                    src={activeHighlight.media[0].url}
                    alt={activeHighlight.media[0].caption || activeHighlight.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-slate-400">
                    <Building2 className="w-10 h-10" />
                  </div>
                )}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/85 via-slate-950/40 to-transparent px-5 py-4 text-white">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-200">
                    <span className="font-medium text-white">Verified &amp; Approved</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">Checked {formatShortDate(activeHighlight.verifiedAt)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{activeHighlight.locality}, {activeHighlight.city}</span>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between gap-6">
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                    <span className="font-mono text-slate-700">{activeHighlight.propertyCode}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-[#0F4C3A]">{activeHighlight.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{activeHighlight.sourceLabel}</span>
                  </div>

                  <h3 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900 leading-snug headline-balance">
                    {activeHighlight.title}
                  </h3>

                  <p className="text-sm text-slate-600 leading-relaxed line-clamp-3">
                    {activeHighlight.description}
                  </p>

                  <dl className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-100">
                    <div>
                      <dt className="text-xs text-slate-500">Guide Price</dt>
                      <dd className="font-mono text-lg font-semibold text-slate-900 tabular-nums mt-0.5">
                        {formatINR(activeHighlight.priceAmount, activeHighlight.priceOnRequest)}
                        {!activeHighlight.priceOnRequest && activeHighlight.transactionType !== 'buy' && (
                          <span className="text-xs font-sans font-normal text-slate-500"> / mo</span>
                        )}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-slate-500">Area &amp; Possession</dt>
                      <dd className="text-sm font-medium text-slate-900 tabular-nums mt-0.5">
                        {activeHighlight.areaValue.toLocaleString('en-IN')} {activeHighlight.areaUnit} · {activeHighlight.possessionStatus}
                      </dd>
                    </div>
                  </dl>

                  <div className="pt-3 border-t border-slate-100 flex items-start gap-2 text-xs text-slate-600">
                    <ShieldCheck className="w-4 h-4 text-[#0F4C3A] shrink-0 mt-0.5" />
                    <span>
                      {Object.values(activeHighlight.checklist).filter(Boolean).length}/4 operational checks verified
                      {activeHighlight.reraAuthority ? ` · ${activeHighlight.reraAuthority}` : ''}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => onSelectProperty(activeHighlight.slug)}
                      className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-lg bg-[#0F4C3A] hover:bg-[#0B3B2D] text-white text-sm font-medium transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <span>Inspect Verified Listing</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleCompare(activeHighlight)}
                      disabled={compareFull && !compareIds.has(activeHighlight.id)}
                      aria-pressed={compareIds.has(activeHighlight.id)}
                      className={`inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-lg text-sm font-medium border transition-colors whitespace-nowrap ${
                        compareIds.has(activeHighlight.id)
                          ? 'bg-emerald-50 border-[#0F4C3A] text-[#0F4C3A] hover:bg-emerald-100/70 cursor-pointer'
                          : compareFull
                            ? 'bg-slate-50 border-slate-200 text-slate-400 cursor-not-allowed'
                            : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50 cursor-pointer'
                      }`}
                    >
                      {compareIds.has(activeHighlight.id) ? (
                        <Check className="w-4 h-4" />
                      ) : (
                        <Scale className="w-4 h-4" />
                      )}
                      <span>{compareIds.has(activeHighlight.id) ? 'In Compare' : 'Compare'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleSave(activeHighlight.id)}
                      aria-pressed={savedIds.has(activeHighlight.id)}
                      className={`inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 py-2.5 rounded-lg text-sm font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                        savedIds.has(activeHighlight.id)
                          ? 'bg-emerald-50 border-[#0F4C3A] text-[#0F4C3A] hover:bg-emerald-100/70'
                          : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <Bookmark
                        className={`w-4 h-4 ${
                          savedIds.has(activeHighlight.id) ? 'fill-[#0F4C3A]' : ''
                        }`}
                      />
                      <span>{savedIds.has(activeHighlight.id) ? 'Saved' : 'Save'}</span>
                    </button>
                  </div>
                  <span className="text-xs text-slate-500 font-mono tabular-nums">
                    Valid until {formatShortDate(activeHighlight.nextVerificationAt)}
                  </span>
                </div>
              </div>
            </article>

            {/* Selectable Verified Highlights Strip */}
            {featuredVerified.length > 1 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {featuredVerified.map((item) => {
                  const isSelected = item.id === activeHighlight.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveHighlightId(item.id)}
                      className={`text-left p-3.5 rounded-xl border transition-colors flex items-center gap-3.5 cursor-pointer min-h-[76px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F4C3A] ${
                        isSelected
                          ? 'border-[#0F4C3A] bg-[#0F4C3A]/[0.04]'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="w-14 h-14 rounded-lg overflow-hidden bg-slate-100 shrink-0">
                        {item.media[0] ? (
                          <img
                            src={item.media[0].url}
                            alt={item.title}
                            referrerPolicy="no-referrer"
                            loading="lazy"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-slate-400">
                            <Building2 className="w-5 h-5" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs text-slate-500 truncate">
                          {item.city} · Verified
                        </div>
                        <div className="text-sm font-semibold text-slate-900 truncate mt-0.5">
                          {item.title}
                        </div>
                        <div className="font-mono text-xs text-[#0F4C3A] font-medium tabular-nums mt-0.5">
                          {formatINR(item.priceAmount, item.priceOnRequest)}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <div className="border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500 bg-slate-50">
            No verified highlight properties available for this market right now.
          </div>
        )}
      </section>

      {/* Featured Verified Listings */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900 headline-balance">
              Verified active inventory
            </h2>
            <p className="text-sm sm:text-base text-slate-600 mt-2 max-w-2xl">
              Direct company mandates, developer allocations, and approved channel partner properties across Uttarakhand and Delhi NCR.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onSearch({})}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0F4C3A] hover:underline whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
          >
            <span>Browse all listings</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-96 rounded-xl bg-slate-100 animate-pulse border border-slate-200" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {availableListings.map((prop) => (
              <PropertyCard
                key={prop.id}
                property={prop}
                onSelect={onSelectProperty}
                isCompared={compareIds.has(prop.id)}
                compareDisabled={compareFull}
                onToggleCompare={onToggleCompare}
                isSaved={savedIds.has(prop.id)}
                onToggleSave={onToggleSave}
              />
            ))}
          </div>
        )}
      </section>

      {/* Featured Locations Bento Grid */}
      <section className="bg-slate-50 border-y border-slate-200 py-14 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900 headline-balance">
                Priority markets across North India
              </h2>
              <p className="text-sm sm:text-base text-slate-600 mt-2 max-w-2xl">
                Distinct regulatory checklists for Uttarakhand hill land-use and Delhi NCR multi-state RERA jurisdictions.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('locations')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0F4C3A] hover:underline whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
            >
              <span>View location guides</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-5">
            {featuredLocations.map((loc, idx) => (
              <button
                key={loc.name}
                type="button"
                onClick={() => onSearch({ market: loc.market, city: loc.name })}
                className={`group relative rounded-xl overflow-hidden text-left border border-slate-200 min-h-[220px] flex flex-col justify-end p-5 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F4C3A] ${
                  idx < 2 ? 'lg:col-span-3 min-h-[260px]' : 'lg:col-span-2'
                }`}
              >
                <img
                  src={loc.image}
                  alt={`${loc.name} real estate`}
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/35 to-transparent" />
                <div className="relative text-white space-y-1">
                  <div className="text-xs text-slate-200">{loc.market}</div>
                  <div className="font-display text-xl font-semibold">{loc.name}</div>
                  <div className="text-xs text-slate-200 line-clamp-2">{loc.subtitle}</div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Buyer Advisory Services, Financial Tools & Market Insights */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 border-b border-slate-200">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div className="max-w-2xl">
            <div className="text-xs font-semibold uppercase tracking-wider text-[#0F4C3A] mb-2">
              Advisory Desks &amp; Planning Tools
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900 headline-balance">
              Home loan support, NRI desk, and micro-market intelligence
            </h2>
            <p className="text-sm sm:text-base text-slate-600 mt-2">
              Go beyond search with EMI &amp; stamp-duty calculators, FEMA-compliant NRI guidance, and territory-specific due-diligence briefings.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('advisory')}
            className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-lg bg-[#0F4C3A] hover:bg-[#0B3B2D] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start md:self-auto"
          >
            <Calculator className="w-4 h-4" />
            <span>Open Calculators &amp; Advisory</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-12">
          {[
            {
              icon: Landmark,
              title: 'Home Loan & EMI Desk',
              desc: 'Compare EMI scenarios, LTV structures, and regional stamp duty before booking sanction appointments with partner banks.',
              cta: 'Calculate EMI & Stamp Duty',
            },
            {
              icon: Globe,
              title: 'Dedicated NRI Investment Desk',
              desc: 'Structured NRE/NRO acquisition workflows, live video property walkthroughs, and Power of Attorney checklists for overseas buyers.',
              cta: 'Book NRI Consultation',
            },
            {
              icon: ShieldCheck,
              title: 'RERA & Section 143 Verification',
              desc: 'Jurisdiction-specific reviews across UKRERA, HRERA, UPRERA, Delhi RERA, and Uttarakhand residential land conversion orders.',
              cta: 'Explore Due Diligence',
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.title}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-6 flex flex-col justify-between gap-5"
              >
                <div className="space-y-2.5">
                  <div className="w-10 h-10 rounded-lg bg-white border border-slate-200 text-[#0F4C3A] flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-display text-lg font-semibold text-slate-900">{card.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{card.desc}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('advisory')}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0F4C3A] hover:underline self-start cursor-pointer"
                >
                  <span>{card.cta}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>

        <div className="space-y-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-600">
              <BookOpen className="w-4 h-4 text-[#0F4C3A]" />
              <span>Market Insights &amp; Buyer Briefings</span>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('advisory')}
              className="text-xs font-medium text-[#0F4C3A] hover:underline cursor-pointer"
            >
              View all tools &amp; guides
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {MARKET_INSIGHTS.map((article) => (
              <article
                key={article.id}
                className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col justify-between gap-4 hover:border-slate-300 transition-colors"
              >
                <div className="space-y-2">
                  <div className="text-xs text-slate-500">
                    <span className="font-medium text-[#0F4C3A]">{article.category}</span>
                    {' · '}
                    <span>{article.readTime}</span>
                  </div>
                  <h3 className="font-display text-base font-semibold text-slate-900 leading-snug">
                    {article.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed line-clamp-3">
                    {article.summary}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveInsight(article)}
                  className="inline-flex items-center gap-1.5 min-h-[38px] text-xs font-medium text-[#0F4C3A] hover:underline self-start cursor-pointer"
                >
                  <span>Read Briefing</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Editorial Governance & Channel Partner CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          <div className="lg:col-span-5 space-y-4">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900 headline-balance">
              Built for verified brokerage operations, not unmoderated classifieds.
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              We separate legal property ownership from listing management, enforce internal verification before publication, and protect buyer privacy under India&apos;s DPDP framework.
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate('partner-apply')}
                className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[#0F4C3A] hover:bg-[#0B3B2D] text-white text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
              >
                Apply as Channel Partner
              </button>
              <button
                type="button"
                onClick={() => onNavigate('about')}
                className="min-h-[44px] px-5 py-2.5 rounded-lg border border-slate-300 text-slate-800 hover:bg-slate-50 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
              >
                Read Verification Standards
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 divide-y divide-slate-200 border-t border-b border-slate-200">
            {[
              {
                num: '01.',
                title: 'Ownership & Source Attribution',
                desc: 'Every listing clearly identifies whether it is company-owned, direct-owner mandate, developer-authorised, or verified channel-partner inventory.',
              },
              {
                num: '02.',
                title: 'Mandatory Internal Approval Queue',
                desc: 'Channel partners can submit drafts with authority letters and land-use records, but no external partner can publish directly without Operations sign-off.',
              },
              {
                num: '03.',
                title: 'Jurisdiction-Specific RERA & Land-Use Fields',
                desc: 'Separate tracking for UKRERA, UPRERA, HRERA, Delhi RERA, and Uttarakhand Section 143 residential conversion status — paired with clear independent due-diligence notices.',
              },
              {
                num: '04.',
                title: 'Consent-First Lead Routing & Privacy',
                desc: 'Enquiries record unbundled DPDP consent versions and preferred channels, automatically routing to territory advisors with a 10-minute response SLA.',
              },
            ].map((item) => (
              <div key={item.num} className="py-5 flex gap-4 sm:gap-6">
                <span className="font-mono text-sm font-medium text-[#0F4C3A] shrink-0 pt-0.5">{item.num}</span>
                <div>
                  <h3 className="text-base font-semibold text-slate-900">{item.title}</h3>
                  <p className="text-sm text-slate-600 mt-1 leading-relaxed">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <MarketInsightModal
        article={activeInsight}
        onClose={() => setActiveInsight(null)}
        onBookAdvisory={() => onNavigate('advisory')}
      />
    </div>
  );
}

/* ==================== SEARCH & DISCOVERY VIEW ==================== */
function SearchView({
  properties,
  loading,
  error,
  filters,
  mobileFilterOpen,
  setMobileFilterOpen,
  onUpdateFilters,
  onSelectProperty,
  compareIds,
  compareFull,
  onToggleCompare,
  savedIds,
  onToggleSave,
}: {
  properties: PublicProperty[];
  loading: boolean;
  error: string | null;
  filters: SearchFilters;
  mobileFilterOpen: boolean;
  setMobileFilterOpen: (open: boolean) => void;
  onUpdateFilters: (next: SearchFilters) => void;
  onSelectProperty: (slug: string) => void;
  compareIds: Set<string>;
  compareFull: boolean;
  onToggleCompare: (property: PublicProperty) => void;
  savedIds: Set<string>;
  onToggleSave: (propertyId: string) => void;
}) {
  const [viewMode, setViewMode] = useState<'grid' | 'map'>('grid');
  const [savedOnly, setSavedOnly] = useState(false);

  const displayedProperties = useMemo(
    () => (savedOnly ? properties.filter((p) => savedIds.has(p.id)) : properties),
    [properties, savedOnly, savedIds]
  );

  const availableCities =
    filters.market === 'Uttarakhand'
      ? CITIES_BY_MARKET.Uttarakhand
      : filters.market === 'Delhi NCR'
        ? CITIES_BY_MARKET['Delhi NCR']
        : [...CITIES_BY_MARKET.Uttarakhand, ...CITIES_BY_MARKET['Delhi NCR']];

  const activeFilterCount = [
    filters.market !== 'all',
    filters.city !== 'all',
    filters.category !== 'all',
    filters.transactionType !== 'all',
    filters.bhk !== 'all',
    Boolean(filters.maxPrice),
    filters.possession !== 'all',
    Boolean(filters.q),
  ].filter(Boolean).length;

  const filterForm = (
    <div className="space-y-5">
      <div>
        <label htmlFor="f-q" className="block text-xs font-medium text-slate-600 mb-1.5">
          Keyword, Locality or Property Code
        </label>
        <input
          id="f-q"
          type="text"
          value={filters.q}
          onChange={(e) => onUpdateFilters({ ...filters, q: e.target.value })}
          placeholder="Search locality, title, AE-UK..."
          className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#0F4C3A]"
        />
      </div>

      <div>
        <label htmlFor="f-tx" className="block text-xs font-medium text-slate-600 mb-1.5">
          Transaction Type
        </label>
        <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 rounded-lg">
          {(['all', 'buy', 'lease', 'rent'] as const).map((tx) => (
            <button
              key={tx}
              type="button"
              onClick={() => onUpdateFilters({ ...filters, transactionType: tx })}
              className={`min-h-[38px] text-xs font-medium rounded-md transition-colors cursor-pointer ${
                filters.transactionType === tx
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tx === 'all' ? 'All' : tx.charAt(0).toUpperCase() + tx.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label htmlFor="f-market" className="block text-xs font-medium text-slate-600 mb-1.5">
          Market Region
        </label>
        <select
          id="f-market"
          value={filters.market}
          onChange={(e) => onUpdateFilters({ ...filters, market: e.target.value, city: 'all' })}
          className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white text-slate-900 focus:outline-none focus:border-[#0F4C3A]"
        >
          <option value="all">All Markets (Uttarakhand &amp; Delhi NCR)</option>
          <option value="Uttarakhand">Uttarakhand</option>
          <option value="Delhi NCR">Delhi NCR</option>
        </select>
      </div>

      <div>
        <label htmlFor="f-city" className="block text-xs font-medium text-slate-600 mb-1.5">
          City / Zone
        </label>
        <select
          id="f-city"
          value={filters.city}
          onChange={(e) => onUpdateFilters({ ...filters, city: e.target.value })}
          className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white text-slate-900 focus:outline-none focus:border-[#0F4C3A]"
        >
          <option value="all">All Cities</option>
          {availableCities.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="f-category" className="block text-xs font-medium text-slate-600 mb-1.5">
          Property Category
        </label>
        <select
          id="f-category"
          value={filters.category}
          onChange={(e) => onUpdateFilters({ ...filters, category: e.target.value })}
          className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white text-slate-900 focus:outline-none focus:border-[#0F4C3A]"
        >
          <option value="all">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="f-bhk" className="block text-xs font-medium text-slate-600 mb-1.5">
          Bedrooms (BHK)
        </label>
        <select
          id="f-bhk"
          value={filters.bhk}
          onChange={(e) => onUpdateFilters({ ...filters, bhk: e.target.value })}
          className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white text-slate-900 focus:outline-none focus:border-[#0F4C3A]"
        >
          <option value="all">Any Configuration</option>
          <option value="2">2 BHK</option>
          <option value="3">3 BHK</option>
          <option value="4">4+ BHK</option>
        </select>
      </div>

      <div>
        <label htmlFor="f-budget" className="block text-xs font-medium text-slate-600 mb-1.5">
          Maximum Budget (INR)
        </label>
        <select
          id="f-budget"
          value={filters.maxPrice}
          onChange={(e) => onUpdateFilters({ ...filters, maxPrice: e.target.value })}
          className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white text-slate-900 focus:outline-none focus:border-[#0F4C3A]"
        >
          <option value="">No Maximum</option>
          <option value="15000000">Up to ₹1.5 Cr</option>
          <option value="30000000">Up to ₹3.0 Cr</option>
          <option value="50000000">Up to ₹5.0 Cr</option>
          <option value="100000000">Up to ₹10.0 Cr</option>
        </select>
      </div>

      <div>
        <label htmlFor="f-possession" className="block text-xs font-medium text-slate-600 mb-1.5">
          Possession Status
        </label>
        <select
          id="f-possession"
          value={filters.possession}
          onChange={(e) => onUpdateFilters({ ...filters, possession: e.target.value })}
          className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white text-slate-900 focus:outline-none focus:border-[#0F4C3A]"
        >
          <option value="all">Any Status</option>
          <option value="Ready to Move">Ready to Move</option>
          <option value="Immediate Possession">Immediate Possession</option>
          <option value="Under Construction">Under Construction</option>
          <option value="New Launch">New Launch</option>
        </select>
      </div>

      {activeFilterCount > 0 && (
        <button
          type="button"
          onClick={() => onUpdateFilters(DEFAULT_FILTERS)}
          className="w-full min-h-[44px] px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          Reset All Filters
        </button>
      )}
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900">
            Verified Properties
          </h1>
          <p className="text-sm text-slate-600 mt-1 tabular-nums">
            Showing {displayedProperties.length} {savedOnly ? 'saved' : 'published'}{' '}
            {displayedProperties.length === 1 ? 'listing' : 'listings'} · Filters sync to shareable URL
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={() => setMobileFilterOpen(true)}
            className="lg:hidden inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-800 bg-white hover:bg-slate-50 cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}</span>
          </button>

          <button
            type="button"
            onClick={() => setSavedOnly((prev) => !prev)}
            aria-pressed={savedOnly}
            className={`inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-lg border text-xs sm:text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
              savedOnly
                ? 'bg-[#0F4C3A] border-[#0F4C3A] text-white'
                : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-50'
            }`}
          >
            <Bookmark className={`w-4 h-4 ${savedOnly ? 'fill-white' : ''}`} />
            <span className="tabular-nums">Saved ({savedIds.size})</span>
          </button>

          <div
            role="group"
            aria-label="Search results layout"
            className="inline-flex rounded-lg border border-slate-300 bg-slate-50 p-0.5"
          >
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-pressed={viewMode === 'grid'}
              className={`inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-md text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                viewMode === 'grid'
                  ? 'bg-white text-slate-900 shadow-xs border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
              <span>Grid</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('map')}
              aria-pressed={viewMode === 'map'}
              className={`inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-md text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                viewMode === 'map'
                  ? 'bg-[#0F4C3A] text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <MapIcon className="w-4 h-4" />
              <span>Map View</span>
            </button>
          </div>

          <select
            aria-label="Sort listings"
            value={filters.sort}
            onChange={(e) => onUpdateFilters({ ...filters, sort: e.target.value })}
            className="min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white text-slate-900 focus:outline-none focus:border-[#0F4C3A]"
          >
            <option value="newest">Sort: Recently Verified</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Desktop Sidebar Filters */}
        <aside className="hidden lg:block lg:col-span-3 border border-slate-200 rounded-xl p-5 bg-white sticky top-20">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 mb-4 pb-3 border-b border-slate-100">
            <Filter className="w-4 h-4 text-[#0F4C3A]" />
            <span>Refine Search</span>
          </div>
          {filterForm}
        </aside>

        {/* Listings Grid or Map View */}
        <div className="lg:col-span-9">
          {error && (
            <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800 mb-6">
              {error}
            </div>
          )}

          {loading ? (
            viewMode === 'map' ? (
              <div className="h-[460px] rounded-xl bg-slate-100 animate-pulse border border-slate-200" />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-96 rounded-xl bg-slate-100 animate-pulse border border-slate-200" />
                ))}
              </div>
            )
          ) : displayedProperties.length === 0 ? (
            <div className="border border-slate-200 rounded-xl p-10 text-center space-y-3 bg-slate-50">
              <Building2 className="w-8 h-8 text-slate-400 mx-auto" />
              <h2 className="font-display text-xl font-semibold text-slate-900">
                {savedOnly ? 'No saved properties match these filters' : 'No verified listings match these filters'}
              </h2>
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                {savedOnly
                  ? 'Save properties with the Bookmark button on any listing card to build your shortlist, or switch back to all listings.'
                  : 'Try broadening your budget band, city, or property category to explore active Uttarakhand and Delhi NCR inventory.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  if (savedOnly) {
                    setSavedOnly(false);
                  } else {
                    onUpdateFilters(DEFAULT_FILTERS);
                  }
                }}
                className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[#0F4C3A] text-white text-sm font-medium hover:bg-[#0B3B2D] cursor-pointer"
              >
                {savedOnly ? 'Show All Listings' : 'Clear Filters'}
              </button>
            </div>
          ) : viewMode === 'map' ? (
            <PropertySearchMap
              properties={displayedProperties}
              marketFilter={filters.market}
              cityFilter={filters.city}
              onSelectProperty={onSelectProperty}
              compareIds={compareIds}
              compareFull={compareFull}
              onToggleCompare={onToggleCompare}
              savedIds={savedIds}
              onToggleSave={onToggleSave}
              onSwitchToGrid={() => setViewMode('grid')}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {displayedProperties.map((prop) => (
                <PropertyCard
                  key={prop.id}
                  property={prop}
                  onSelect={onSelectProperty}
                  isCompared={compareIds.has(prop.id)}
                  compareDisabled={compareFull}
                  onToggleCompare={onToggleCompare}
                  isSaved={savedIds.has(prop.id)}
                  onToggleSave={onToggleSave}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFilterOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setMobileFilterOpen(false)}
          />
          <div className="relative ml-auto w-full max-w-sm bg-white h-full overflow-y-auto p-5 shadow-2xl flex flex-col">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 mb-5">
              <h2 className="font-display text-lg font-semibold text-slate-900">Filter Properties</h2>
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                aria-label="Close filters"
                className="w-11 h-11 inline-flex items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1">{filterForm}</div>
            <div className="pt-4 mt-6 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="w-full min-h-[44px] py-2.5 px-4 rounded-lg bg-[#0F4C3A] text-white text-sm font-medium"
              >
                Show {properties.length} Results
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ==================== PROPERTY DETAIL VIEW ==================== */
function PropertyDetailView({
  property,
  loading,
  onBack,
  isCompared,
  compareDisabled,
  onToggleCompare,
  isSaved,
  onToggleSave,
  hasCompareBar,
}: {
  property: PublicProperty | null;
  loading: boolean;
  onBack: () => void;
  isCompared: boolean;
  compareDisabled: boolean;
  onToggleCompare: (property: PublicProperty) => void;
  isSaved: boolean;
  onToggleSave: (propertyId: string) => void;
  hasCompareBar: boolean;
}) {
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const [actionMode, setActionMode] = useState<'website_enquiry' | 'website_callback' | 'website_visit' | 'brochure'>(
    'website_enquiry'
  );
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [preferredChannel, setPreferredChannel] = useState<'whatsapp' | 'phone' | 'email'>('whatsapp');
  const [preferredVisitDate, setPreferredVisitDate] = useState('');
  const [enquiryConsent, setEnquiryConsent] = useState(false);
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submittedResult, setSubmittedResult] = useState<{
    leadNumber: string;
    assignedAdvisor: string;
    slaMinutes: number;
  } | null>(null);

  useEffect(() => {
    setActivePhotoIdx(0);
    setSubmittedResult(null);
    setFormError(null);
  }, [property?.id]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="h-96 rounded-xl bg-slate-100 animate-pulse" />
      </div>
    );
  }

  if (!property) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-2xl font-semibold text-slate-900">Listing Not Available</h1>
        <p className="text-sm text-slate-600">This property may have been unpublished, archived, or does not exist.</p>
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[#0F4C3A] text-white text-sm font-medium cursor-pointer"
        >
          Back to Verified Listings
        </button>
      </div>
    );
  }

  const isUnavailable = property.availabilityStatus !== 'available';
  const activeMedia = property.media[activePhotoIdx] || property.media[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!enquiryConsent) {
      setFormError('Please confirm explicit consent so our advisor can respond to your property enquiry.');
      return;
    }
    setSubmitting(true);
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const res = await apiRequest<{
        leadNumber: string;
        assignedAdvisor: string;
        slaMinutes: number;
      }>('/public/enquiries', {
        method: 'POST',
        body: {
          propertyId: property.id,
          enquiryType: actionMode === 'brochure' ? 'website_enquiry' : actionMode,
          name: name.trim(),
          mobile: mobile.trim(),
          email: email.trim() || undefined,
          message:
            actionMode === 'brochure'
              ? `Requested verified brochure & dossier. ${message.trim()}`
              : message.trim(),
          preferredChannel,
          preferredVisitDate: actionMode === 'website_visit' ? preferredVisitDate : undefined,
          consent: {
            purpose:
              actionMode === 'website_visit'
                ? 'schedule_site_visit'
                : actionMode === 'website_callback'
                  ? 'callback_request'
                  : 'respond_to_property_enquiry',
            channels:
              preferredChannel === 'whatsapp'
                ? ['whatsapp', 'phone']
                : preferredChannel === 'phone'
                  ? ['phone']
                  : ['email', 'phone'],
            marketingOptIn: marketingConsent,
            noticeVersion: 'privacy-2026-01',
            accepted: true,
          },
          attribution: {
            utmSource: urlParams.get('utm_source') || 'website',
            utmCampaign: urlParams.get('utm_campaign') || undefined,
            landingUrl: window.location.pathname,
            market: property.market,
          },
        },
      });
      setSubmittedResult(res);
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Could not submit enquiry. Please check your details.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 min-h-[44px] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Search Results</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onToggleSave(property.id)}
            aria-pressed={isSaved}
            className={`inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-lg text-sm font-medium border transition-colors whitespace-nowrap cursor-pointer ${
              isSaved
                ? 'bg-emerald-50 border-[#0F4C3A] text-[#0F4C3A] hover:bg-emerald-100/70'
                : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-50'
            }`}
          >
            <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-[#0F4C3A]' : ''}`} />
            <span>{isSaved ? 'Saved' : 'Save Shortlist'}</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleCompare(property)}
            disabled={compareDisabled && !isCompared}
            aria-pressed={isCompared}
            className={`inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-lg text-sm font-medium border transition-colors whitespace-nowrap ${
              isCompared
                ? 'bg-[#0F4C3A] border-[#0F4C3A] text-white hover:bg-[#0B3B2D] cursor-pointer'
                : compareDisabled
                  ? 'bg-slate-50 border-slate-200 text-slate-400 cursor-not-allowed'
                  : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-50 cursor-pointer'
            }`}
          >
            {isCompared ? <Check className="w-4 h-4" /> : <Scale className="w-4 h-4" />}
            <span>{isCompared ? 'Added to Compare' : 'Add to Compare'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
        {/* Left Content Column */}
        <div className="lg:col-span-8 space-y-8">
          {/* Header & Meta */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
              <span className="font-mono text-slate-700">{property.propertyCode}</span>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-[#0F4C3A]">{property.category}</span>
              <span aria-hidden="true">·</span>
              <span>{property.subtype}</span>
              <span aria-hidden="true">·</span>
              <span>{property.sourceLabel}</span>
            </div>

            <h1 className="font-display text-2xl sm:text-4xl font-semibold text-slate-900 headline-balance leading-tight">
              {property.title}
            </h1>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
              <div className="flex items-start gap-1.5 text-sm text-slate-600">
                <MapPin className="w-4 h-4 mt-0.5 shrink-0 text-slate-400" />
                <span>{property.publicAddressLabel}</span>
              </div>
              <div className="text-left sm:text-right">
                <div className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                  {formatINR(property.priceAmount, property.priceOnRequest)}
                  {!property.priceOnRequest && property.transactionType !== 'buy' && (
                    <span className="text-sm font-sans font-normal text-slate-500"> / month</span>
                  )}
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  {property.negotiable ? 'Negotiable commercial terms' : 'Fixed price'} · Status:{' '}
                  <span className={isUnavailable ? 'text-amber-700 font-medium' : 'text-emerald-700 font-medium'}>
                    {property.availabilityStatus.replace('_', ' ')}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Photo Gallery */}
          <div className="space-y-3">
            <div className="aspect-16/10 w-full rounded-xl overflow-hidden bg-slate-100 border border-slate-200">
              {activeMedia ? (
                <img
                  src={activeMedia.url}
                  alt={activeMedia.caption || property.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-400">No Media</div>
              )}
            </div>
            {property.media.length > 1 && (
              <div className="flex gap-3 overflow-x-auto pb-1">
                {property.media.map((m, idx) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setActivePhotoIdx(idx)}
                    className={`w-24 h-16 rounded-lg overflow-hidden shrink-0 border-2 cursor-pointer ${
                      idx === activePhotoIdx ? 'border-[#0F4C3A]' : 'border-transparent opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img src={m.url} alt={m.caption} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Key Specifications Table */}
          <section className="border-t border-slate-200 pt-6">
            <h2 className="font-display text-xl font-semibold text-slate-900 mb-4">Property Specifications</h2>
            <dl className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-5 text-sm">
              <div>
                <dt className="text-xs text-slate-500">Built-up / Plot Area</dt>
                <dd className="font-mono font-medium text-slate-900 tabular-nums mt-0.5">
                  {property.areaValue.toLocaleString('en-IN')} {property.areaUnit}
                </dd>
              </div>
              {property.bedrooms !== undefined && (
                <div>
                  <dt className="text-xs text-slate-500">Configuration</dt>
                  <dd className="font-medium text-slate-900 mt-0.5 tabular-nums">
                    {property.bedrooms} BHK{property.bathrooms ? ` · ${property.bathrooms} Baths` : ''}
                  </dd>
                </div>
              )}
              <div>
                <dt className="text-xs text-slate-500">Possession</dt>
                <dd className="font-medium text-slate-900 mt-0.5">{property.possessionStatus}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Furnishing</dt>
                <dd className="font-medium text-slate-900 mt-0.5">{property.furnishing}</dd>
              </div>
              {property.totalFloors !== undefined && (
                <div>
                  <dt className="text-xs text-slate-500">Floor Level</dt>
                  <dd className="font-mono font-medium text-slate-900 tabular-nums mt-0.5">
                    {property.floorNo === 0 ? 'Ground' : `Floor ${property.floorNo}`} of {property.totalFloors}
                  </dd>
                </div>
              )}
              {property.landUseStatus && (
                <div>
                  <dt className="text-xs text-slate-500">Land Use &amp; Conversion</dt>
                  <dd className="font-medium text-slate-900 mt-0.5">{property.landUseStatus}</dd>
                </div>
              )}
              {property.hospitalityStatus && (
                <div>
                  <dt className="text-xs text-slate-500">Hospitality Status</dt>
                  <dd className="font-medium text-slate-900 mt-0.5">{property.hospitalityStatus}</dd>
                </div>
              )}
              <div>
                <dt className="text-xs text-slate-500">Market / Pin Code</dt>
                <dd className="font-mono text-slate-900 tabular-nums mt-0.5">
                  {property.market} · {property.pincode}
                </dd>
              </div>
            </dl>
          </section>

          {/* Description & Amenities */}
          <section className="border-t border-slate-200 pt-6 space-y-5">
            <div>
              <h2 className="font-display text-xl font-semibold text-slate-900 mb-3">Overview</h2>
              <p className="text-sm sm:text-base text-slate-700 leading-relaxed">{property.description}</p>
            </div>

            {property.amenities.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold text-slate-900 mb-2">Key Features &amp; Infrastructure</h3>
                <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm text-slate-700">
                  {property.amenities.map((am) => (
                    <span key={am} className="inline-flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#0F4C3A] shrink-0" />
                      <span>{am}</span>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Location Precision Map Panel (PRD 7.1 & 8.3) */}
          <section className="border-t border-slate-200 pt-6 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-xl font-semibold text-slate-900">Location Context</h2>
              <span className="text-xs font-mono text-slate-600 tabular-nums">
                {property.publicLocationPrecision === 'approximate' ? 'Approximate Zone' : 'Verified Pin'} ·{' '}
                {property.latitude.toFixed(2)}°N, {property.longitude.toFixed(2)}°E
              </span>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 flex flex-col sm:flex-row items-start sm:items-center gap-5">
              <svg
                viewBox="0 0 220 120"
                className="w-full sm:w-56 h-32 rounded-lg border border-slate-200 bg-white shrink-0"
                role="img"
                aria-label={`Location zone map for ${property.locality}, ${property.city}`}
              >
                <path d="M0 30 H220 M0 70 H220 M60 0 V120 M150 0 V120" stroke="#E2E8F0" strokeWidth="1" />
                <path d="M15 95 Q85 65 135 55 T205 22" fill="none" stroke="#CBD5E1" strokeWidth="3" />
                {property.publicLocationPrecision === 'approximate' ? (
                  <>
                    <circle cx="115" cy="58" r="28" fill="#0F4C3A" fillOpacity="0.12" stroke="#0F4C3A" strokeDasharray="4 3" />
                    <circle cx="115" cy="58" r="4" fill="#0F4C3A" />
                  </>
                ) : (
                  <>
                    <circle cx="115" cy="58" r="8" fill="#0F4C3A" fillOpacity="0.2" />
                    <circle cx="115" cy="58" r="4.5" fill="#0F4C3A" />
                  </>
                )}
              </svg>
              <div className="space-y-1.5 text-sm">
                <div className="font-semibold text-slate-900">
                  {property.locality}, {property.city}, {property.state}
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {property.publicLocationPrecision === 'approximate'
                    ? 'Exact street address and parcel boundaries are role-restricted to protect owner privacy and are shared after verified buyer enquiry.'
                    : `Address verified: ${property.publicAddressLabel}`}
                </p>
              </div>
            </div>
          </section>

          {/* Embedded Home Loan EMI & Investment Yield Calculator for Sale Listings */}
          {!property.priceOnRequest && property.transactionType === 'buy' && property.priceAmount > 0 && (
            <EmiAndYieldCalculator
              initialPrice={property.priceAmount}
              initialMarket={property.market}
              initialCity={property.city}
              compact
              onRequestLoanAssistance={
                !isUnavailable
                  ? (summary) => {
                      setActionMode('website_enquiry');
                      setMessage(summary);
                      const panel = document.getElementById('property-enquiry-panel');
                      if (panel) panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }
                  : undefined
              }
            />
          )}

          {/* Verification, RERA & Legal Compliance Card (PRD 8.3 & 15) */}
          <section className="border border-slate-200 rounded-xl p-5 bg-slate-50 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <ShieldCheck className="w-4 h-4 text-[#0F4C3A]" />
              <span>Verification &amp; Regulatory Disclosure</span>
            </div>
            <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <dt className="text-slate-500">Listing Source</dt>
                <dd className="font-medium text-slate-900 mt-0.5">{property.sourceLabel}</dd>
              </div>
              <div>
                <dt className="text-slate-500">RERA / Authority Reference</dt>
                <dd className="font-mono text-slate-900 mt-0.5 break-all">
                  {property.reraProjectNo || 'Applicability Under Review'}
                </dd>
                {property.reraAuthority && <dd className="text-slate-500 mt-0.5">{property.reraAuthority}</dd>}
              </div>
              <div>
                <dt className="text-slate-500">Freshness Verification</dt>
                <dd className="font-mono text-slate-900 mt-0.5 tabular-nums">
                  Verified {formatShortDate(property.verifiedAt)}
                </dd>
                <dd className="text-slate-500 mt-0.5 tabular-nums">
                  Next check {formatShortDate(property.nextVerificationAt)}
                </dd>
              </div>
            </dl>
            <p className="text-xs text-slate-500 pt-2 border-t border-slate-200 leading-relaxed">
              Compliance Notice: Internal operational verification confirms listing authorization and pricing freshness at the time of review. It does not constitute legal title certification, guaranteed investment return, or a substitute for independent legal due diligence by the buyer.
            </p>
          </section>
        </div>

        {/* Right Sticky Enquiry / Callback / Site Visit Panel */}
        <aside
          id="property-enquiry-panel"
          className="lg:col-span-4 lg:sticky lg:top-20 border border-slate-200 rounded-xl p-5 sm:p-6 bg-white space-y-5"
        >
          {isUnavailable ? (
            <div className="space-y-3 py-2">
              <div className="flex items-center gap-2 text-amber-800 font-semibold text-sm">
                <Lock className="w-4 h-4" />
                <span>Not Accepting Active Enquiries</span>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                This listing is currently marked <strong>{property.availabilityStatus.replace('_', ' ')}</strong>. Per platform policy, unavailable listings cannot accept active enquiries.
              </p>
              <button
                type="button"
                onClick={onBack}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-lg bg-[#0F4C3A] text-white text-sm font-medium hover:bg-[#0B3B2D] cursor-pointer"
              >
                Explore Available Alternatives
              </button>
            </div>
          ) : submittedResult ? (
            <div className="space-y-4 py-2">
              <div className="flex items-center gap-2 text-emerald-800 font-semibold text-base">
                <CheckCircle2 className="w-5 h-5 text-emerald-700" />
                <span>Enquiry Registered</span>
              </div>
              <p className="text-sm text-slate-700 leading-relaxed">
                Reference <span className="font-mono font-medium text-slate-900">{submittedResult.leadNumber}</span> has been routed to{' '}
                <strong>{submittedResult.assignedAdvisor}</strong>. Expected first contact within{' '}
                <span className="font-mono tabular-nums">{submittedResult.slaMinutes} minutes</span> during business hours.
              </p>
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600">
                Your explicit communication consent (notice version <span className="font-mono">privacy-2026-01</span>) has been logged in our CRM compliance registry.
              </div>
              <button
                type="button"
                onClick={() => {
                  setSubmittedResult(null);
                  setMessage('');
                }}
                className="w-full min-h-[44px] px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Submit Another Request
              </button>
            </div>
          ) : (
            <>
              <div>
                <h2 className="font-display text-xl font-semibold text-slate-900">Connect with an Advisor</h2>
                <p className="text-xs text-slate-500 mt-1">
                  Routed directly to our {property.market} advisory desk
                </p>
              </div>

              {/* Action Mode Segmented Buttons */}
              <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-lg">
                {[
                  { id: 'website_enquiry', label: 'Enquire', icon: MessageSquare },
                  { id: 'website_callback', label: 'Call Request', icon: Phone },
                  { id: 'website_visit', label: 'Site Visit', icon: Calendar },
                  { id: 'brochure', label: 'Brochure', icon: FileText },
                ].map((tab) => {
                  const Icon = tab.icon;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActionMode(tab.id as typeof actionMode)}
                      className={`inline-flex items-center justify-center gap-1.5 min-h-[40px] px-2.5 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                        actionMode === tab.id
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {formError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                  {formError}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-3.5">
                <div>
                  <label htmlFor="enq-name" className="block text-xs font-medium text-slate-700 mb-1">
                    Full Name *
                  </label>
                  <input
                    id="enq-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your full name"
                    className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#0F4C3A]"
                  />
                </div>

                <div>
                  <label htmlFor="enq-mobile" className="block text-xs font-medium text-slate-700 mb-1">
                    Indian Mobile Number *
                  </label>
                  <input
                    id="enq-mobile"
                    type="tel"
                    required
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    placeholder="+91 98XXX XXXXX"
                    className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#0F4C3A]"
                  />
                </div>

                <div>
                  <label htmlFor="enq-email" className="block text-xs font-medium text-slate-700 mb-1">
                    Email Address (Optional)
                  </label>
                  <input
                    id="enq-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#0F4C3A]"
                  />
                </div>

                {actionMode === 'website_visit' && (
                  <div>
                    <label htmlFor="enq-visit-date" className="block text-xs font-medium text-slate-700 mb-1">
                      Preferred Visit Date &amp; Time *
                    </label>
                    <input
                      id="enq-visit-date"
                      type="datetime-local"
                      required
                      value={preferredVisitDate}
                      onChange={(e) => setPreferredVisitDate(e.target.value)}
                      className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#0F4C3A]"
                    />
                  </div>
                )}

                <div>
                  <label htmlFor="enq-channel" className="block text-xs font-medium text-slate-700 mb-1">
                    Preferred Channel
                  </label>
                  <select
                    id="enq-channel"
                    value={preferredChannel}
                    onChange={(e) => setPreferredChannel(e.target.value as 'whatsapp' | 'phone' | 'email')}
                    className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white text-slate-900 focus:outline-none focus:border-[#0F4C3A]"
                  >
                    <option value="whatsapp">WhatsApp &amp; Phone</option>
                    <option value="phone">Phone Call Only</option>
                    <option value="email">Email Preferred</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="enq-msg" className="block text-xs font-medium text-slate-700 mb-1">
                    Requirement Notes
                  </label>
                  <textarea
                    id="enq-msg"
                    rows={2}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Share timeline, preferred floorplan, or questions…"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#0F4C3A]"
                  />
                </div>

                {/* Unbundled Explicit DPDP Consent Checkboxes (PRD Section 15) */}
                <div className="space-y-2.5 pt-1">
                  <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={enquiryConsent}
                      onChange={(e) => setEnquiryConsent(e.target.checked)}
                      className="mt-0.5 w-4 h-4 accent-[#0F4C3A] shrink-0"
                    />
                    <span>
                      <strong>Required:</strong> I consent to Aaroh Estates contacting me via my chosen channel to respond to this property enquiry under Privacy Notice <span className="font-mono">privacy-2026-01</span>.
                    </span>
                  </label>

                  <label className="flex items-start gap-2.5 text-xs text-slate-500 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={marketingConsent}
                      onChange={(e) => setMarketingConsent(e.target.checked)}
                      className="mt-0.5 w-4 h-4 accent-[#0F4C3A] shrink-0"
                    />
                    <span>
                      Optional: Send me curated updates on newly verified properties in {property.market}. (You may withdraw consent anytime.)
                    </span>
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[46px] py-2.5 px-4 rounded-lg bg-[#0F4C3A] hover:bg-[#0B3B2D] disabled:opacity-60 text-white text-sm font-medium transition-colors cursor-pointer"
                >
                  {submitting
                    ? 'Submitting…'
                    : actionMode === 'website_visit'
                      ? 'Request Site Visit'
                      : actionMode === 'website_callback'
                        ? 'Request Callback'
                        : actionMode === 'brochure'
                          ? 'Request Verified Brochure'
                          : 'Send Property Enquiry'}
                </button>
              </form>
            </>
          )}
        </aside>
      </div>

      {/* Floating Inquire on WhatsApp Action Button */}
      {(() => {
        const configuredPhone = (
          import.meta.env.VITE_WHATSAPP_ADVISORY_NUMBER as string | undefined
        )?.replace(/\D/g, '');
        const whatsappPhone =
          configuredPhone && configuredPhone.length >= 10
            ? configuredPhone
            : property.market === 'Uttarakhand'
              ? '919837044551'
              : '919810011223';

        const whatsappTemplate = isUnavailable
          ? `Hello Aaroh Estates Advisory Desk, I am enquiring about "${property.title}" (Code: ${property.propertyCode}, ID: ${property.id}) in ${property.locality}, ${property.city}. Could you please share its current availability or similar verified options?`
          : `Hello Aaroh Estates Advisory Desk, I would like to inquire about "${property.title}" (Code: ${property.propertyCode}, ID: ${property.id}) in ${property.locality}, ${property.city}. Could you please share the verified details and available slots for a site visit?`;

        const whatsappHref = `https://wa.me/${whatsappPhone}?text=${encodeURIComponent(whatsappTemplate)}`;

        return (
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Inquire on WhatsApp about ${property.title} (${property.propertyCode})`}
            title={`WhatsApp enquiry pre-filled for ${property.title} (${property.propertyCode})`}
            className={`fixed right-4 sm:right-6 z-40 inline-flex items-center gap-2.5 min-h-[48px] px-4 sm:px-5 py-2.5 rounded-full bg-[#128C7E] hover:bg-[#0E7468] text-white text-sm font-medium shadow-lg border border-white/15 transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#128C7E] whitespace-nowrap ${
              hasCompareBar ? 'bottom-20' : 'bottom-5 sm:bottom-6'
            }`}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-5 h-5 shrink-0"
              aria-hidden="true"
            >
              <path d="M3 21l1.65-3.8a9 9 0 1 1 3.4 2.9L3 21" />
              <path d="M9 10a.5.5 0 0 0 1 0V9a.5.5 0 0 0-1 0v1a5 5 0 0 0 5 5h1a.5.5 0 0 0 0-1h-1a.5.5 0 0 0 0 1" />
            </svg>
            <span>Inquire on WhatsApp</span>
          </a>
        );
      })()}
    </div>
  );
}

/* ==================== LOCATIONS GUIDE VIEW ==================== */
function LocationsView({
  properties,
  onExploreLocation,
}: {
  properties: PublicProperty[];
  onExploreLocation: (market: string, city: string) => void;
}) {
  const guides = [
    {
      market: 'Uttarakhand',
      authority: 'Uttarakhand RERA (UKRERA) · MDDA / HRDA · Section 143 Land Conversion',
      summary:
        'High-demand second homes, residential plots, gated hillside villas, and hospitality assets across Dehradun, Rishikesh, Haridwar, and Mussoorie. All land/plot listings require explicit land-use and conversion disclosure.',
      cities: [
        { name: 'Dehradun', focus: 'Rajpur Road villas, Sahastradhara builder floors, IT Park apartments' },
        { name: 'Rishikesh', focus: 'Tapovan & Shivpuri residential plots, wellness hospitality' },
        { name: 'Mussoorie', focus: 'Landour ridge boutique resorts, heritage holiday estates' },
        { name: 'Haridwar', focus: 'Sidcul highway commercial plots & residential townships' },
      ],
    },
    {
      market: 'Delhi NCR',
      authority: 'HRERA (Haryana) · UPRERA (Uttar Pradesh) · Delhi RERA',
      summary:
        'High-volume urban residential apartments, independent builder floors, Grade-A office floorplates, and pre-leased retail across multiple state RERA authorities.',
      cities: [
        { name: 'Gurugram', focus: 'Golf Course Extension & Dwarka Expressway luxury residences' },
        { name: 'Noida', focus: 'Noida Expressway Grade-A offices, IT/ITES & high-rise homes' },
        { name: 'Greater Noida', focus: 'Sector 150 residential & commercial retail corridors' },
        { name: 'Delhi', focus: 'South Delhi freehold builder floors & commercial spaces' },
      ],
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-12">
      <div className="max-w-3xl space-y-3">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-slate-900 headline-balance">
          Uttarakhand &amp; Delhi NCR Location Guides
        </h1>
        <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
          Explore verified listings by city and review the regional authority and documentation taxonomy applicable to each jurisdiction.
        </p>
      </div>

      <div className="space-y-10">
        {guides.map((g) => (
          <section key={g.market} className="border border-slate-200 rounded-xl p-6 sm:p-8 bg-white space-y-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-100 pb-5">
              <div>
                <div className="text-xs font-medium text-[#0F4C3A]">{g.authority}</div>
                <h2 className="font-display text-2xl font-semibold text-slate-900 mt-1">{g.market}</h2>
                <p className="text-sm text-slate-600 mt-2 max-w-3xl leading-relaxed">{g.summary}</p>
              </div>
              <button
                type="button"
                onClick={() => onExploreLocation(g.market, 'all')}
                className="min-h-[44px] px-4 py-2 rounded-lg bg-[#0F4C3A] text-white text-sm font-medium hover:bg-[#0B3B2D] whitespace-nowrap shrink-0 cursor-pointer self-start md:self-auto"
              >
                View All {g.market}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {g.cities.map((c) => {
                const count = properties.filter((p) => p.city === c.name).length;
                return (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => onExploreLocation(g.market, c.name)}
                    className="text-left p-4 rounded-lg border border-slate-200 hover:border-[#0F4C3A] bg-slate-50/70 hover:bg-white transition-colors space-y-1.5 cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-900">{c.name}</span>
                      <span className="font-mono text-xs text-slate-500 tabular-nums">{count} live</span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{c.focus}</p>
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

/* ==================== PARTNER APPLICATION VIEW ==================== */
function PartnerApplicationView({ onOpenAuth }: { onOpenAuth: () => void }) {
  const [legalName, setLegalName] = useState('');
  const [primaryContact, setPrimaryContact] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [partnerType, setPartnerType] = useState('Brokerage');
  const [reraRegistrationNo, setReraRegistrationNo] = useState('');
  const [reraAuthority, setReraAuthority] = useState('Uttarakhand RERA (UKRERA)');
  const [pan, setPan] = useState('');
  const [gstin, setGstin] = useState('');
  const [selectedCities, setSelectedCities] = useState<string[]>(['Dehradun']);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  const allCities = ['Dehradun', 'Rishikesh', 'Mussoorie', 'Haridwar', 'Gurugram', 'Noida', 'Greater Noida', 'Delhi'];

  const toggleCity = (city: string) => {
    setSelectedCities((prev) => (prev.includes(city) ? prev.filter((c) => c !== city) : [...prev, city]));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await apiRequest<{ id: string }>('/partners/applications', {
        method: 'POST',
        body: {
          legalName,
          displayName: legalName,
          partnerType,
          primaryContact,
          email,
          mobile,
          serviceCities: selectedCities,
          pan,
          gstin: gstin || undefined,
          reraRegistrationNo,
          reraAuthority,
        },
      });
      setSubmittedId(res.id);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to submit partner application.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
      <div className="space-y-3 mb-8">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-slate-900 headline-balance">
          Channel Partner Registration
        </h1>
        <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
          Approved real-estate brokerages and consultants receive dedicated portal logins to submit inventory, upload authorization evidence, and track verification status within a 1-business-day SLA.
        </p>
        <p className="text-xs text-slate-500">
          Already an approved partner?{' '}
          <button type="button" onClick={onOpenAuth} className="text-[#0F4C3A] font-medium hover:underline cursor-pointer">
            Sign in to the Partner Portal
          </button>
          .
        </p>
      </div>

      {submittedId ? (
        <div className="border border-emerald-200 bg-emerald-50 rounded-xl p-6 space-y-3">
          <div className="flex items-center gap-2 text-emerald-900 font-semibold">
            <CheckCircle2 className="w-5 h-5" />
            <span>Partner Application Submitted</span>
          </div>
          <p className="text-sm text-emerald-900/90 leading-relaxed">
            Application <span className="font-mono font-medium">{submittedId}</span> is now queued in our Admin Partner Directory for RERA and agreement review. Once approved, your team can submit listings through the scoped Partner Portal.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="border border-slate-200 rounded-xl p-6 sm:p-8 bg-white space-y-5">
          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800">{error}</div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="pa-legal" className="block text-xs font-medium text-slate-700 mb-1">
                Legal Business Name *
              </label>
              <input
                id="pa-legal"
                type="text"
                required
                value={legalName}
                onChange={(e) => setLegalName(e.target.value)}
                placeholder="e.g. Shivalik Realty Advisors LLP"
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label htmlFor="pa-type" className="block text-xs font-medium text-slate-700 mb-1">
                Partner Type
              </label>
              <select
                id="pa-type"
                value={partnerType}
                onChange={(e) => setPartnerType(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
              >
                <option value="Brokerage">Brokerage</option>
                <option value="Channel Agency">Channel Agency</option>
                <option value="Independent Consultant">Independent Consultant</option>
              </select>
            </div>

            <div>
              <label htmlFor="pa-contact" className="block text-xs font-medium text-slate-700 mb-1">
                Primary Contact Person *
              </label>
              <input
                id="pa-contact"
                type="text"
                required
                value={primaryContact}
                onChange={(e) => setPrimaryContact(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label htmlFor="pa-mobile" className="block text-xs font-medium text-slate-700 mb-1">
                Mobile Number (India) *
              </label>
              <input
                id="pa-mobile"
                type="tel"
                required
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                placeholder="+91 98XXX XXXXX"
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label htmlFor="pa-email" className="block text-xs font-medium text-slate-700 mb-1">
                Business Email *
              </label>
              <input
                id="pa-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label htmlFor="pa-rera" className="block text-xs font-medium text-slate-700 mb-1">
                RERA Agent Registration No. *
              </label>
              <input
                id="pa-rera"
                type="text"
                required
                value={reraRegistrationNo}
                onChange={(e) => setReraRegistrationNo(e.target.value)}
                placeholder="e.g. UKREA04240000182"
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono"
              />
            </div>

            <div>
              <label htmlFor="pa-auth" className="block text-xs font-medium text-slate-700 mb-1">
                RERA Jurisdiction
              </label>
              <select
                id="pa-auth"
                value={reraAuthority}
                onChange={(e) => setReraAuthority(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
              >
                <option value="Uttarakhand RERA (UKRERA)">Uttarakhand RERA (UKRERA)</option>
                <option value="Haryana RERA (HRERA Gurugram)">Haryana RERA (HRERA Gurugram)</option>
                <option value="Uttar Pradesh RERA (UPRERA)">Uttar Pradesh RERA (UPRERA)</option>
                <option value="Delhi RERA">Delhi RERA</option>
              </select>
            </div>

            <div>
              <label htmlFor="pa-pan" className="block text-xs font-medium text-slate-700 mb-1">
                PAN (Masked on Storage)
              </label>
              <input
                id="pa-pan"
                type="text"
                value={pan}
                onChange={(e) => setPan(e.target.value)}
                placeholder="ABCDE1234F"
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono uppercase"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="pa-gst" className="block text-xs font-medium text-slate-700 mb-1">
                GSTIN (Optional)
              </label>
              <input
                id="pa-gst"
                type="text"
                value={gstin}
                onChange={(e) => setGstin(e.target.value)}
                placeholder="05AAHCH8821K1Z4"
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono uppercase"
              />
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-700 mb-2">Service Cities</span>
            <div className="flex flex-wrap gap-2">
              {allCities.map((city) => {
                const selected = selectedCities.includes(city);
                return (
                  <button
                    key={city}
                    type="button"
                    onClick={() => toggleCity(city)}
                    className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#0F4C3A] text-white border-[#0F4C3A]'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {city}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[46px] px-6 py-2.5 rounded-lg bg-[#0F4C3A] hover:bg-[#0B3B2D] disabled:opacity-60 text-white text-sm font-medium cursor-pointer"
            >
              {submitting ? 'Submitting Application…' : 'Submit Partner Application'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

/* ==================== ABOUT, DPDP PRIVACY & COMPLIANCE VIEW ==================== */
function AboutAndPrivacyView({
  onNavigate,
  onOpenAuth,
}: {
  onNavigate: (section: AppSection) => void;
  onOpenAuth: () => void;
}) {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-12">
      <div className="space-y-4">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-slate-900 headline-balance">
          About Aaroh Estates &amp; Governance Standards
        </h1>
        <p className="text-base text-slate-600 leading-relaxed">
          Aaroh Estates combines a public verified real-estate discovery website with a single operational CRM and a controlled Channel Partner Portal across Uttarakhand and Delhi NCR.
        </p>
      </div>

      <section className="space-y-4 border-t border-slate-200 pt-8">
        <h2 className="font-display text-2xl font-semibold text-slate-900">
          Listing Verification &amp; Legal Due Diligence
        </h2>
        <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
          Every property published on Aaroh Estates undergoes an internal operational verification workflow confirming ownership or partner authorization, pricing freshness, RERA jurisdiction fields (UKRERA, HRERA, UPRERA, Delhi RERA), and land-use conversion details for Uttarakhand plots. Listings are re-confirmed every 14 days.
        </p>
        <p className="text-sm text-slate-600 leading-relaxed">
          Important Disclaimer: Platform verification checks do not replace independent legal title verification, technical inspection, or statutory due diligence. Aaroh Estates does not collect online token money, escrow payments, or imply guaranteed investment returns.
        </p>
      </section>

      <section className="space-y-4 border-t border-slate-200 pt-8">
        <h2 className="font-display text-2xl font-semibold text-slate-900">
          Privacy Notice &amp; DPDP Compliance (privacy-2026-01)
        </h2>
        <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
          In alignment with India&apos;s Digital Personal Data Protection (DPDP) Rules, 2025, every enquiry captures explicit, unbundled consent recording purpose, approved channels (phone, WhatsApp, email), notice version, and timestamp. Promotional marketing updates are strictly optional and separate from enquiry responses.
        </p>
        <p className="text-sm text-slate-600 leading-relaxed">
          Contacts may withdraw consent or request Do Not Contact (DNC) suppression at any time. Call recording remains disabled by default unless separately authorized under applicable notice and retention controls.
        </p>
      </section>

      <div className="flex flex-wrap gap-3 pt-2">
        <button
          type="button"
          onClick={() => onNavigate('search')}
          className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[#0F4C3A] text-white text-sm font-medium hover:bg-[#0B3B2D] cursor-pointer"
        >
          Browse Verified Listings
        </button>
        <button
          type="button"
          onClick={onOpenAuth}
          className="min-h-[44px] px-5 py-2.5 rounded-lg border border-slate-300 text-slate-800 text-sm font-medium hover:bg-slate-50 cursor-pointer"
        >
          Team &amp; Partner Sign In
        </button>
      </div>
    </div>
  );
}

/* ==================== QUIET FOOTER ==================== */
function Footer({
  onNavigate,
  onOpenAuth,
}: {
  onNavigate: (section: AppSection) => void;
  onOpenAuth: () => void;
}) {
  return (
    <footer className="border-t border-slate-200 bg-slate-50 text-slate-600">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        <div className="space-y-2.5">
          <div className="font-display text-lg font-semibold text-slate-900">Aaroh Estates</div>
          <p className="text-xs leading-relaxed text-slate-600">
            Verified residential, commercial, land/plot, villa, and hospitality brokerage platform operating across Uttarakhand and Delhi NCR.
          </p>
        </div>

        <div className="space-y-2 text-xs">
          <div className="font-semibold text-slate-900">Discovery</div>
          <ul className="space-y-1.5">
            <li>
              <button type="button" onClick={() => onNavigate('search')} className="hover:text-slate-900 cursor-pointer">
                All Verified Properties
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('locations')} className="hover:text-slate-900 cursor-pointer">
                Uttarakhand &amp; Delhi NCR Guides
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('advisory')} className="hover:text-slate-900 cursor-pointer">
                EMI Calculator &amp; NRI Advisory
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('partner-apply')} className="hover:text-slate-900 cursor-pointer">
                Channel Partner Registration
              </button>
            </li>
          </ul>
        </div>

        <div className="space-y-2 text-xs">
          <div className="font-semibold text-slate-900">Operations</div>
          <ul className="space-y-1.5">
            <li>
              <button type="button" onClick={onOpenAuth} className="hover:text-slate-900 cursor-pointer">
                Internal CRM Sign In
              </button>
            </li>
            <li>
              <button type="button" onClick={onOpenAuth} className="hover:text-slate-900 cursor-pointer">
                Partner Portal Sign In
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('about')} className="hover:text-slate-900 cursor-pointer">
                Privacy (DPDP) &amp; RERA Notice
              </button>
            </li>
          </ul>
        </div>

        <div className="space-y-2 text-xs">
          <div className="font-semibold text-slate-900">Advisory Desks</div>
          <p className="leading-relaxed">
            Uttarakhand Desk: Rajpur Road, Dehradun 248009
            <br />
            NCR Desk: Golf Course Ext. Road, Gurugram 122102
          </p>
        </div>
      </div>

      <div className="border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>© 2026 Aaroh Estates. All rights reserved.</span>
          <span>Platform verification does not replace independent legal due diligence.</span>
        </div>
      </div>
    </footer>
  );
}

/* ==================== SIDE-BY-SIDE COMPARISON MODAL ==================== */
function normalizeAreaToSqFt(areaValue: number, areaUnit: PublicProperty['areaUnit']): number {
  switch (areaUnit) {
    case 'sq.yd':
      return areaValue * 9;
    case 'acres':
      return areaValue * 43560;
    case 'bigha':
      return areaValue * 27000;
    case 'sq.ft':
    default:
      return areaValue;
  }
}

function formatTransactionLabel(tx: TransactionType): string {
  if (tx === 'buy') return 'For Sale';
  if (tx === 'lease') return 'For Lease';
  return 'For Rent';
}

function formatAvailabilityLabel(status: PublicProperty['availabilityStatus']): string {
  return status.replace('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function PropertyCompareModal({
  properties,
  onClose,
  onRemove,
  onClear,
  onViewProperty,
  onBrowseMore,
}: {
  properties: PublicProperty[];
  onClose: () => void;
  onRemove: (propertyId: string) => void;
  onClear: () => void;
  onViewProperty: (slug: string) => void;
  onBrowseMore: () => void;
}) {
  const [showDifferencesOnly, setShowDifferencesOnly] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const metrics = useMemo(() => {
    const hasMultiple = properties.length > 1;

    // Price comparison: highlight lowest price only when 2+ non-POR listings share the same transaction basis
    const priced = properties.filter((p) => !p.priceOnRequest && p.priceAmount > 0);
    const sameTxBasis =
      priced.length >= 2 &&
      priced.every((p) => (p.transactionType === 'buy') === (priced[0].transactionType === 'buy'));
    const pricedValues = priced.map((p) => p.priceAmount);
    const minPrice = sameTxBasis ? Math.min(...pricedValues) : null;
    const maxPrice = sameTxBasis ? Math.max(...pricedValues) : null;
    const priceVaries =
      hasMultiple &&
      new Set(
        properties.map((p) => (p.priceOnRequest ? 'POR' : `${p.transactionType}:${p.priceAmount}`))
      ).size > 1;

    // Normalized area comparison (sq.ft)
    const areaMap = new Map<string, number>();
    properties.forEach((p) => {
      areaMap.set(p.id, normalizeAreaToSqFt(p.areaValue, p.areaUnit));
    });
    const areaValues = Array.from(areaMap.values());
    const maxSqFt = hasMultiple && areaValues.length > 0 ? Math.max(...areaValues) : null;
    const minSqFt = hasMultiple && areaValues.length > 0 ? Math.min(...areaValues) : null;
    const mixedAreaUnits = new Set(properties.map((p) => p.areaUnit)).size > 1;
    const areaVaries = hasMultiple && minSqFt !== null && maxSqFt !== null && minSqFt !== maxSqFt;

    // Price per sq.ft for sale properties with transparent pricing
    const rateMap = new Map<string, number | null>();
    properties.forEach((p) => {
      const sqFt = areaMap.get(p.id) || 0;
      if (!p.priceOnRequest && p.transactionType === 'buy' && p.priceAmount > 0 && sqFt > 0) {
        rateMap.set(p.id, Math.round(p.priceAmount / sqFt));
      } else {
        rateMap.set(p.id, null);
      }
    });
    const validRates = Array.from(rateMap.values()).filter((v): v is number => v !== null);
    const minRate = validRates.length >= 2 ? Math.min(...validRates) : null;
    const maxRate = validRates.length >= 2 ? Math.max(...validRates) : null;
    const rateVaries =
      hasMultiple &&
      new Set(properties.map((p) => rateMap.get(p.id) ?? 'na')).size > 1;

    // Amenities matrix (union sorted with differing amenities first)
    const amenitySet = new Set<string>();
    properties.forEach((p) => p.amenities.forEach((a) => amenitySet.add(a)));
    const amenityRows = Array.from(amenitySet)
      .map((amenity) => {
        const includedCount = properties.filter((p) => p.amenities.includes(amenity)).length;
        const differs = hasMultiple && includedCount > 0 && includedCount < properties.length;
        return { amenity, includedCount, differs };
      })
      .sort((a, b) => {
        if (a.differs !== b.differs) return a.differs ? -1 : 1;
        if (b.includedCount !== a.includedCount) return b.includedCount - a.includedCount;
        return a.amenity.localeCompare(b.amenity);
      });

    const amenityCounts = properties.map((p) => p.amenities.length);
    const maxAmenityCount = hasMultiple ? Math.max(...amenityCounts) : null;
    const minAmenityCount = hasMultiple ? Math.min(...amenityCounts) : null;
    const amenityCountVaries =
      hasMultiple && maxAmenityCount !== null && minAmenityCount !== null && maxAmenityCount !== minAmenityCount;

    return {
      hasMultiple,
      sameTxBasis,
      minPrice,
      maxPrice,
      priceVaries,
      areaMap,
      maxSqFt,
      minSqFt,
      mixedAreaUnits,
      areaVaries,
      rateMap,
      minRate,
      maxRate,
      rateVaries,
      amenityRows,
      maxAmenityCount,
      amenityCountVaries,
    };
  }, [properties]);

  interface SpecRow {
    id: string;
    label: string;
    values: string[];
    differs: boolean;
    mono?: boolean;
  }

  const makeRow = (id: string, label: string, values: string[], mono = false): SpecRow => ({
    id,
    label,
    values,
    differs: properties.length > 1 && new Set(values).size > 1,
    mono,
  });

  const commercialSpecRows: SpecRow[] = [
    makeRow(
      'tx',
      'Transaction Type',
      properties.map((p) => formatTransactionLabel(p.transactionType))
    ),
    makeRow(
      'negotiable',
      'Commercial Terms',
      properties.map((p) => (p.negotiable ? 'Negotiable' : 'Fixed Price'))
    ),
    makeRow(
      'availability',
      'Availability',
      properties.map((p) => formatAvailabilityLabel(p.availabilityStatus))
    ),
  ];

  const configurationRows: SpecRow[] = [
    makeRow(
      'category',
      'Category & Subtype',
      properties.map((p) => `${p.category} · ${p.subtype}`)
    ),
    makeRow(
      'config',
      'Configuration',
      properties.map((p) => {
        const parts: string[] = [];
        if (p.bedrooms) parts.push(`${p.bedrooms} BHK`);
        if (p.bathrooms) parts.push(`${p.bathrooms} Bath`);
        return parts.length > 0 ? parts.join(' · ') : 'Not applicable';
      })
    ),
    makeRow(
      'possession',
      'Possession Status',
      properties.map((p) => p.possessionStatus)
    ),
    makeRow(
      'furnishing',
      'Furnishing',
      properties.map((p) => p.furnishing)
    ),
    ...(properties.some((p) => p.floorNo !== undefined || p.totalFloors !== undefined)
      ? [
          makeRow(
            'floors',
            'Floor Details',
            properties.map((p) =>
              p.floorNo !== undefined && p.totalFloors !== undefined
                ? `Floor ${p.floorNo} of ${p.totalFloors}`
                : p.totalFloors !== undefined
                  ? `${p.totalFloors} Total Floors`
                  : 'Not applicable'
            ),
            true
          ),
        ]
      : []),
  ];

  const locationRows: SpecRow[] = [
    makeRow(
      'market-city',
      'Market & City',
      properties.map((p) => `${p.city}, ${p.market}`)
    ),
    makeRow(
      'locality',
      'Locality',
      properties.map((p) => p.locality)
    ),
    makeRow(
      'rera',
      'RERA / Authority',
      properties.map((p) =>
        p.reraProjectNo
          ? `${p.reraProjectNo}${p.reraAuthority ? ` (${p.reraAuthority})` : ''}`
          : p.reraAuthority || 'Not applicable / Verify'
      ),
      true
    ),
    ...(properties.some((p) => p.landUseStatus || p.hospitalityStatus)
      ? [
          makeRow(
            'regulatory-status',
            'Land Use / Operations',
            properties.map((p) => p.landUseStatus || p.hospitalityStatus || 'Standard residential / commercial')
          ),
        ]
      : []),
    makeRow(
      'source',
      'Listing Source',
      properties.map((p) => p.sourceLabel)
    ),
    makeRow(
      'freshness',
      'Verification Validity',
      properties.map((p) => `Verified · Valid until ${formatShortDate(p.nextVerificationAt)}`),
      true
    ),
  ];

  const filterRows = (rows: SpecRow[]) =>
    showDifferencesOnly && metrics.hasMultiple ? rows.filter((row) => row.differs) : rows;

  const visibleCommercialRows = filterRows(commercialSpecRows);
  const visibleConfigRows = filterRows(configurationRows);
  const visibleLocationRows = filterRows(locationRows);
  const visibleAmenities =
    showDifferencesOnly && metrics.hasMultiple
      ? metrics.amenityRows.filter((row) => row.differs)
      : metrics.amenityRows;

  const showEmptySlot = properties.length < 3;
  const totalCols = properties.length + (showEmptySlot ? 1 : 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 lg:p-6 bg-slate-950/60 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="compare-modal-title"
        className="w-full max-w-6xl max-h-[92vh] bg-white rounded-xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Modal Header */}
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white shrink-0">
          <div>
            <div className="flex items-center gap-2">
              <Scale className="w-4 h-4 text-[#0F4C3A] shrink-0" />
              <h2 id="compare-modal-title" className="font-display text-lg sm:text-xl font-semibold text-slate-900">
                Side-by-Side Property Comparison
              </h2>
            </div>
            <p className="text-xs text-slate-600 mt-0.5 tabular-nums">
              Comparing {properties.length} of 3 verified {properties.length === 1 ? 'listing' : 'listings'} · Key differences in price, area, and amenities are highlighted
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {metrics.hasMultiple && (
              <div
                role="group"
                aria-label="Comparison view filter"
                className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5"
              >
                <button
                  type="button"
                  onClick={() => setShowDifferencesOnly(false)}
                  aria-pressed={!showDifferencesOnly}
                  className={`min-h-[36px] px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    !showDifferencesOnly
                      ? 'bg-white text-slate-900 shadow-xs border border-slate-200'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  All Details
                </button>
                <button
                  type="button"
                  onClick={() => setShowDifferencesOnly(true)}
                  aria-pressed={showDifferencesOnly}
                  className={`min-h-[36px] px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    showDifferencesOnly
                      ? 'bg-[#0F4C3A] text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Differences Only
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={onClear}
              className="min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
            >
              Clear All
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close comparison"
              className="w-10 h-10 inline-flex items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Single-listing helper banner */}
        {!metrics.hasMultiple && (
          <div className="px-4 sm:px-6 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700 shrink-0">
            <span>Select at least one more property (up to 3 total) to highlight price, area, and amenity differences side-by-side.</span>
            <button
              type="button"
              onClick={onBrowseMore}
              className="font-medium text-[#0F4C3A] hover:underline cursor-pointer whitespace-nowrap"
            >
              Add another property
            </button>
          </div>
        )}

        {/* Scrollable Comparison Table */}
        <div className="flex-1 overflow-auto">
          <table className="w-full border-collapse text-left min-w-[680px]">
            <thead>
              <tr className="border-b border-slate-200 bg-white">
                <th
                  scope="col"
                  className="sticky left-0 z-20 w-44 sm:w-52 bg-white p-4 align-bottom border-r border-slate-200"
                >
                  <div className="text-xs font-semibold text-slate-900 uppercase tracking-wider">
                    Property Overview
                  </div>
                  <p className="text-[11px] font-normal text-slate-500 mt-1 leading-relaxed">
                    Scroll horizontally on narrow screens to compare all columns.
                  </p>
                </th>

                {properties.map((prop) => {
                  const cover = prop.media.find((m) => m.isCover) || prop.media[0];
                  return (
                    <th
                      key={prop.id}
                      scope="col"
                      className="p-4 align-top border-r border-slate-100 last:border-r-0 min-w-[210px] bg-white"
                    >
                      <div className="space-y-3">
                        <div className="relative aspect-16/10 w-full rounded-lg overflow-hidden bg-slate-100 border border-slate-200">
                          {cover ? (
                            <img
                              src={cover.url}
                              alt={cover.caption || prop.title}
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
                          <div className="text-[11px] font-mono text-slate-500">
                            {prop.propertyCode} · {prop.city}
                          </div>
                          <div className="font-display text-sm sm:text-base font-semibold text-slate-900 leading-snug">
                            {prop.title}
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => onViewProperty(prop.slug)}
                            className="inline-flex items-center gap-1 min-h-[36px] text-xs font-medium text-[#0F4C3A] hover:underline cursor-pointer"
                          >
                            <span>View Listing</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onRemove(prop.id)}
                            className="inline-flex items-center gap-1 min-h-[36px] px-2 rounded-md text-xs font-medium text-slate-500 hover:text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>Remove</span>
                          </button>
                        </div>
                      </div>
                    </th>
                  );
                })}

                {showEmptySlot && (
                  <th
                    scope="col"
                    className="p-4 align-middle bg-slate-50/70 min-w-[180px] text-center font-normal"
                  >
                    <div className="border border-dashed border-slate-300 rounded-lg p-5 space-y-2.5">
                      <Scale className="w-5 h-5 text-slate-400 mx-auto" />
                      <div className="text-xs font-medium text-slate-700">
                        Open Slot ({properties.length}/3)
                      </div>
                      <p className="text-[11px] text-slate-500 leading-relaxed">
                        Add up to {3 - properties.length} more verified{' '}
                        {3 - properties.length === 1 ? 'listing' : 'listings'}.
                      </p>
                      <button
                        type="button"
                        onClick={onBrowseMore}
                        className="inline-flex items-center justify-center min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-800 hover:bg-slate-50 cursor-pointer"
                      >
                        Browse Listings
                      </button>
                    </div>
                  </th>
                )}
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-200 text-xs sm:text-sm">
              {/* SECTION 1: PRICE & COMMERCIALS */}
              <tr className="bg-slate-50">
                <td
                  colSpan={totalCols + 1}
                  className="px-4 py-2 text-[11px] font-semibold uppercase tracking-wider text-slate-600"
                >
                  Price &amp; Commercial Comparison
                </td>
              </tr>

              {/* Guide Price Row */}
              {(!showDifferencesOnly || !metrics.hasMultiple || metrics.priceVaries) && (
                <tr className={metrics.priceVaries ? 'bg-amber-50/25' : 'bg-white'}>
                  <th
                    scope="row"
                    className={`sticky left-0 z-10 p-4 font-medium text-slate-700 border-r border-slate-200 align-top ${
                      metrics.priceVaries ? 'bg-amber-50/70' : 'bg-white'
                    }`}
                  >
                    <div>Guide Price</div>
                    {metrics.priceVaries && (
                      <div className="text-[11px] font-medium text-amber-800 mt-0.5">Differs</div>
                    )}
                  </th>

                  {properties.map((prop) => {
                    const isLowest =
                      metrics.sameTxBasis &&
                      metrics.minPrice !== null &&
                      metrics.maxPrice !== null &&
                      metrics.minPrice !== metrics.maxPrice &&
                      !prop.priceOnRequest &&
                      prop.priceAmount === metrics.minPrice;
                    const priceDelta =
                      metrics.sameTxBasis &&
                      metrics.minPrice !== null &&
                      !prop.priceOnRequest &&
                      prop.priceAmount > metrics.minPrice
                        ? prop.priceAmount - metrics.minPrice
                        : null;

                    return (
                      <td
                        key={prop.id}
                        className={`p-4 align-top border-r border-slate-100 last:border-r-0 ${
                          isLowest ? 'bg-emerald-50/70' : ''
                        }`}
                      >
                        <div className="font-mono text-sm sm:text-base font-semibold text-slate-900 tabular-nums">
                          {formatINR(prop.priceAmount, prop.priceOnRequest)}
                          {!prop.priceOnRequest && prop.transactionType !== 'buy' && (
                            <span className="text-xs font-sans font-normal text-slate-500"> / mo</span>
                          )}
                        </div>
                        {isLowest && (
                          <div className="text-[11px] font-semibold text-[#0F4C3A] mt-1">
                            Lowest Price
                          </div>
                        )}
                        {priceDelta !== null && (
                          <div className="text-[11px] font-mono text-slate-600 tabular-nums mt-1">
                            +{formatINR(priceDelta, false)} vs lowest
                          </div>
                        )}
                        {prop.priceOnRequest && (
                          <div className="text-[11px] text-slate-500 mt-1">Pricing disclosed on enquiry</div>
                        )}
                      </td>
                    );
                  })}
                  {showEmptySlot && <td className="p-4 bg-slate-50/40" />}
                </tr>
              )}

              {/* Estimated Price / sq.ft Row */}
              {(!showDifferencesOnly || !metrics.hasMultiple || metrics.rateVaries) && (
                <tr className={metrics.rateVaries ? 'bg-amber-50/25' : 'bg-white'}>
                  <th
                    scope="row"
                    className={`sticky left-0 z-10 p-4 font-medium text-slate-700 border-r border-slate-200 align-top ${
                      metrics.rateVaries ? 'bg-amber-50/70' : 'bg-white'
                    }`}
                  >
                    <div>Est. Price / sq.ft</div>
                    {metrics.rateVaries && (
                      <div className="text-[11px] font-medium text-amber-800 mt-0.5">Differs</div>
                    )}
                  </th>

                  {properties.map((prop) => {
                    const rate = metrics.rateMap.get(prop.id) ?? null;
                    const isLowestRate =
                      rate !== null &&
                      metrics.minRate !== null &&
                      metrics.maxRate !== null &&
                      metrics.minRate !== metrics.maxRate &&
                      rate === metrics.minRate;

                    return (
                      <td
                        key={prop.id}
                        className={`p-4 align-top border-r border-slate-100 last:border-r-0 ${
                          isLowestRate ? 'bg-emerald-50/70' : ''
                        }`}
                      >
                        {rate !== null ? (
                          <>
                            <div className="font-mono text-slate-900 tabular-nums">
                              ₹{rate.toLocaleString('en-IN')} / sq.ft
                            </div>
                            {isLowestRate && (
                              <div className="text-[11px] font-semibold text-[#0F4C3A] mt-1">
                                Lowest Rate / sq.ft
                              </div>
                            )}
                          </>
                        ) : (
                          <span className="text-slate-500">Not applicable</span>
                        )}
                      </td>
                    );
                  })}
                  {showEmptySlot && <td className="p-4 bg-slate-50/40" />}
                </tr>
              )}

              {visibleCommercialRows.map((row) => (
                <tr key={row.id} className={row.differs ? 'bg-amber-50/25' : 'bg-white'}>
                  <th
                    scope="row"
                    className={`sticky left-0 z-10 p-4 font-medium text-slate-700 border-r border-slate-200 align-top ${
                      row.differs ? 'bg-amber-50/70' : 'bg-white'
                    }`}
                  >
                    <div>{row.label}</div>
                    {row.differs && (
                      <div className="text-[11px] font-medium text-amber-800 mt-0.5">Differs</div>
                    )}
                  </th>
                  {row.values.map((val, idx) => (
                    <td
                      key={`${row.id}-${properties[idx].id}`}
                      className={`p-4 align-top text-slate-900 border-r border-slate-100 last:border-r-0 ${
                        row.mono ? 'font-mono tabular-nums text-xs' : ''
                      }`}
                    >
                      {val}
                    </td>
                  ))}
                  {showEmptySlot && <td className="p-4 bg-slate-50/40" />}
                </tr>
              ))}

              {/* SECTION 2: AREA & CONFIGURATION */}
              <tr className="bg-slate-50">
                <td
                  colSpan={totalCols + 1}
                  className="px-4 py-2 text-[11px] font-semibold uppercase tracking-wider text-slate-600"
                >
                  Area &amp; Configuration
                </td>
              </tr>

              {/* Area Row */}
              {(!showDifferencesOnly || !metrics.hasMultiple || metrics.areaVaries) && (
                <tr className={metrics.areaVaries ? 'bg-amber-50/25' : 'bg-white'}>
                  <th
                    scope="row"
                    className={`sticky left-0 z-10 p-4 font-medium text-slate-700 border-r border-slate-200 align-top ${
                      metrics.areaVaries ? 'bg-amber-50/70' : 'bg-white'
                    }`}
                  >
                    <div>Built-up / Plot Area</div>
                    {metrics.areaVaries && (
                      <div className="text-[11px] font-medium text-amber-800 mt-0.5">Differs</div>
                    )}
                  </th>

                  {properties.map((prop) => {
                    const sqFt = metrics.areaMap.get(prop.id) || 0;
                    const isLargest =
                      metrics.areaVaries && metrics.maxSqFt !== null && sqFt === metrics.maxSqFt;

                    return (
                      <td
                        key={prop.id}
                        className={`p-4 align-top border-r border-slate-100 last:border-r-0 ${
                          isLargest ? 'bg-emerald-50/70' : ''
                        }`}
                      >
                        <div className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                          {prop.areaValue.toLocaleString('en-IN')} {prop.areaUnit}
                        </div>
                        {metrics.mixedAreaUnits && prop.areaUnit !== 'sq.ft' && (
                          <div className="text-[11px] font-mono text-slate-500 tabular-nums mt-0.5">
                            ≈ {Math.round(sqFt).toLocaleString('en-IN')} sq.ft
                          </div>
                        )}
                        {isLargest && (
                          <div className="text-[11px] font-semibold text-[#0F4C3A] mt-1">
                            Largest Area
                          </div>
                        )}
                      </td>
                    );
                  })}
                  {showEmptySlot && <td className="p-4 bg-slate-50/40" />}
                </tr>
              )}

              {visibleConfigRows.map((row) => (
                <tr key={row.id} className={row.differs ? 'bg-amber-50/25' : 'bg-white'}>
                  <th
                    scope="row"
                    className={`sticky left-0 z-10 p-4 font-medium text-slate-700 border-r border-slate-200 align-top ${
                      row.differs ? 'bg-amber-50/70' : 'bg-white'
                    }`}
                  >
                    <div>{row.label}</div>
                    {row.differs && (
                      <div className="text-[11px] font-medium text-amber-800 mt-0.5">Differs</div>
                    )}
                  </th>
                  {row.values.map((val, idx) => (
                    <td
                      key={`${row.id}-${properties[idx].id}`}
                      className={`p-4 align-top text-slate-900 border-r border-slate-100 last:border-r-0 ${
                        row.mono ? 'font-mono tabular-nums text-xs' : ''
                      }`}
                    >
                      {val}
                    </td>
                  ))}
                  {showEmptySlot && <td className="p-4 bg-slate-50/40" />}
                </tr>
              ))}

              {/* SECTION 3: LOCATION & VERIFICATION */}
              {visibleLocationRows.length > 0 && (
                <tr className="bg-slate-50">
                  <td
                    colSpan={totalCols + 1}
                    className="px-4 py-2 text-[11px] font-semibold uppercase tracking-wider text-slate-600"
                  >
                    Location &amp; Verification
                  </td>
                </tr>
              )}

              {visibleLocationRows.map((row) => (
                <tr key={row.id} className={row.differs ? 'bg-amber-50/25' : 'bg-white'}>
                  <th
                    scope="row"
                    className={`sticky left-0 z-10 p-4 font-medium text-slate-700 border-r border-slate-200 align-top ${
                      row.differs ? 'bg-amber-50/70' : 'bg-white'
                    }`}
                  >
                    <div>{row.label}</div>
                    {row.differs && (
                      <div className="text-[11px] font-medium text-amber-800 mt-0.5">Differs</div>
                    )}
                  </th>
                  {row.values.map((val, idx) => (
                    <td
                      key={`${row.id}-${properties[idx].id}`}
                      className={`p-4 align-top text-slate-900 border-r border-slate-100 last:border-r-0 ${
                        row.mono ? 'font-mono tabular-nums text-xs' : ''
                      }`}
                    >
                      {val}
                    </td>
                  ))}
                  {showEmptySlot && <td className="p-4 bg-slate-50/40" />}
                </tr>
              ))}

              {/* SECTION 4: AMENITIES MATRIX */}
              <tr className="bg-slate-50">
                <td
                  colSpan={totalCols + 1}
                  className="px-4 py-2 text-[11px] font-semibold uppercase tracking-wider text-slate-600"
                >
                  Amenities &amp; Features Matrix
                </td>
              </tr>

              {/* Amenities Count Summary */}
              {(!showDifferencesOnly || !metrics.hasMultiple || metrics.amenityCountVaries) && (
                <tr className={metrics.amenityCountVaries ? 'bg-amber-50/25' : 'bg-white'}>
                  <th
                    scope="row"
                    className={`sticky left-0 z-10 p-4 font-medium text-slate-700 border-r border-slate-200 align-top ${
                      metrics.amenityCountVaries ? 'bg-amber-50/70' : 'bg-white'
                    }`}
                  >
                    <div>Total Listed Amenities</div>
                    {metrics.amenityCountVaries && (
                      <div className="text-[11px] font-medium text-amber-800 mt-0.5">Differs</div>
                    )}
                  </th>
                  {properties.map((prop) => {
                    const isMost =
                      metrics.amenityCountVaries &&
                      metrics.maxAmenityCount !== null &&
                      prop.amenities.length === metrics.maxAmenityCount;
                    return (
                      <td
                        key={prop.id}
                        className={`p-4 align-top border-r border-slate-100 last:border-r-0 ${
                          isMost ? 'bg-emerald-50/70' : ''
                        }`}
                      >
                        <div className="font-mono font-medium text-slate-900 tabular-nums">
                          {prop.amenities.length} {prop.amenities.length === 1 ? 'amenity' : 'amenities'}
                        </div>
                        {isMost && (
                          <div className="text-[11px] font-semibold text-[#0F4C3A] mt-1">
                            Most Amenities
                          </div>
                        )}
                      </td>
                    );
                  })}
                  {showEmptySlot && <td className="p-4 bg-slate-50/40" />}
                </tr>
              )}

              {visibleAmenities.length === 0 ? (
                <tr>
                  <td colSpan={totalCols + 1} className="p-5 text-center text-xs text-slate-500">
                    {showDifferencesOnly
                      ? 'All selected properties share the exact same listed amenities.'
                      : 'No amenities recorded for the selected listings.'}
                  </td>
                </tr>
              ) : (
                visibleAmenities.map((item) => (
                  <tr key={item.amenity} className={item.differs ? 'bg-amber-50/25' : 'bg-white'}>
                    <th
                      scope="row"
                      className={`sticky left-0 z-10 p-3.5 sm:px-4 font-medium text-slate-700 border-r border-slate-200 align-middle ${
                        item.differs ? 'bg-amber-50/70' : 'bg-white'
                      }`}
                    >
                      <div>{item.amenity}</div>
                      {metrics.hasMultiple && (
                        <div
                          className={`text-[11px] font-medium mt-0.5 ${
                            item.differs ? 'text-amber-800' : 'text-slate-500'
                          }`}
                        >
                          {item.differs ? 'Differs' : 'All include'}
                        </div>
                      )}
                    </th>

                    {properties.map((prop) => {
                      const included = prop.amenities.includes(item.amenity);
                      return (
                        <td
                          key={`${item.amenity}-${prop.id}`}
                          className={`p-3.5 sm:px-4 align-middle border-r border-slate-100 last:border-r-0 ${
                            item.differs && included ? 'bg-emerald-50/50' : ''
                          }`}
                        >
                          {included ? (
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0F4C3A]">
                              <Check className="w-4 h-4 shrink-0" />
                              <span>Included</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 text-xs text-slate-400">
                              <Minus className="w-4 h-4 shrink-0" />
                              <span>Not listed</span>
                            </span>
                          )}
                        </td>
                      );
                    })}
                    {showEmptySlot && <td className="p-3.5 bg-slate-50/40" />}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

