import {
  ArrowRight,
  Calendar,
  ChevronDown,
  ChevronRight,
  Menu,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import type { PortfolioStage } from './PortfolioShowcase';
import type { SearchFilters } from './PublicWebsite';

export type AppSection =
  | 'home'
  | 'search'
  | 'property'
  | 'locations'
  | 'advisory'
  | 'partner-apply'
  | 'about'
  | 'crm'
  | 'partner-portal';

interface NavbarProps {
  activeSection: AppSection;
  onNavigate: (section: AppSection) => void;
  onFilterNavigate: (partial: Partial<SearchFilters>) => void;
  onOpenPortfolioStage: (stage: PortfolioStage) => void;
  onOpenAuth: () => void;
  onOpenBookMeeting: () => void;
}

type CategoryId =
  | 'properties'
  | 'projects'
  | 'destinations'
  | 'advisory'
  | 'partners'
  | 'company';

interface SubCategoryItem {
  label: string;
  action: () => void;
}

interface SubCategoryGroup {
  title: string;
  items: SubCategoryItem[];
}

interface MenuCategory {
  id: CategoryId;
  label: string;
  groups: SubCategoryGroup[];
  previewImage: string;
  previewLabel: string;
  previewAction: () => void;
}

const IMG_HILL_VILLA = '/src/assets/images/hill_luxury_villa_1795839421624.jpg';
const IMG_UPCOMING = '/src/assets/images/upcoming_hill_enclave_1795839914687.jpg';
const IMG_RIDGE_PLOT = '/src/assets/images/scenic_himalayan_ridge_plot_1795840185487.jpg';
const IMG_GLASS_HOME = '/src/assets/images/scenic_glass_hill_home_1795840185653.jpg';
const IMG_VALLEY_ESTATE = '/src/assets/images/hill_valley_estate_1795839424731.jpg';
const IMG_DELIVERED = '/src/assets/images/delivered_heritage_estate_1795839917155.jpg';

export function Navbar({
  activeSection,
  onNavigate,
  onFilterNavigate,
  onOpenPortfolioStage,
  onOpenAuth,
  onOpenBookMeeting,
}: NavbarProps) {
  const { user } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activeCategory, setActiveCategory] = useState<CategoryId>('properties');
  const [mobileExpanded, setMobileExpanded] = useState<CategoryId | null>('properties');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  const closeAndNavigate = (section: AppSection) => {
    setMenuOpen(false);
    if (section === 'crm' && !user) {
      onOpenAuth();
      return;
    }
    onNavigate(section);
  };

  const closeAndFilter = (partial: Partial<SearchFilters>) => {
    setMenuOpen(false);
    onFilterNavigate(partial);
  };

  const closeAndOpenPortfolio = (stage: PortfolioStage) => {
    setMenuOpen(false);
    onOpenPortfolioStage(stage);
  };

  const closeAndOpenAuth = () => {
    setMenuOpen(false);
    onOpenAuth();
  };

  const closeAndBookMeeting = () => {
    setMenuOpen(false);
    onOpenBookMeeting();
  };

  const categories: MenuCategory[] = [
    {
      id: 'properties',
      label: 'Properties',
      groups: [
        {
          title: 'Hills',
          items: [
            {
              label: 'Hillside Villas',
              action: () => closeAndFilter({ market: 'Uttarakhand', category: 'Villa / Lifestyle' }),
            },
            {
              label: 'Mountain Homes',
              action: () => closeAndFilter({ market: 'Uttarakhand', category: 'Residential' }),
            },
            {
              label: 'Hill Land & Plots',
              action: () => closeAndFilter({ market: 'Uttarakhand', category: 'Land / Plots' }),
            },
            {
              label: 'Valley Retreats',
              action: () => closeAndFilter({ market: 'Uttarakhand', category: 'Hospitality' }),
            },
          ],
        },
        {
          title: 'NCR & Commercial',
          items: [
            {
              label: 'Luxury Residences',
              action: () => closeAndFilter({ market: 'Delhi NCR', category: 'Residential' }),
            },
            {
              label: 'Commercial',
              action: () => closeAndFilter({ category: 'Commercial' }),
            },
            {
              label: 'Investment',
              action: () => closeAndFilter({ category: 'Investment' }),
            },
          ],
        },
        {
          title: 'Availability',
          items: [
            {
              label: 'All Properties for Sale',
              action: () => closeAndFilter({}),
            },
            {
              label: 'Ready to Move',
              action: () => closeAndFilter({ possession: 'Ready to Move' }),
            },
          ],
        },
      ],
      previewImage: IMG_HILL_VILLA,
      previewLabel: 'Hillside Villas',
      previewAction: () => closeAndFilter({ market: 'Uttarakhand', category: 'Villa / Lifestyle' }),
    },
    {
      id: 'projects',
      label: 'Projects',
      groups: [
        {
          title: 'Launches & Legacy',
          items: [
            {
              label: 'Upcoming Launches',
              action: () => closeAndOpenPortfolio('upcoming'),
            },
            {
              label: 'Delivered Work',
              action: () => closeAndOpenPortfolio('delivered'),
            },
          ],
        },
        {
          title: 'Possession',
          items: [
            {
              label: 'Ready to Move',
              action: () => closeAndFilter({ possession: 'Ready to Move' }),
            },
            {
              label: 'Under Construction',
              action: () => closeAndFilter({ possession: 'Under Construction' }),
            },
          ],
        },
      ],
      previewImage: IMG_UPCOMING,
      previewLabel: 'Upcoming Launches',
      previewAction: () => closeAndOpenPortfolio('upcoming'),
    },
    {
      id: 'destinations',
      label: 'Destinations',
      groups: [
        {
          title: 'Uttarakhand',
          items: [
            {
              label: 'Dehradun',
              action: () => closeAndFilter({ market: 'Uttarakhand', city: 'Dehradun' }),
            },
            {
              label: 'Mussoorie',
              action: () => closeAndFilter({ market: 'Uttarakhand', city: 'Mussoorie' }),
            },
            {
              label: 'Rishikesh',
              action: () => closeAndFilter({ market: 'Uttarakhand', city: 'Rishikesh' }),
            },
            {
              label: 'Haridwar',
              action: () => closeAndFilter({ market: 'Uttarakhand', city: 'Haridwar' }),
            },
          ],
        },
        {
          title: 'Delhi NCR',
          items: [
            {
              label: 'Gurugram',
              action: () => closeAndFilter({ market: 'Delhi NCR', city: 'Gurugram' }),
            },
            {
              label: 'Noida',
              action: () => closeAndFilter({ market: 'Delhi NCR', city: 'Noida' }),
            },
            {
              label: 'New Delhi',
              action: () => closeAndFilter({ market: 'Delhi NCR', city: 'Delhi' }),
            },
            {
              label: 'Location Guides',
              action: () => closeAndNavigate('locations'),
            },
          ],
        },
      ],
      previewImage: IMG_RIDGE_PLOT,
      previewLabel: 'Uttarakhand Hills',
      previewAction: () => closeAndNavigate('locations'),
    },
    {
      id: 'advisory',
      label: 'Advisory',
      groups: [
        {
          title: 'Calculators',
          items: [
            {
              label: 'EMI Calculator',
              action: () => closeAndNavigate('advisory'),
            },
            {
              label: 'Stamp Duty & Cost',
              action: () => closeAndNavigate('advisory'),
            },
          ],
        },
        {
          title: 'Desks',
          items: [
            {
              label: 'NRI Desk',
              action: () => closeAndNavigate('advisory'),
            },
            {
              label: 'RERA & Legal',
              action: () => closeAndNavigate('advisory'),
            },
          ],
        },
      ],
      previewImage: IMG_GLASS_HOME,
      previewLabel: 'Buyer Advisory',
      previewAction: () => closeAndNavigate('advisory'),
    },
    {
      id: 'partners',
      label: 'Partners',
      groups: [
        {
          title: 'Channel Partners',
          items: [
            {
              label: 'Partner Registration',
              action: () => closeAndNavigate('partner-portal'),
            },
            {
              label: 'Partner Portal',
              action: () => closeAndNavigate('partner-portal'),
            },
            {
              label: 'Partner Sign In',
              action: closeAndOpenAuth,
            },
          ],
        },
      ],
      previewImage: IMG_VALLEY_ESTATE,
      previewLabel: 'Partner Network',
      previewAction: () => closeAndNavigate('partner-portal'),
    },
    {
      id: 'company',
      label: 'Company',
      groups: [
        {
          title: 'About',
          items: [
            {
              label: 'About Us',
              action: () => closeAndNavigate('about'),
            },
            {
              label: 'Privacy & DPDP',
              action: () => closeAndNavigate('about'),
            },
          ],
        },
        {
          title: 'Workspace',
          items: [
            {
              label: 'CRM Workspace',
              action: () => closeAndNavigate('crm'),
            },
            {
              label: user ? `Account · ${user.fullName.split(' ')[0]}` : 'Sign In',
              action: closeAndOpenAuth,
            },
          ],
        },
      ],
      previewImage: IMG_DELIVERED,
      previewLabel: 'Delivered Legacy',
      previewAction: () => closeAndOpenPortfolio('delivered'),
    },
  ];

  const currentCategory =
    categories.find((c) => c.id === activeCategory) || categories[0];

  const isOverlayHero = activeSection === 'home' && !scrolled;

  return (
    <>
      <header
        className={`${
          activeSection === 'home' ? 'fixed top-0 inset-x-0' : 'sticky top-0'
        } z-40 transition-all duration-300 ${
          isOverlayHero
            ? 'bg-gradient-to-b from-[#141513]/35 via-[#141513]/10 to-transparent border-b border-transparent'
            : 'bg-[#FAF9F6]/95 backdrop-blur-md border-b border-[#E7E4DC]'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 md:h-[78px] flex items-center justify-between gap-3 sm:gap-8">
          {/* Left: Aaranya Realty Brand Emblem */}
          <button
            type="button"
            onClick={() => closeAndNavigate('home')}
            aria-label="Aaranya Realty — Home"
            className={`inline-flex items-center shrink-0 transition-all duration-300 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C7A977] ${
              isOverlayHero
                ? 'bg-[#FAF9F6]/95 backdrop-blur-md px-3 py-1 rounded-sm border border-[#C7A977]/35 shadow-sm'
                : 'py-0.5'
            }`}
          >
            <img
              src="/assets/aistudio/Aaranya_Realty_Mountain_Emblem_a5081884.png"
              alt="Aaranya Realty — Live · Invest · Grow"
              className={`w-auto object-contain mix-blend-multiply transition-all duration-300 ${
                isOverlayHero ? 'h-10 sm:h-11' : 'h-12 sm:h-14'
              }`}
            />
          </button>

          {/* Top Right: Private Meeting CTA & Refined Architectural Menu Trigger */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenBookMeeting}
              className={`inline-flex items-center gap-2 min-h-[44px] md:min-h-[42px] px-3 sm:px-5 py-2 rounded-sm text-xs sm:text-sm font-medium tracking-wide transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C7A977] ${
                isOverlayHero
                  ? 'border border-[#C7A977]/70 bg-[#0F3D2E]/85 backdrop-blur-md text-[#FAF9F6] hover:bg-[#0F3D2E] hover:border-[#C7A977]'
                  : 'border border-[#0F3D2E] bg-[#0F3D2E] text-[#FAF9F6] hover:bg-[#0A2E22] hover:border-[#0A2E22]'
              }`}
            >
              <Calendar className="w-4 h-4 shrink-0" />
              <span>Book a Meeting</span>
            </button>

            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={menuOpen}
              aria-controls="aaranya-structured-menu"
              className={`inline-flex items-center gap-2 sm:gap-2.5 min-h-[44px] md:min-h-[42px] px-3.5 sm:px-5 py-2 rounded-sm text-xs sm:text-sm font-medium tracking-wide transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C7A977] ${
                isOverlayHero
                  ? 'border border-white/30 bg-[#141513]/30 backdrop-blur-md text-white hover:bg-white hover:text-[#141513]'
                  : 'border border-[#141513] bg-[#141513] text-[#FAF9F6] hover:bg-[#0F3D2E] hover:border-[#0F3D2E]'
              }`}
            >
              <Menu className="w-4 h-4 shrink-0" />
              <span>Menu</span>
            </button>
          </div>
        </div>
      </header>

      {/* Architectural Obsidian & Alabaster Slide-Over Menu */}
      <div
        id="aaranya-structured-menu"
        role="dialog"
        aria-modal="true"
        aria-label="Site navigation"
        className={`fixed inset-0 z-50 transition-opacity duration-200 ${
          menuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      >
        <div
          onClick={() => setMenuOpen(false)}
          className="absolute inset-0 bg-[#141513]/70 backdrop-blur-[3px]"
        />

        <div
          className={`absolute inset-y-0 right-0 w-full max-w-4xl bg-[#FAF9F6] shadow-2xl flex flex-col transition-transform duration-200 ease-out ${
            menuOpen ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          {/* Drawer Header */}
          <div className="h-[78px] px-5 sm:px-8 border-b border-[#E7E4DC] bg-[#FAF9F6] flex items-center justify-between gap-4 shrink-0">
            <button
              type="button"
              onClick={() => closeAndNavigate('home')}
              aria-label="Aaranya Realty — Home"
              className="inline-flex items-center cursor-pointer"
            >
              <img
                src="/assets/aistudio/Aaranya_Realty_Mountain_Emblem_a5081884.png"
                alt="Aaranya Realty"
                className="h-12 sm:h-14 w-auto object-contain mix-blend-multiply"
              />
            </button>

            <div className="flex items-center gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={closeAndBookMeeting}
                className="hidden sm:inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-sm border border-[#0F3D2E] bg-[#0F3D2E] hover:bg-[#0A2E22] text-xs sm:text-sm font-medium text-[#FAF9F6] transition-colors whitespace-nowrap cursor-pointer"
              >
                <Calendar className="w-3.5 h-3.5 shrink-0" />
                <span>Book a Meeting</span>
              </button>
              <button
                type="button"
                onClick={closeAndOpenAuth}
                className="min-h-[40px] px-4 py-2 rounded-sm border border-[#DED9CE] hover:border-[#9A7B4F] text-xs sm:text-sm font-medium text-[#171916] transition-colors whitespace-nowrap cursor-pointer"
              >
                {user ? user.fullName.split(' ')[0] : 'Sign In'}
              </button>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Close menu"
                className="inline-flex items-center justify-center w-11 h-11 rounded-sm text-[#171916] hover:bg-[#F4F1EA] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F3D2E]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Desktop 2-Pane: Obsidian Category Rail + Warm Alabaster Sub-Category Pane */}
          <div className="hidden md:grid md:grid-cols-12 flex-1 min-h-0 overflow-hidden">
            <nav
              aria-label="Menu categories"
              className="col-span-4 bg-[#141513] text-[#FAF9F6] p-6 flex flex-col justify-between overflow-y-auto"
            >
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => closeAndNavigate('home')}
                  className={`w-full flex items-center justify-between px-4 py-3.5 rounded-sm text-left font-display text-2xl font-normal tracking-wide transition-colors cursor-pointer ${
                    activeSection === 'home'
                      ? 'text-[#C7A977] bg-white/[0.06]'
                      : 'text-stone-300 hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  <span>Home</span>
                  <ArrowRight className="w-4 h-4 opacity-50" />
                </button>

                {categories.map((cat) => {
                  const isSelected = cat.id === currentCategory.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onMouseEnter={() => setActiveCategory(cat.id)}
                      onFocus={() => setActiveCategory(cat.id)}
                      onClick={() => setActiveCategory(cat.id)}
                      aria-current={isSelected ? 'true' : undefined}
                      className={`w-full flex items-center justify-between px-4 py-3.5 rounded-sm text-left font-display text-2xl font-normal tracking-wide transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-white/[0.08] text-[#C7A977]'
                          : 'text-stone-300 hover:text-white hover:bg-white/[0.04]'
                      }`}
                    >
                      <span>{cat.label}</span>
                      <ChevronRight
                        className={`w-4 h-4 transition-transform ${
                          isSelected ? 'translate-x-0.5 text-[#C7A977]' : 'text-stone-500'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>

              <div className="pt-6 mt-6 border-t border-white/10 px-4 text-xs text-stone-400 space-y-1">
                <div className="text-[#C7A977]">Dehradun · Mussoorie · Gurugram</div>
              </div>
            </nav>

            <div className="col-span-8 bg-[#FAF9F6] p-9 flex flex-col justify-between gap-8 overflow-y-auto">
              <div className="space-y-7">
                <div className="pb-4 border-b border-[#E7E4DC]">
                  <h2 className="font-display text-3xl font-medium text-[#171916]">
                    {currentCategory.label}
                  </h2>
                </div>

                <div
                  className={`grid gap-8 ${
                    currentCategory.groups.length === 3
                      ? 'grid-cols-3'
                      : currentCategory.groups.length === 2
                        ? 'grid-cols-2'
                        : 'grid-cols-1 max-w-xs'
                  }`}
                >
                  {currentCategory.groups.map((group) => (
                    <div key={group.title} className="space-y-3">
                      <div className="text-xs font-medium text-[#9A7B4F] tracking-wide">
                        {group.title}
                      </div>
                      <ul className="divide-y divide-[#ECE8DF]">
                        {group.items.map((item) => (
                          <li key={item.label}>
                            <button
                              type="button"
                              onClick={item.action}
                              className="group w-full py-2.5 flex items-center justify-between gap-2 text-left text-sm font-medium text-[#2A2C28] hover:text-[#0F3D2E] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F3D2E]"
                            >
                              <span className="truncate">{item.label}</span>
                              <ArrowRight className="w-3.5 h-3.5 text-[#B5AEA0] group-hover:text-[#9A7B4F] group-hover:translate-x-0.5 transition-all shrink-0" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>

              {/* Quiet Architectural Preview */}
              <button
                type="button"
                onClick={currentCategory.previewAction}
                className="group relative h-44 rounded-md overflow-hidden text-left cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F3D2E]"
              >
                {failedImages[currentCategory.previewImage] ? (
                  <div className="w-full h-full bg-gradient-to-br from-[#141513] to-[#0F3D2E]" />
                ) : (
                  <img
                    src={currentCategory.previewImage}
                    alt={currentCategory.previewLabel}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setFailedImages((prev) => ({
                        ...prev,
                        [currentCategory.previewImage]: true,
                      }))
                    }
                    className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-[#141513]/80 via-transparent to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-5 flex items-center justify-between text-white">
                  <span className="font-display text-2xl font-medium">
                    {currentCategory.previewLabel}
                  </span>
                  <ArrowRight className="w-4 h-4 text-[#C7A977] transition-transform group-hover:translate-x-0.5" />
                </div>
              </button>
            </div>
          </div>

          {/* Mobile Accordion */}
          <div className="md:hidden flex-1 overflow-y-auto px-5 py-3 divide-y divide-[#E7E4DC] bg-[#FAF9F6]">
            <button
              type="button"
              onClick={() => closeAndNavigate('home')}
              className="w-full min-h-[48px] py-3 flex items-center justify-between text-left font-display text-2xl font-medium text-[#171916]"
            >
              <span>Home</span>
              <ArrowRight className="w-4 h-4 text-[#9A7B4F]" />
            </button>

            {categories.map((cat) => {
              const isOpen = mobileExpanded === cat.id;
              return (
                <div key={cat.id} className="py-1">
                  <button
                    type="button"
                    onClick={() => setMobileExpanded(isOpen ? null : cat.id)}
                    aria-expanded={isOpen}
                    className="w-full min-h-[48px] py-3 flex items-center justify-between text-left font-display text-2xl font-medium text-[#171916]"
                  >
                    <span className={isOpen ? 'text-[#0F3D2E]' : ''}>{cat.label}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#64615A] transition-transform ${
                        isOpen ? 'rotate-180 text-[#9A7B4F]' : ''
                      }`}
                    />
                  </button>

                  {isOpen && (
                    <div className="pb-4 pl-2 space-y-4">
                      {cat.groups.map((group) => (
                        <div key={group.title} className="space-y-1">
                          <div className="text-xs font-medium text-[#9A7B4F] px-2">
                            {group.title}
                          </div>
                          {group.items.map((item) => (
                            <button
                              key={item.label}
                              type="button"
                              onClick={item.action}
                              className="w-full min-h-[44px] px-2 py-2 rounded-sm flex items-center justify-between text-left text-sm font-medium text-[#2A2C28] hover:bg-[#F4F1EA]"
                            >
                              <span>{item.label}</span>
                              <ArrowRight className="w-3.5 h-3.5 text-[#9A7B4F]" />
                            </button>
                          ))}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
}
