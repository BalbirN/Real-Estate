import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  FileText,
  Filter,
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
import { AboutFaqSection } from './AboutFaqSection';
import { AboutTestimonialsSection } from './AboutTestimonialsSection';
import { AdvisoryToolsView } from './AdvisoryToolsView';
import { AreaHighlightsSection } from './AreaHighlightsSection';
import { BreadcrumbNav, type BreadcrumbItem } from './BreadcrumbNav';
import { EmiAndYieldCalculator } from './FinancialCalculators';
import { FooterContactUs } from './FooterContactUs';
import { FooterMessageSection } from './FooterMessageSection';
import {
  HeroDroneBackdrop,
  HeroDroneControls,
  useHeroDroneCamera,
} from './HeroDroneBackdrop';
import type { AppSection } from './Navbar';
import { PartnerRegistrationHub } from './PartnerRegistrationForm';
import { PortfolioShowcase, type PortfolioStage } from './PortfolioShowcase';
import { PropertyCard } from './PropertyCard';
import { PropertyQuickViewModal, type QuickViewMediaTab } from './PropertyQuickViewModal';
import { PropertySearchMap } from './PropertySearchMap';
import { ScenicGalleryShowcase } from './ScenicGalleryShowcase';

const HERO_IMG = '/src/assets/images/hero_dehradun_villa_1795760707404.jpg';
const IMG_HILL_VILLA = '/src/assets/images/hill_luxury_villa_1795839421624.jpg';
const IMG_HILL_HOME = '/src/assets/images/scenic_glass_hill_home_1795840185653.jpg';
const IMG_HILL_LAND = '/src/assets/images/scenic_himalayan_ridge_plot_1795840185487.jpg';
const IMG_HILL_ESTATE = '/src/assets/images/hill_valley_estate_1795839424731.jpg';
const IMG_VILLA_POOL = '/src/assets/images/scenic_stone_villa_pool_1795840178681.jpg';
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
  portfolioFocusTab?: PortfolioStage | null;
  onUpdateFilters: (next: SearchFilters, navigateToSearch?: boolean) => void;
  onNavigate: (section: AppSection) => void;
  onSelectProperty: (slug: string) => void;
  onOpenAuth: () => void;
}

export function PublicWebsite({
  section,
  selectedSlug,
  filters,
  portfolioFocusTab,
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

  const breadcrumbTrail = useMemo<{ items: BreadcrumbItem[]; trailingMeta?: string }>(() => {
    if (section === 'home') return { items: [] };

    const homeItem: BreadcrumbItem = {
      label: 'Home',
      onClick: () => onNavigate('home'),
    };
    const allPropertiesItem: BreadcrumbItem = {
      label: 'Properties',
      onClick: () => onUpdateFilters({ ...DEFAULT_FILTERS }, true),
    };

    if (section === 'property') {
      if (detailProperty) {
        return {
          items: [
            homeItem,
            allPropertiesItem,
            {
              label: detailProperty.market,
              onClick: () =>
                onUpdateFilters({ ...DEFAULT_FILTERS, market: detailProperty.market }, true),
            },
            {
              label: detailProperty.city,
              onClick: () =>
                onUpdateFilters(
                  { ...DEFAULT_FILTERS, market: detailProperty.market, city: detailProperty.city },
                  true
                ),
            },
            { label: detailProperty.title },
          ],
          trailingMeta: detailProperty.propertyCode,
        };
      }
      return {
        items: [homeItem, allPropertiesItem, { label: 'Property Details' }],
      };
    }

    if (section === 'search') {
      const items: BreadcrumbItem[] = [homeItem];
      const hasMarket = filters.market !== 'all';
      const hasCity = filters.city !== 'all';
      const hasCategory = filters.category !== 'all';

      if (!hasMarket && !hasCity && !hasCategory) {
        items.push({ label: 'Properties' });
      } else {
        items.push(allPropertiesItem);
        if (hasMarket) {
          if (hasCity || hasCategory) {
            items.push({
              label: filters.market,
              onClick: () =>
                onUpdateFilters({ ...DEFAULT_FILTERS, market: filters.market }, false),
            });
          } else {
            items.push({ label: filters.market });
          }
        }
        if (hasCity) {
          if (hasCategory) {
            items.push({
              label: filters.city,
              onClick: () =>
                onUpdateFilters(
                  { ...DEFAULT_FILTERS, market: filters.market, city: filters.city },
                  false
                ),
            });
          } else {
            items.push({ label: filters.city });
          }
        }
        if (hasCategory) {
          items.push({ label: filters.category });
        }
      }
      return { items };
    }

    if (section === 'locations') {
      return { items: [homeItem, { label: 'Destinations' }] };
    }
    if (section === 'advisory') {
      return { items: [homeItem, { label: 'Advisory & Tools' }] };
    }
    if (section === 'partner-apply') {
      return { items: [homeItem, { label: 'Channel Partners' }] };
    }
    return { items: [homeItem, { label: 'About Aaranya Realty' }] };
  }, [section, detailProperty, filters.market, filters.city, filters.category, onNavigate, onUpdateFilters]);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6]">
      <main className="flex-1">
        {section !== 'home' && (
          <BreadcrumbNav
            items={breadcrumbTrail.items}
            trailingMeta={breadcrumbTrail.trailingMeta}
          />
        )}
        {section === 'home' && (
          <HomeView
            properties={properties}
            loading={loadingProps}
            portfolioFocusTab={portfolioFocusTab}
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
          <PartnerRegistrationHub onOpenAuth={onOpenAuth} />
        )}

        {section === 'about' && (
          <AboutAndPrivacyView onNavigate={onNavigate} onOpenAuth={onOpenAuth} />
        )}
      </main>

      <FooterMessageSection />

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
function getEnrichedHomeImage(prop: PublicProperty): string | undefined {
  if (prop.market === 'Uttarakhand') {
    if (prop.category === 'Villa / Lifestyle') return IMG_HILL_VILLA;
    if (prop.category === 'Residential') return IMG_HILL_HOME;
    if (prop.category === 'Land / Plots') return IMG_HILL_LAND;
    if (prop.category === 'Hospitality') return IMG_HILL_ESTATE;
  }
  return prop.media[0]?.url;
}

function HomeView({
  properties,
  loading,
  portfolioFocusTab,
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
  portfolioFocusTab?: PortfolioStage | null;
  onSearch: (partial: Partial<SearchFilters>) => void;
  onSelectProperty: (slug: string) => void;
  onNavigate: (section: AppSection) => void;
  compareIds: Set<string>;
  compareFull: boolean;
  onToggleCompare: (property: PublicProperty) => void;
  savedIds: Set<string>;
  onToggleSave: (propertyId: string) => void;
}) {
  const [activeCollectionTab, setActiveCollectionTab] = useState<
    'all' | 'villas' | 'homes' | 'land' | 'ncr'
  >('all');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const droneCamera = useHeroDroneCamera();

  const signatureDestinations = [
    { name: 'Dehradun', market: 'Uttarakhand', image: IMG_VILLA_POOL },
    { name: 'Mussoorie', market: 'Uttarakhand', image: IMG_HILL_ESTATE },
    { name: 'Rishikesh', market: 'Uttarakhand', image: IMG_HILL_LAND },
    { name: 'Gurugram', market: 'Delhi NCR', image: IMG_NCR_RES },
    { name: 'Noida', market: 'Delhi NCR', image: IMG_COMMERCIAL },
  ];

  const showcasedProperties = useMemo(() => {
    const active = properties.filter((p) => p.availabilityStatus === 'available');
    const filtered = active.filter((p) => {
      if (activeCollectionTab === 'villas') return p.category === 'Villa / Lifestyle';
      if (activeCollectionTab === 'homes')
        return p.category === 'Residential' && p.market === 'Uttarakhand';
      if (activeCollectionTab === 'land') return p.category === 'Land / Plots';
      if (activeCollectionTab === 'ncr') return p.market === 'Delhi NCR';
      return true;
    });
    const sorted = [...filtered].sort((a, b) => {
      if (activeCollectionTab === 'all') {
        const ukA = a.market === 'Uttarakhand' ? 1 : 0;
        const ukB = b.market === 'Uttarakhand' ? 1 : 0;
        if (ukB !== ukA) return ukB - ukA;
      }
      return (
        new Date(b.verifiedAt || b.publishedAt || b.createdAt).getTime() -
        new Date(a.verifiedAt || a.publishedAt || a.createdAt).getTime()
      );
    });
    return sorted.slice(0, 6);
  }, [properties, activeCollectionTab]);

  return (
    <div className="bg-[#FAF9F6]">
      {/* 1. Full-Viewport Vibrant Aerial Drone Hero — Completely Unobstructed */}
      <section
        ref={droneCamera.sectionRef}
        onPointerMove={droneCamera.handlePointerMove}
        onPointerLeave={droneCamera.handlePointerLeave}
        aria-label="Aaranya Realty aerial property showcase"
        className="relative bg-[#0F1B15] overflow-hidden h-[100svh] min-h-[580px] max-h-[1080px] flex flex-col justify-end"
      >
        <h1 className="sr-only">
          Aaranya Realty — Luxury Hill Villas, Mountain Homes, and Land in Uttarakhand &amp; Delhi NCR
        </h1>

        <HeroDroneBackdrop
          activeIndex={droneCamera.activeIndex}
          isPlaying={droneCamera.isPlaying}
          tilt={droneCamera.tilt}
        />

        <div className="relative z-30 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-6 sm:pb-8">
          <HeroDroneControls
            activeIndex={droneCamera.activeIndex}
            isPlaying={droneCamera.isPlaying}
            onSelectShot={droneCamera.selectShot}
            onTogglePlay={droneCamera.togglePlay}
          />
        </div>
      </section>

      {/* Whisper-Quiet Architectural Philosophy Band */}
      <section className="border-b border-[#E7E4DC] bg-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 text-center">
          <p className="font-display italic text-2xl sm:text-3xl lg:text-4xl font-normal text-[#171916] headline-balance leading-snug">
            Architecture shaped by mountain contours, enduring stone, and rare land value.
          </p>
        </div>
      </section>

      {/* 2. Scenic Panoramic Slider, 7-Photo Hill Mosaic & Fullscreen Lightbox */}
      <ScenicGalleryShowcase onSelectFilter={onSearch} />

      {/* 3. Upcoming Launches & Previous Delivered Work */}
      <PortfolioShowcase
        externalTab={portfolioFocusTab}
        onBrowseVerified={(region) => onSearch({ market: region })}
      />

      {/* 4. Signature Verified Residences — Editorial Gallery Grid */}
      <section
        aria-labelledby="featured-properties-heading"
        className="bg-white py-16 sm:py-24"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5 mb-12">
            <div className="space-y-2">
              <div className="w-10 h-px bg-[#9A7B4F]" />
              <h2
                id="featured-properties-heading"
                className="font-display text-3xl sm:text-5xl font-medium text-[#171916] headline-balance"
              >
                Signature residences &amp; land
              </h2>
            </div>

            <div className="flex items-center gap-1 p-1 bg-[#FAF9F6] border border-[#E7E4DC] rounded-sm self-start sm:self-auto overflow-x-auto max-w-full">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'villas', label: 'Hill Villas' },
                  { id: 'homes', label: 'Mountain Homes' },
                  { id: 'land', label: 'Hill Land' },
                  { id: 'ncr', label: 'Delhi NCR' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveCollectionTab(tab.id)}
                  className={`min-h-[38px] px-4 py-1.5 rounded-sm text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    activeCollectionTab === tab.id
                      ? 'bg-[#141513] text-[#FAF9F6]'
                      : 'text-[#64615A] hover:text-[#171916]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="aspect-[4/3] rounded-md bg-[#F4F1EA] animate-pulse"
                />
              ))}
            </div>
          ) : showcasedProperties.length === 0 ? (
            <div className="rounded-md border border-[#E7E4DC] bg-[#FAF9F6] p-10 text-center space-y-3">
              <p className="text-sm text-[#64615A]">No properties in this category right now.</p>
              <button
                type="button"
                onClick={() => setActiveCollectionTab('all')}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0F3D2E] hover:underline cursor-pointer"
              >
                <span>Show all listings</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {showcasedProperties.map((prop) => {
                const imgUrl = getEnrichedHomeImage(prop);
                const isCompared = compareIds.has(prop.id);
                const isSaved = savedIds.has(prop.id);
                return (
                  <article key={prop.id} className="group flex flex-col">
                    <div className="relative aspect-[4/3] rounded-md overflow-hidden bg-[#F4F1EA]">
                      <button
                        type="button"
                        onClick={() => onSelectProperty(prop.slug)}
                        aria-label={`Inspect ${prop.title}`}
                        className="block w-full h-full cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F3D2E]"
                      >
                        {imgUrl && !failedImages[imgUrl] ? (
                          <img
                            src={imgUrl}
                            alt={prop.title}
                            referrerPolicy="no-referrer"
                            loading="lazy"
                            onError={() =>
                              setFailedImages((prev) => ({
                                ...prev,
                                [imgUrl]: true,
                              }))
                            }
                            className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#141513] to-[#0F3D2E] text-white/70">
                            <Building2 className="w-10 h-10" />
                          </div>
                        )}
                      </button>

                      {/* Quiet Floating Quick Actions */}
                      <div className="absolute top-3.5 right-3.5 flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onToggleCompare(prop)}
                          disabled={compareFull && !isCompared}
                          aria-label={isCompared ? 'Remove from comparison' : 'Compare property'}
                          aria-pressed={isCompared}
                          className={`w-10 h-10 rounded-sm backdrop-blur-md flex items-center justify-center transition-colors border ${
                            isCompared
                              ? 'bg-[#0F3D2E] border-[#0F3D2E] text-white cursor-pointer'
                              : compareFull
                                ? 'bg-[#141513]/30 border-white/10 text-white/40 cursor-not-allowed'
                                : 'bg-[#141513]/50 border-white/15 hover:bg-[#141513]/85 text-white cursor-pointer'
                          }`}
                        >
                          {isCompared ? (
                            <Check className="w-4 h-4" />
                          ) : (
                            <Scale className="w-4 h-4" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleSave(prop.id)}
                          aria-label={isSaved ? 'Remove from saved' : 'Save property'}
                          aria-pressed={isSaved}
                          className={`w-10 h-10 rounded-sm backdrop-blur-md flex items-center justify-center transition-colors border cursor-pointer ${
                            isSaved
                              ? 'bg-[#0F3D2E] border-[#0F3D2E] text-white'
                              : 'bg-[#141513]/50 border-white/15 hover:bg-[#141513]/85 text-white'
                          }`}
                        >
                          <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
                        </button>
                      </div>
                    </div>

                    {/* Refined Editorial Typography Below Photo */}
                    <button
                      type="button"
                      onClick={() => onSelectProperty(prop.slug)}
                      className="pt-4 pb-4 border-b border-[#ECE8DF] text-left space-y-1 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F3D2E]"
                    >
                      <div className="text-xs text-[#9A7B4F]">
                        <span>{prop.city}</span>
                        <span aria-hidden="true"> · </span>
                        <span className="text-[#64615A]">{prop.category}</span>
                      </div>
                      <h3 className="font-display text-2xl font-medium text-[#171916] group-hover:text-[#0F3D2E] transition-colors line-clamp-1">
                        {prop.title}
                      </h3>
                      <div className="flex items-center gap-2 pt-1 text-sm">
                        <span className="font-mono font-medium text-[#171916] tabular-nums">
                          {formatINR(prop.priceAmount, prop.priceOnRequest)}
                        </span>
                        <span aria-hidden="true" className="text-[#D4CFC4]">
                          ·
                        </span>
                        <span className="font-mono text-xs text-[#64615A] tabular-nums">
                          {prop.areaValue.toLocaleString('en-IN')} {prop.areaUnit}
                        </span>
                      </div>
                    </button>
                  </article>
                );
              })}
            </div>
          )}

          <div className="mt-14 flex justify-center">
            <button
              type="button"
              onClick={() => onSearch({})}
              className="inline-flex items-center gap-2.5 min-h-[46px] px-7 py-2.5 rounded-sm border border-[#141513] bg-transparent hover:bg-[#141513] hover:text-[#FAF9F6] text-sm font-medium text-[#171916] tracking-wide transition-colors cursor-pointer"
            >
              <span>View Complete Portfolio</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* 5. Destinations Panorama — Pure Visual Strip */}
      <section
        aria-labelledby="destinations-heading"
        className="border-t border-[#E7E4DC] bg-[#FAF9F6] py-16 sm:py-24"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between gap-4 mb-10">
            <div className="space-y-2">
              <div className="w-10 h-px bg-[#9A7B4F]" />
              <h2
                id="destinations-heading"
                className="font-display text-3xl sm:text-5xl font-medium text-[#171916] headline-balance"
              >
                Destinations
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('locations')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0F3D2E] hover:text-[#9A7B4F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Location guides</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {signatureDestinations.map((loc) => (
              <button
                key={loc.name}
                type="button"
                onClick={() => onSearch({ market: loc.market, city: loc.name })}
                className="group relative aspect-[3/4] rounded-md overflow-hidden text-left flex flex-col justify-end p-5 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F3D2E]"
              >
                {failedImages[loc.image] ? (
                  <div className="absolute inset-0 bg-gradient-to-br from-[#141513] to-[#0F3D2E]" />
                ) : (
                  <img
                    src={loc.image}
                    alt={`${loc.name}, ${loc.market}`}
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    onError={() =>
                      setFailedImages((prev) => ({
                        ...prev,
                        [loc.image]: true,
                      }))
                    }
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05]"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-[#141513]/85 via-[#141513]/15 to-transparent" />
                <div className="relative text-white">
                  <div className="text-[11px] text-[#E7D7BA] tracking-wide">{loc.market}</div>
                  <div className="font-display text-2xl font-medium mt-0.5">{loc.name}</div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>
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
  const [quickViewState, setQuickViewState] = useState<{
    property: PublicProperty;
    initialTab: QuickViewMediaTab;
  } | null>(null);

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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-7 border-b border-[#E7E4DC]">
        <div className="space-y-2">
          <div className="w-10 h-px bg-[#9A7B4F]" />
          <h1 className="font-display text-3xl sm:text-5xl font-medium text-[#171916]">
            Verified Properties
          </h1>
          <p className="text-sm text-[#64615A] tabular-nums">
            Showing {displayedProperties.length} {savedOnly ? 'saved' : 'published'}{' '}
            {displayedProperties.length === 1 ? 'listing' : 'listings'} · Filters sync to shareable URL
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={() => setMobileFilterOpen(true)}
            className="lg:hidden inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-sm border border-[#D4CFC4] text-sm font-medium text-[#171916] bg-white hover:bg-[#F4F1EA] cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}</span>
          </button>

          <button
            type="button"
            onClick={() => setSavedOnly((prev) => !prev)}
            aria-pressed={savedOnly}
            className={`inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-sm border text-xs sm:text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
              savedOnly
                ? 'bg-[#0F3D2E] border-[#0F3D2E] text-white'
                : 'bg-white border-[#D4CFC4] text-[#171916] hover:bg-[#F4F1EA]'
            }`}
          >
            <Bookmark className={`w-4 h-4 ${savedOnly ? 'fill-white' : ''}`} />
            <span className="tabular-nums">Saved ({savedIds.size})</span>
          </button>

          <div
            role="group"
            aria-label="Search results layout"
            className="inline-flex rounded-sm border border-[#D4CFC4] bg-[#F4F1EA] p-0.5"
          >
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-pressed={viewMode === 'grid'}
              className={`inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-sm text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                viewMode === 'grid'
                  ? 'bg-[#141513] text-[#FAF9F6]'
                  : 'text-[#64615A] hover:text-[#171916]'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
              <span>Grid</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('map')}
              aria-pressed={viewMode === 'map'}
              className={`inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-sm text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                viewMode === 'map'
                  ? 'bg-[#0F3D2E] text-white'
                  : 'text-[#64615A] hover:text-[#171916]'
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
            className="min-h-[44px] px-3 py-2 rounded-sm border border-[#D4CFC4] text-sm bg-white text-[#171916] focus:outline-none focus:border-[#0F3D2E]"
          >
            <option value="newest">Sort: Recently Verified</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Desktop Sidebar Filters */}
        <aside className="hidden lg:block lg:col-span-3 border border-[#E7E4DC] rounded-md p-5 bg-white sticky top-24">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#171916] mb-4 pb-3 border-b border-[#ECE8DF]">
            <Filter className="w-4 h-4 text-[#9A7B4F]" />
            <span>Refine Search</span>
          </div>
          {filterForm}
        </aside>

        {/* Listings Grid or Map View */}
        <div className="lg:col-span-9">
          <AreaHighlightsSection
            market={filters.market}
            city={filters.city}
            searchQuery={filters.q}
            properties={displayedProperties}
            onSelectLocation={(nextMarket, nextCity) =>
              onUpdateFilters({ ...filters, market: nextMarket, city: nextCity, q: '' })
            }
            onSelectLocalityQuery={(nextQ) => onUpdateFilters({ ...filters, q: nextQ })}
          />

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
                  onQuickView={(p, initialTab = 'photos') =>
                    setQuickViewState({ property: p, initialTab })
                  }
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

      {/* Property Quick View Modal */}
      {quickViewState && (
        <PropertyQuickViewModal
          property={quickViewState.property}
          initialTab={quickViewState.initialTab}
          isCompared={compareIds.has(quickViewState.property.id)}
          compareDisabled={compareFull}
          onToggleCompare={onToggleCompare}
          isSaved={savedIds.has(quickViewState.property.id)}
          onToggleSave={onToggleSave}
          onClose={() => setQuickViewState(null)}
          onViewDetails={(slug) => {
            setQuickViewState(null);
            onSelectProperty(slug);
          }}
        />
      )}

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
                      <strong>Required:</strong> I consent to Aaranya Realty contacting me via my chosen channel to respond to this property enquiry under Privacy Notice <span className="font-mono">privacy-2026-01</span>.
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
          ? `Hello Aaranya Realty Advisory Desk, I am enquiring about "${property.title}" (Code: ${property.propertyCode}, ID: ${property.id}) in ${property.locality}, ${property.city}. Could you please share its current availability or similar verified options?`
          : `Hello Aaranya Realty Advisory Desk, I would like to inquire about "${property.title}" (Code: ${property.propertyCode}, ID: ${property.id}) in ${property.locality}, ${property.city}. Could you please share the verified details and available slots for a site visit?`;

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
        'High-volume urban residential apartments, independent builder floors, Grade-A office floorplates, and high-street retail across multiple state RERA authorities.',
      cities: [
        { name: 'Gurugram', focus: 'Golf Course Extension & Dwarka Expressway luxury residences' },
        { name: 'Noida', focus: 'Noida Expressway Grade-A offices, IT/ITES & high-rise homes' },
        { name: 'Greater Noida', focus: 'Sector 150 residential & commercial retail corridors' },
        { name: 'Delhi', focus: 'South Delhi freehold builder floors & commercial spaces' },
      ],
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-12">
      <div className="max-w-3xl space-y-3">
        <div className="w-10 h-px bg-[#9A7B4F]" />
        <h1 className="font-display text-3xl sm:text-5xl font-medium text-[#171916] headline-balance">
          Uttarakhand &amp; Delhi NCR Location Guides
        </h1>
        <p className="text-sm sm:text-base text-[#64615A] leading-relaxed">
          Explore verified listings by city and review the regional authority and documentation taxonomy applicable to each jurisdiction.
        </p>
      </div>

      <div className="space-y-10">
        {guides.map((g) => (
          <section key={g.market} className="border border-[#E7E4DC] rounded-md p-6 sm:p-9 bg-white space-y-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#ECE8DF] pb-5">
              <div>
                <div className="text-xs font-medium text-[#9A7B4F]">{g.authority}</div>
                <h2 className="font-display text-3xl font-medium text-[#171916] mt-1">{g.market}</h2>
                <p className="text-sm text-[#64615A] mt-2 max-w-3xl leading-relaxed">{g.summary}</p>
              </div>
              <button
                type="button"
                onClick={() => onExploreLocation(g.market, 'all')}
                className="min-h-[44px] px-5 py-2 rounded-sm bg-[#0F3D2E] text-white text-sm font-medium hover:bg-[#0A2E22] whitespace-nowrap shrink-0 cursor-pointer self-start md:self-auto transition-colors"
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
                    className="text-left p-5 rounded-sm border border-[#E7E4DC] hover:border-[#C7A977] bg-[#FAF9F6] hover:bg-white transition-colors space-y-1.5 cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-xl font-medium text-[#171916]">{c.name}</span>
                      <span className="font-mono text-xs text-[#9A7B4F] tabular-nums">{count} live</span>
                    </div>
                    <p className="text-xs text-[#64615A] leading-relaxed">{c.focus}</p>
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

/* ==================== ABOUT, DPDP PRIVACY & COMPLIANCE VIEW ==================== */
function AboutAndPrivacyView({
  onNavigate,
  onOpenAuth,
}: {
  onNavigate: (section: AppSection) => void;
  onOpenAuth: () => void;
}) {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-12">
      <div className="space-y-4 max-w-3xl">
        <div className="w-10 h-px bg-[#9A7B4F]" />
        <h1 className="font-display text-3xl sm:text-5xl font-medium text-[#171916] headline-balance">
          About Aaranya Realty &amp; Governance Standards
        </h1>
        <p className="text-base text-[#64615A] leading-relaxed">
          Aaranya Realty combines a public verified real-estate discovery website with a single operational CRM and a controlled Channel Partner Portal across Uttarakhand and Delhi NCR.
        </p>
      </div>

      <section className="space-y-4 border-t border-[#E7E4DC] pt-8 max-w-3xl">
        <h2 className="font-display text-2xl sm:text-3xl font-medium text-[#171916]">
          Listing Verification &amp; Legal Due Diligence
        </h2>
        <p className="text-sm sm:text-base text-[#3E3C37] leading-relaxed">
          Every property published on Aaranya Realty undergoes an internal operational verification workflow confirming ownership or partner authorization, pricing freshness, RERA jurisdiction fields (UKRERA, HRERA, UPRERA, Delhi RERA), and land-use conversion details for Uttarakhand plots. Listings are re-confirmed every 14 days.
        </p>
        <p className="text-sm text-[#64615A] leading-relaxed">
          Important Disclaimer: Platform verification checks do not replace independent legal title verification, technical inspection, or statutory due diligence. Aaranya Realty does not collect online token money, escrow payments, or imply guaranteed investment returns.
        </p>
      </section>

      <section className="space-y-4 border-t border-[#E7E4DC] pt-8 max-w-3xl">
        <h2 className="font-display text-2xl sm:text-3xl font-medium text-[#171916]">
          Privacy Notice &amp; DPDP Compliance (privacy-2026-01)
        </h2>
        <p className="text-sm sm:text-base text-[#3E3C37] leading-relaxed">
          In alignment with India&apos;s Digital Personal Data Protection (DPDP) Rules, 2025, every enquiry captures explicit, unbundled consent recording purpose, approved channels (phone, WhatsApp, email), notice version, and timestamp. Promotional marketing updates are strictly optional and separate from enquiry responses.
        </p>
        <p className="text-sm text-[#64615A] leading-relaxed">
          Contacts may withdraw consent or request Do Not Contact (DNC) suppression at any time. Call recording remains disabled by default unless separately authorized under applicable notice and retention controls.
        </p>
      </section>

      <AboutTestimonialsSection />

      <AboutFaqSection />

      <div className="flex flex-wrap gap-3 pt-2">
        <button
          type="button"
          onClick={() => onNavigate('search')}
          className="min-h-[46px] px-6 py-2.5 rounded-sm bg-[#0F3D2E] text-white text-sm font-medium hover:bg-[#0A2E22] transition-colors cursor-pointer"
        >
          Browse Verified Listings
        </button>
        <button
          type="button"
          onClick={onOpenAuth}
          className="min-h-[46px] px-6 py-2.5 rounded-sm border border-[#141513] text-[#171916] text-sm font-medium hover:bg-[#141513] hover:text-[#FAF9F6] transition-colors cursor-pointer"
        >
          Team &amp; Partner Sign In
        </button>
      </div>
    </div>
  );
}

/* ==================== OBSIDIAN ARCHITECTURAL FOOTER ==================== */
function Footer({
  onNavigate,
  onOpenAuth,
}: {
  onNavigate: (section: AppSection) => void;
  onOpenAuth: () => void;
}) {
  const [email, setEmail] = useState('');
  const [regionInterest, setRegionInterest] = useState<'All' | MarketRegion>('All');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<{
    email: string;
    regionInterest: 'All' | MarketRegion;
    alreadySubscribed: boolean;
  } | null>(null);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await apiRequest<{
        email: string;
        regionInterest: 'All' | MarketRegion;
        alreadySubscribed: boolean;
      }>('/public/newsletter', {
        method: 'POST',
        body: JSON.stringify({
          email: trimmed,
          regionInterest,
          noticeVersion: 'privacy-2026-01',
        }),
      });
      setConfirmation(res);
      setEmail('');
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg('Unable to register your email right now. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="bg-[#141513] text-stone-300 border-t border-white/10">
      {/* Discreet Private Launch Briefings Subscription Band */}
      <div className="border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-end">
            <div className="lg:col-span-6 space-y-3">
              <div className="flex items-center gap-3">
                <span className="w-8 h-px bg-[#C7A977]" aria-hidden="true" />
                <span className="text-[11px] font-medium tracking-[0.14em] text-[#C7A977]">
                  Private Launch Briefings
                </span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-normal text-[#FAF9F6] tracking-[-0.015em] headline-balance leading-snug">
                Receive discreet previews of upcoming hill estates &amp; NCR releases.
              </h2>
              <p className="text-xs text-stone-400 leading-relaxed max-w-md">
                Occasional architectural dossiers, pre-launch invitations, and verified land dispatches. No routine broadcasts.
              </p>
            </div>

            <div className="lg:col-span-6">
              {confirmation ? (
                <div className="border border-[#C7A977]/35 bg-white/[0.03] rounded-sm px-5 py-4 space-y-2">
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 w-5 h-5 rounded-full bg-[#C7A977]/15 border border-[#C7A977]/50 text-[#C7A977] flex items-center justify-center shrink-0">
                      <Check className="w-3 h-3" />
                    </span>
                    <div className="space-y-1 text-xs">
                      <p className="text-[#FAF9F6] font-medium">
                        {confirmation.alreadySubscribed
                          ? 'Your preferences have been updated on our private list.'
                          : 'You are registered for private launch briefings.'}
                      </p>
                      <p className="text-stone-400 leading-relaxed">
                        <span className="text-stone-200">{confirmation.email}</span>
                        {' · '}
                        {confirmation.regionInterest === 'All'
                          ? 'Uttarakhand Hills & Delhi NCR'
                          : confirmation.regionInterest}
                      </p>
                    </div>
                  </div>
                  <div className="pl-8">
                    <button
                      type="button"
                      onClick={() => setConfirmation(null)}
                      className="text-[11px] text-[#C7A977] hover:text-[#E7D7BA] transition-colors cursor-pointer"
                    >
                      Register another email
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubscribe} noValidate className="space-y-4">
                  {/* Minimal Text-Only Region Focus Selector */}
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px]">
                    <span className="text-stone-500">Interest:</span>
                    {(
                      [
                        { id: 'All', label: 'All Launches' },
                        { id: 'Uttarakhand', label: 'Uttarakhand Hills' },
                        { id: 'Delhi NCR', label: 'Delhi NCR' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setRegionInterest(opt.id)}
                        className={`pb-0.5 transition-colors cursor-pointer ${
                          regionInterest === opt.id
                            ? 'text-[#E7D7BA] border-b border-[#C7A977]'
                            : 'text-stone-400 hover:text-stone-200 border-b border-transparent'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  {/* Architectural Underline Email Field + Poised Submit Button */}
                  <div className="flex flex-col sm:flex-row sm:items-end gap-4">
                    <div className="flex-1">
                      <label htmlFor="footer-newsletter-email" className="sr-only">
                        Email address for new project launches
                      </label>
                      <input
                        id="footer-newsletter-email"
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          if (errorMsg) setErrorMsg(null);
                        }}
                        placeholder="Enter your email address"
                        disabled={submitting}
                        className="w-full min-h-[44px] bg-transparent border-b border-white/25 focus:border-[#C7A977] py-2.5 text-sm text-[#FAF9F6] placeholder:text-stone-500 focus:outline-none transition-colors"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2.5 rounded-sm border border-[#C7A977]/65 text-xs font-medium tracking-[0.06em] text-[#E7D7BA] hover:bg-[#C7A977] hover:text-[#141513] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>{submitting ? 'Registering…' : 'Request Briefings'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {errorMsg && (
                    <p role="alert" className="text-xs text-rose-300">
                      {errorMsg}
                    </p>
                  )}

                  <p className="text-[11px] text-stone-500 leading-relaxed">
                    By subscribing, you consent to receive new project launch notices via email under our{' '}
                    <button
                      type="button"
                      onClick={() => onNavigate('about')}
                      className="text-stone-400 underline underline-offset-2 hover:text-[#E7D7BA] transition-colors cursor-pointer"
                    >
                      DPDP Privacy Notice
                    </button>
                    . Opt out at any time.
                  </p>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Architectural 4-Column Directory */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
        <div className="space-y-4">
          <div className="inline-block bg-[#FAF9F6] px-4 py-2.5 rounded-sm border border-[#C7A977]/30">
            <img
              src="/assets/aistudio/Aaranya_Realty_Mountain_Emblem_a5081884.png"
              alt="Aaranya Realty — Live · Invest · Grow"
              className="h-14 w-auto object-contain mix-blend-multiply"
            />
          </div>
          <div className="w-8 h-px bg-[#C7A977]" />
          <p className="text-xs leading-relaxed text-stone-400">
            Curated mountain villas, residential estates, and verified land across Uttarakhand and Delhi NCR.
          </p>
        </div>

        <div className="space-y-3 text-xs">
          <div className="font-medium text-[#C7A977] tracking-wide">Portfolio</div>
          <ul className="space-y-2.5 text-stone-300">
            <li>
              <button type="button" onClick={() => onNavigate('search')} className="hover:text-white transition-colors cursor-pointer">
                All Verified Properties
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('locations')} className="hover:text-white transition-colors cursor-pointer">
                Uttarakhand &amp; Delhi NCR Guides
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('advisory')} className="hover:text-white transition-colors cursor-pointer">
                EMI Calculator &amp; NRI Advisory
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('partner-portal')} className="hover:text-white transition-colors cursor-pointer">
                Partner Portal &amp; Registration
              </button>
            </li>
          </ul>
        </div>

        <div className="space-y-3 text-xs">
          <div className="font-medium text-[#C7A977] tracking-wide">Governance</div>
          <ul className="space-y-2.5 text-stone-300">
            <li>
              <button type="button" onClick={onOpenAuth} className="hover:text-white transition-colors cursor-pointer">
                Internal CRM Sign In
              </button>
            </li>
            <li>
              <button type="button" onClick={onOpenAuth} className="hover:text-white transition-colors cursor-pointer">
                Partner Portal Sign In
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('about')} className="hover:text-white transition-colors cursor-pointer">
                Privacy (DPDP) &amp; RERA Notice
              </button>
            </li>
          </ul>
        </div>

        <FooterContactUs />
      </div>

      <div className="border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-stone-500">
          <span>© 2026 Aaranya Realty. All rights reserved.</span>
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

function formatTransactionLabel(_tx: TransactionType): string {
  return 'For Sale';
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

