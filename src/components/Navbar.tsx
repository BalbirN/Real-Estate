import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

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
  onOpenAuth: () => void;
}

export function Navbar({ activeSection, onNavigate, onOpenAuth }: NavbarProps) {
  const { user } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: { id: AppSection; label: string }[] = [
    { id: 'search', label: 'Properties' },
    { id: 'locations', label: 'Locations' },
    { id: 'advisory', label: 'Advisory' },
    { id: 'partner-portal', label: 'Partner Portal' },
    { id: 'crm', label: 'CRM' },
  ];

  const handleLinkClick = (id: AppSection) => {
    setMobileOpen(false);
    if ((id === 'crm' || id === 'partner-portal') && !user) {
      onOpenAuth();
      return;
    }
    onNavigate(id);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 md:h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single clean wordmark */}
        <button
          type="button"
          onClick={() => {
            setMobileOpen(false);
            onNavigate('home');
          }}
          className="font-display text-xl font-semibold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0F4C3A] cursor-pointer"
        >
          Aaroh Estates
        </button>

        {/* Zone 2: 5 concise single-line text nav links */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
          {navItems.map((item) => {
            const isActive =
              activeSection === item.id ||
              (item.id === 'search' && activeSection === 'property') ||
              (item.id === 'partner-portal' && activeSection === 'partner-apply');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleLinkClick(item.id)}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0F4C3A] ${
                  isActive
                    ? 'text-[#0F4C3A] border-[#0F4C3A]'
                    : 'border-transparent hover:text-slate-900 hover:border-slate-300'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action (desktop) + mobile menu toggle */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenAuth}
            className="hidden md:inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-white bg-[#0F4C3A] hover:bg-[#0B3B2D] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F4C3A]"
          >
            {user ? user.fullName.split(' ')[0] : 'Sign In'}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile responsive navigation drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-1 shadow-lg">
          <button
            type="button"
            onClick={() => handleLinkClick('home')}
            className={`w-full text-left px-3 py-3 min-h-[44px] rounded-lg text-base font-medium ${
              activeSection === 'home' ? 'bg-slate-100 text-[#0F4C3A]' : 'text-slate-700 hover:bg-slate-50'
            }`}
          >
            Home
          </button>
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleLinkClick(item.id)}
              className={`w-full text-left px-3 py-3 min-h-[44px] rounded-lg text-base font-medium ${
                activeSection === item.id ? 'bg-slate-100 text-[#0F4C3A]' : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onNavigate('partner-apply');
            }}
            className="w-full text-left px-3 py-3 min-h-[44px] rounded-lg text-base font-medium text-slate-700 hover:bg-slate-50"
          >
            Become a Channel Partner
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onNavigate('about');
            }}
            className={`w-full text-left px-3 py-3 min-h-[44px] rounded-lg text-base font-medium ${
              activeSection === 'about' ? 'bg-slate-100 text-[#0F4C3A]' : 'text-slate-700 hover:bg-slate-50'
            }`}
          >
            About &amp; Privacy
          </button>
          <div className="pt-3 mt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenAuth();
              }}
              className="w-full py-3 min-h-[44px] px-4 rounded-lg bg-[#0F4C3A] text-white text-sm font-medium hover:bg-[#0B3B2D] transition-colors"
            >
              {user ? `Account · ${user.fullName}` : 'Sign In to CRM / Partner Portal'}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
