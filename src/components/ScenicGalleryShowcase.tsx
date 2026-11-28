import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type { SearchFilters } from './PublicWebsite';

const IMG_RIDGE_PLOT = '/src/assets/images/scenic_himalayan_ridge_plot_1795840185487.jpg';
const IMG_GLASS_HOME = '/src/assets/images/scenic_glass_hill_home_1795840185653.jpg';
const IMG_VILLA_POOL = '/src/assets/images/scenic_stone_villa_pool_1795840178681.jpg';
const IMG_HILL_VILLA = '/src/assets/images/hill_luxury_villa_1795839421624.jpg';
const IMG_HILL_HOME = '/src/assets/images/hill_mountain_home_1795839424223.jpg';
const IMG_HILL_LAND = '/src/assets/images/hill_scenic_land_1795839424664.jpg';
const IMG_HILL_ESTATE = '/src/assets/images/hill_valley_estate_1795839424731.jpg';
const IMG_UPCOMING = '/src/assets/images/upcoming_hill_enclave_1795839914687.jpg';

interface ScenicItem {
  id: string;
  title: string;
  location: string;
  image: string;
  filter: Partial<SearchFilters>;
}

const PANORAMA_SLIDES: ScenicItem[] = [
  {
    id: 'pan-glass-home',
    title: 'Cloud-Deck Glass Residence',
    location: 'Mussoorie Ridge · Uttarakhand',
    image: IMG_GLASS_HOME,
    filter: { market: 'Uttarakhand', category: 'Residential' },
  },
  {
    id: 'pan-ridge-land',
    title: 'Himalayan Ridge Terraces',
    location: 'Garhwal Foothills · Uttarakhand',
    image: IMG_RIDGE_PLOT,
    filter: { market: 'Uttarakhand', category: 'Land / Plots' },
  },
  {
    id: 'pan-villa-pool',
    title: 'Sunrise Infinity Terrace',
    location: 'Upper Rajpur · Dehradun',
    image: IMG_VILLA_POOL,
    filter: { market: 'Uttarakhand', category: 'Villa / Lifestyle' },
  },
  {
    id: 'pan-valley-estate',
    title: 'Landour Cedar Estate',
    location: 'Landour · Mussoorie',
    image: IMG_HILL_ESTATE,
    filter: { market: 'Uttarakhand', category: 'Hospitality' },
  },
  {
    id: 'pan-twilight-enclave',
    title: 'Cloudridge Villa Enclave',
    location: 'Dehradun Hills · Uttarakhand',
    image: IMG_UPCOMING,
    filter: { market: 'Uttarakhand', category: 'Villa / Lifestyle' },
  },
];

const MOSAIC_TILES: (ScenicItem & { span: string; heightClass: string })[] = [
  {
    id: 'mos-villa',
    title: 'Hillside Villas',
    location: 'Dehradun · Mussoorie',
    image: IMG_HILL_VILLA,
    span: 'lg:col-span-7',
    heightClass: 'min-h-[300px] sm:min-h-[420px]',
    filter: { market: 'Uttarakhand', category: 'Villa / Lifestyle' },
  },
  {
    id: 'mos-glass',
    title: 'Above-the-Clouds Homes',
    location: 'Cedar Ridge',
    image: IMG_GLASS_HOME,
    span: 'lg:col-span-5',
    heightClass: 'min-h-[300px] sm:min-h-[420px]',
    filter: { market: 'Uttarakhand', category: 'Residential' },
  },
  {
    id: 'mos-pool',
    title: 'Infinity Valley Terraces',
    location: 'Upper Rajpur',
    image: IMG_VILLA_POOL,
    span: 'lg:col-span-4',
    heightClass: 'min-h-[260px] sm:min-h-[340px]',
    filter: { market: 'Uttarakhand', category: 'Villa / Lifestyle' },
  },
  {
    id: 'mos-land',
    title: 'Terraced Hill Land',
    location: 'Himalayan Foothills',
    image: IMG_RIDGE_PLOT,
    span: 'lg:col-span-4',
    heightClass: 'min-h-[260px] sm:min-h-[340px]',
    filter: { market: 'Uttarakhand', category: 'Land / Plots' },
  },
  {
    id: 'mos-pine-home',
    title: 'Pine Forest Residences',
    location: 'Jakhan · Dehradun',
    image: IMG_HILL_HOME,
    span: 'lg:col-span-4',
    heightClass: 'min-h-[260px] sm:min-h-[340px]',
    filter: { market: 'Uttarakhand', category: 'Residential' },
  },
  {
    id: 'mos-plots-valley',
    title: 'Meadow Estates & Plots',
    location: 'Rishikesh Foothills',
    image: IMG_HILL_LAND,
    span: 'lg:col-span-5',
    heightClass: 'min-h-[280px] sm:min-h-[380px]',
    filter: { market: 'Uttarakhand', category: 'Land / Plots' },
  },
  {
    id: 'mos-landour',
    title: 'Heritage Stone Estates',
    location: 'Landour · Mussoorie',
    image: IMG_HILL_ESTATE,
    span: 'lg:col-span-7',
    heightClass: 'min-h-[280px] sm:min-h-[380px]',
    filter: { market: 'Uttarakhand', category: 'Hospitality' },
  },
];

const LIGHTBOX_ITEMS: ScenicItem[] = [
  ...PANORAMA_SLIDES,
  {
    id: 'lb-hill-villa',
    title: 'Hillside Stone & Glass Villa',
    location: 'Dehradun · Mussoorie',
    image: IMG_HILL_VILLA,
    filter: { market: 'Uttarakhand', category: 'Villa / Lifestyle' },
  },
  {
    id: 'lb-pine-home',
    title: 'Pine Forest Mountain Home',
    location: 'Jakhan Ridge · Dehradun',
    image: IMG_HILL_HOME,
    filter: { market: 'Uttarakhand', category: 'Residential' },
  },
  {
    id: 'lb-meadow-land',
    title: 'Terraced Meadow Land Parcel',
    location: 'Rishikesh Foothills',
    image: IMG_HILL_LAND,
    filter: { market: 'Uttarakhand', category: 'Land / Plots' },
  },
];

interface ScenicGalleryShowcaseProps {
  onSelectFilter: (partial: Partial<SearchFilters>) => void;
}

export function ScenicGalleryShowcase({ onSelectFilter }: ScenicGalleryShowcaseProps) {
  const [slideIdx, setSlideIdx] = useState(0);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  // Keyboard navigation when fullscreen lightbox is open
  useEffect(() => {
    if (lightboxIdx === null) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIdx(null);
      if (e.key === 'ArrowRight') {
        setLightboxIdx((prev) =>
          prev === null ? null : (prev + 1) % LIGHTBOX_ITEMS.length
        );
      }
      if (e.key === 'ArrowLeft') {
        setLightboxIdx((prev) =>
          prev === null
            ? null
            : (prev - 1 + LIGHTBOX_ITEMS.length) % LIGHTBOX_ITEMS.length
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [lightboxIdx]);

  const currentSlide = PANORAMA_SLIDES[slideIdx];
  const openLightboxForImage = (imageUrl: string) => {
    const found = LIGHTBOX_ITEMS.findIndex((i) => i.image === imageUrl);
    setLightboxIdx(found >= 0 ? found : 0);
  };

  return (
    <section
      aria-labelledby="scenic-gallery-heading"
      className="bg-[#FAF9F6] py-16 sm:py-24"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-20 sm:space-y-28">
        {/* Part A: Widescreen Architectural Highlights Slider */}
        <div className="space-y-5">
          <div className="flex items-end justify-between gap-4">
            <div className="space-y-2">
              <div className="w-10 h-px bg-[#9A7B4F]" />
              <h2
                id="scenic-gallery-heading"
                className="font-display text-3xl sm:text-5xl font-medium text-[#171916] headline-balance"
              >
                In the hills
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setSlideIdx(
                    (prev) => (prev - 1 + PANORAMA_SLIDES.length) % PANORAMA_SLIDES.length
                  )
                }
                aria-label="Previous scenic highlight"
                className="w-11 h-11 rounded-sm border border-[#DED9CE] bg-white hover:border-[#171916] text-[#171916] flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setSlideIdx((prev) => (prev + 1) % PANORAMA_SLIDES.length)}
                aria-label="Next scenic highlight"
                className="w-11 h-11 rounded-sm border border-[#DED9CE] bg-white hover:border-[#171916] text-[#171916] flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Main Panoramic Visual Stage */}
          <div className="relative rounded-md overflow-hidden bg-[#141513] h-[360px] sm:h-[500px] lg:h-[600px]">
            {PANORAMA_SLIDES.map((slide, idx) => {
              const isActive = idx === slideIdx;
              return (
                <div
                  key={slide.id}
                  className={`absolute inset-0 transition-opacity duration-700 ease-out ${
                    isActive ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
                  }`}
                >
                  {failedImages[slide.image] ? (
                    <div className="w-full h-full bg-gradient-to-br from-[#141513] via-[#0F3D2E] to-[#141513]" />
                  ) : (
                    <img
                      src={slide.image}
                      alt={`${slide.title}, ${slide.location}`}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [slide.image]: true }))
                      }
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>
              );
            })}

            <div className="absolute inset-0 z-20 bg-gradient-to-t from-[#141513]/80 via-[#141513]/15 to-transparent pointer-events-none" />

            <button
              type="button"
              onClick={() => openLightboxForImage(currentSlide.image)}
              aria-label={`View ${currentSlide.title} fullscreen`}
              className="absolute top-5 right-5 z-30 w-10 h-10 rounded-sm bg-[#141513]/55 hover:bg-[#141513]/85 backdrop-blur-xs border border-white/15 text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <Maximize2 className="w-4 h-4" />
            </button>

            <div className="absolute inset-x-0 bottom-0 z-30 p-6 sm:p-10 flex items-end justify-between gap-4 text-white">
              <div>
                <div className="text-xs text-[#E7D7BA] tracking-wide">{currentSlide.location}</div>
                <div className="font-display text-3xl sm:text-4xl font-medium mt-1">
                  {currentSlide.title}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onSelectFilter(currentSlide.filter)}
                className="inline-flex items-center gap-2 min-h-[42px] px-5 py-2 rounded-sm bg-white/15 hover:bg-white hover:text-[#141513] backdrop-blur-xs border border-white/30 text-xs sm:text-sm font-medium text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>View Collection</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Scenic Thumbnail Filmstrip */}
          <div className="grid grid-cols-5 gap-2.5 sm:gap-3.5">
            {PANORAMA_SLIDES.map((slide, idx) => {
              const isActive = idx === slideIdx;
              return (
                <button
                  key={slide.id}
                  type="button"
                  onClick={() => setSlideIdx(idx)}
                  aria-label={`Show ${slide.title}`}
                  aria-pressed={isActive}
                  className={`relative aspect-[16/9] rounded-sm overflow-hidden cursor-pointer transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F3D2E] ${
                    isActive
                      ? 'ring-2 ring-[#9A7B4F] ring-offset-2 ring-offset-[#FAF9F6] opacity-100'
                      : 'opacity-60 hover:opacity-100'
                  }`}
                >
                  <img
                    src={slide.image}
                    alt={slide.title}
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* Part B: Edge-to-Edge Scenic Architectural Mosaic */}
        <div className="space-y-7">
          <div className="flex items-end justify-between gap-4">
            <div className="space-y-2">
              <div className="w-10 h-px bg-[#9A7B4F]" />
              <h2 className="font-display text-3xl sm:text-4xl font-medium text-[#171916] headline-balance">
                Villas, homes &amp; hill land
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onSelectFilter({ market: 'Uttarakhand' })}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0F3D2E] hover:text-[#9A7B4F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>All hill estates</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
            {MOSAIC_TILES.map((tile) => (
              <div
                key={tile.id}
                className={`group relative rounded-md overflow-hidden bg-[#141513] ${tile.span} ${tile.heightClass}`}
              >
                <button
                  type="button"
                  onClick={() => onSelectFilter(tile.filter)}
                  className="block w-full h-full text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F3D2E]"
                >
                  {failedImages[tile.image] ? (
                    <div className="absolute inset-0 bg-gradient-to-br from-[#141513] via-[#0F3D2E] to-[#141513]" />
                  ) : (
                    <img
                      src={tile.image}
                      alt={`${tile.title} — ${tile.location}`}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [tile.image]: true }))
                      }
                      className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#141513]/80 via-[#141513]/15 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-6 flex items-end justify-between gap-3 text-white">
                    <div>
                      <div className="text-xs text-[#E7D7BA] tracking-wide">{tile.location}</div>
                      <div className="font-display text-2xl sm:text-3xl font-medium mt-0.5">
                        {tile.title}
                      </div>
                    </div>
                    <span className="w-9 h-9 rounded-sm bg-white/10 backdrop-blur-xs border border-white/25 flex items-center justify-center shrink-0 transition-all duration-200 group-hover:bg-white group-hover:text-[#141513]">
                      <ArrowRight className="w-4 h-4" />
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => openLightboxForImage(tile.image)}
                  aria-label={`Expand ${tile.title} photo`}
                  className="absolute top-3.5 right-3.5 w-9 h-9 rounded-sm bg-[#141513]/50 hover:bg-[#141513]/85 backdrop-blur-xs border border-white/15 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity cursor-pointer"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Fullscreen Unobstructed Scenic Lightbox */}
      {lightboxIdx !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Scenic property gallery lightbox"
          onClick={() => setLightboxIdx(null)}
          className="fixed inset-0 z-50 bg-[#0D0E0C]/96 backdrop-blur-sm flex flex-col justify-between p-4 sm:p-8"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex items-center justify-between gap-4 text-white"
          >
            <div className="font-mono text-xs text-[#C7A977] tabular-nums">
              {String(lightboxIdx + 1).padStart(2, '0')} /{' '}
              {String(LIGHTBOX_ITEMS.length).padStart(2, '0')}
            </div>
            <button
              type="button"
              onClick={() => setLightboxIdx(null)}
              aria-label="Close fullscreen gallery"
              className="w-11 h-11 rounded-sm border border-white/15 bg-white/5 hover:bg-white/15 text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex-1 flex items-center justify-center my-4 min-h-0"
          >
            <button
              type="button"
              onClick={() =>
                setLightboxIdx(
                  (lightboxIdx - 1 + LIGHTBOX_ITEMS.length) % LIGHTBOX_ITEMS.length
                )
              }
              aria-label="Previous image"
              className="absolute left-0 sm:left-2 z-10 w-11 h-11 rounded-sm border border-white/15 bg-[#141513]/70 hover:bg-white hover:text-[#141513] text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <img
              src={LIGHTBOX_ITEMS[lightboxIdx].image}
              alt={LIGHTBOX_ITEMS[lightboxIdx].title}
              referrerPolicy="no-referrer"
              className="max-h-full max-w-full object-contain rounded-sm shadow-2xl"
            />

            <button
              type="button"
              onClick={() =>
                setLightboxIdx((lightboxIdx + 1) % LIGHTBOX_ITEMS.length)
              }
              aria-label="Next image"
              className="absolute right-0 sm:right-2 z-10 w-11 h-11 rounded-sm border border-white/15 bg-[#141513]/70 hover:bg-white hover:text-[#141513] text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          <div
            onClick={(e) => e.stopPropagation()}
            className="flex flex-wrap items-end justify-between gap-4 text-white max-w-5xl w-full mx-auto pt-4 border-t border-white/10"
          >
            <div>
              <div className="text-xs text-[#C7A977]">
                {LIGHTBOX_ITEMS[lightboxIdx].location}
              </div>
              <div className="font-display text-2xl sm:text-3xl font-medium mt-0.5">
                {LIGHTBOX_ITEMS[lightboxIdx].title}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                const filter = LIGHTBOX_ITEMS[lightboxIdx].filter;
                setLightboxIdx(null);
                onSelectFilter(filter);
              }}
              className="inline-flex items-center gap-2 min-h-[42px] px-5 py-2 rounded-sm bg-[#0F3D2E] hover:bg-[#175540] text-white text-sm font-medium transition-colors cursor-pointer"
            >
              <span>Explore Similar Properties</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
