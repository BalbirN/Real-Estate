import { useCallback, useEffect, useState } from 'react';
import { AuthModal } from './components/AuthModal';
import { CrmWorkspace } from './components/CrmWorkspace';
import { Navbar, type AppSection } from './components/Navbar';
import { PartnerPortal } from './components/PartnerPortal';
import { PublicWebsite, type SearchFilters } from './components/PublicWebsite';
import { AuthProvider, useAuth } from './context/AuthContext';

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
  if (path === '/partner-apply') return { section: 'partner-apply', slug: null, filters };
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
  const [filters, setFilters] = useState<SearchFilters>(initial.filters);
  const [authModalOpen, setAuthModalOpen] = useState(false);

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

  // If user signs out while on protected workspace, return cleanly to home
  useEffect(() => {
    if (!user && (section === 'crm' || section === 'partner-portal')) {
      setSection('home');
    }
  }, [user, section]);

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <Navbar
        activeSection={section}
        onNavigate={navigate}
        onOpenAuth={() => setAuthModalOpen(true)}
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
          onUpdateFilters={handleUpdateFilters}
          onNavigate={navigate}
          onSelectProperty={handleSelectProperty}
          onOpenAuth={() => setAuthModalOpen(true)}
        />
      )}

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSignedIn={handleSignedIn}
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
