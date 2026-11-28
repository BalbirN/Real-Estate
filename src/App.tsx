import { useCallback, useEffect, useState } from 'react';
import { AuthModal } from './components/AuthModal';
import { BookMeetingModal } from './components/BookMeetingModal';
import { CrmWorkspace } from './components/CrmWorkspace';
import { MetaTags } from './components/MetaTags';
import { Navbar, type AppSection } from './components/Navbar';
import { PartnerPortal } from './components/PartnerPortal';
import type { PortfolioStage } from './components/PortfolioShowcase';
import { DEFAULT_FILTERS, PublicWebsite, type SearchFilters } from './components/PublicWebsite';
import { AuthProvider, useAuth } from './context/AuthContext';
import type { PublicProperty } from './shared/types';

function readInitialRoute(): {
  section: AppSection;
  slug: string | null;
  filters: SearchFilters;
} {
  const path = window.location.pathname;
  const params = new URLSearchParams(window.location.search);

  const filters: SearchFilters = {
    market: params.get('market') || 'all',
    city: params.get('city') || 'all',
    category: params.get('category') || 'all',
    transactionType: params.get('tx') || 'all',
    bhk: params.get('bhk') || 'all',
    maxPrice: params.get('maxPrice') || '',
    possession: params.get('possession') || 'all',
    q: params.get('q') || '',
    sort: params.get('sort') || 'newest',
  };

  if (path.startsWith('/property/')) {
    return { section: 'property', slug: decodeURIComponent(path.replace('/property/', '')), filters };
  }
  if (path === '/search') return { section: 'search', slug: null, filters };
  if (path === '/locations') return { section: 'locations', slug: null, filters };
  if (path === '/advisory') return { section: 'advisory', slug: null, filters };
  if (path === '/partner-portal' || path === '/partner-apply') {
    return { section: 'partner-portal', slug: null, filters };
  }
  if (path === '/about') return { section: 'about', slug: null, filters };
  return { section: 'home', slug: null, filters };
}

function buildSearchUrl(filters: SearchFilters): string {
  const params = new URLSearchParams();
  if (filters.market !== 'all') params.set('market', filters.market);
  if (filters.city !== 'all') params.set('city', filters.city);
  if (filters.category !== 'all') params.set('category', filters.category);
  if (filters.transactionType !== 'all') params.set('tx', filters.transactionType);
  if (filters.bhk !== 'all') params.set('bhk', filters.bhk);
  if (filters.maxPrice) params.set('maxPrice', filters.maxPrice);
  if (filters.possession !== 'all') params.set('possession', filters.possession);
  if (filters.q) params.set('q', filters.q);
  if (filters.sort !== 'newest') params.set('sort', filters.sort);
  const qs = params.toString();
  return qs ? `/search?${qs}` : '/search';
}

function AppShell() {
  const { user } = useAuth();
  const initial = readInitialRoute();
  const [section, setSection] = useState<AppSection>(initial.section);
  const [selectedSlug, setSelectedSlug] = useState<string | null>(initial.slug);
  const [activeProperty, setActiveProperty] = useState<PublicProperty | null>(null);
  const [filters, setFilters] = useState<SearchFilters>(initial.filters);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [bookMeetingOpen, setBookMeetingOpen] = useState(false);
  const [portfolioFocusTab, setPortfolioFocusTab] = useState<PortfolioStage | null>(null);
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  useEffect(() => {
    const onQuotaExceeded = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  const navigate = useCallback((next: AppSection) => {
    setSection(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    const pathMap: Record<AppSection, string> = {
      home: '/',
      search: '/search',
      property: '/search',
      locations: '/locations',
      advisory: '/advisory',
      'partner-apply': '/partner-apply',
      about: '/about',
      crm: '/crm',
      'partner-portal': '/partner-portal',
    };
    window.history.pushState({}, '', pathMap[next]);
  }, []);

  const handleUpdateFilters = useCallback((next: SearchFilters, navigateToSearch = false) => {
    setFilters(next);
    const url = buildSearchUrl(next);
    if (navigateToSearch) {
      setSection('search');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      window.history.pushState({}, '', url);
    } else {
      window.history.replaceState({}, '', url);
    }
  }, []);

  const handleSelectProperty = useCallback((slug: string) => {
    setSelectedSlug(slug);
    setSection('property');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    window.history.pushState({}, '', `/property/${encodeURIComponent(slug)}`);
  }, []);

  // Support browser back/forward navigation cleanly
  useEffect(() => {
    const onPopState = () => {
      const parsed = readInitialRoute();
      setSection(parsed.section);
      setSelectedSlug(parsed.slug);
      setFilters(parsed.filters);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const handleSignedIn = useCallback(
    (role: string) => {
      if (role === 'CHANNEL_PARTNER') {
        navigate('partner-portal');
      } else {
        navigate('crm');
      }
    },
    [navigate]
  );

  // If user signs out while on protected CRM workspace, return cleanly to home
  useEffect(() => {
    if (!user && section === 'crm') {
      setSection('home');
    }
  }, [user, section]);

  const handleOpenPortfolioStage = useCallback((stage: PortfolioStage) => {
    setPortfolioFocusTab(stage);
    setSection('home');
    window.history.pushState({}, '', '/');
    window.setTimeout(() => {
      const el = document.getElementById('portfolio-showcase');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 80);
  }, []);

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#171916]">
      <MetaTags
        section={section}
        filters={filters}
        property={section === 'property' ? activeProperty : null}
        selectedSlug={selectedSlug}
      />
      {mapsQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}
      <Navbar
        activeSection={section}
        onNavigate={navigate}
        onFilterNavigate={(partial) =>
          handleUpdateFilters({ ...DEFAULT_FILTERS, ...partial }, true)
        }
        onOpenPortfolioStage={handleOpenPortfolioStage}
        onOpenAuth={() => setAuthModalOpen(true)}
        onOpenBookMeeting={() => setBookMeetingOpen(true)}
      />

      {section === 'crm' ? (
        <CrmWorkspace onOpenAuth={() => setAuthModalOpen(true)} />
      ) : section === 'partner-portal' ? (
        <PartnerPortal onOpenAuth={() => setAuthModalOpen(true)} />
      ) : (
        <PublicWebsite
          section={section}
          selectedSlug={selectedSlug}
          filters={filters}
          portfolioFocusTab={portfolioFocusTab}
          onUpdateFilters={handleUpdateFilters}
          onNavigate={navigate}
          onSelectProperty={handleSelectProperty}
          onOpenAuth={() => setAuthModalOpen(true)}
          onActivePropertyChange={setActiveProperty}
        />
      )}

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSignedIn={handleSignedIn}
      />

      <BookMeetingModal
        open={bookMeetingOpen}
        onClose={() => setBookMeetingOpen(false)}
      />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  );
}
