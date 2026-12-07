import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { AppPage, LanguageCode } from '../types/vilaipath';
import { TRANSLATIONS } from '../i18n/translations';

interface NavbarProps {
  currentPage: AppPage;
  onNavigate: (page: AppPage) => void;
  language: LanguageCode;
}

export function Navbar({ currentPage, onNavigate, language }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const t = TRANSLATIONS[language].nav;

  const navLinks: Array<{ page: AppPage; label: string }> = [
    { page: 'home', label: t.home },
    { page: 'dashboard', label: t.dashboard },
    { page: 'crop-details', label: t.cropDetails },
    { page: 'comparison', label: t.comparison },
    { page: 'recommendation', label: t.recommendation },
  ];

  const handleSelect = (page: AppPage) => {
    onNavigate(page);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-[#D8E7DC] no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single clean Brand lockup */}
        <button
          type="button"
          onClick={() => handleSelect('home')}
          className="flex items-center gap-2.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#14532D] rounded-md py-1 whitespace-nowrap shrink-0 cursor-pointer"
          aria-label="VilaiPath Home"
        >
          <svg
            width="28"
            height="28"
            viewBox="0 0 28 28"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect width="28" height="28" rx="7" fill="#14532D" />
            <path
              d="M8.5 19.5C8.5 13.5 12.5 9.2 19.5 8.5C19.2 15.2 15.2 19.5 8.5 19.5Z"
              fill="#86EFAC"
            />
            <path
              d="M8.5 19.5C11.2 16.5 14 14 17.5 11.2"
              stroke="#14532D"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </svg>
          <span className="font-display text-xl font-bold tracking-tight text-[#14532D] whitespace-nowrap">
            VilaiPath
          </span>
        </button>

        {/* Zone 2: 5 concise single-line navigation links */}
        <nav
          aria-label="Main navigation"
          className="hidden md:flex items-center gap-6 lg:gap-8 text-sm font-medium text-[#375242]"
        >
          {navLinks.map((item) => {
            const active = currentPage === item.page;
            return (
              <button
                key={item.page}
                type="button"
                onClick={() => handleSelect(item.page)}
                className={`relative py-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#14532D] rounded-sm ${
                  active
                    ? 'text-[#14532D] font-semibold'
                    : 'text-[#466151] hover:text-[#14532D]'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-0.5 bg-[#14532D] rounded-full"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action + Mobile Toggle */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleSelect('facilitator')}
            className={`hidden sm:inline-flex items-center justify-center px-4 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#14532D] ${
              currentPage === 'facilitator'
                ? 'bg-[#0F3F22] text-white'
                : 'bg-[#14532D] text-white hover:bg-[#166534]'
            }`}
          >
            {t.facilitatorCta}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-[#D4E5D8] text-[#14532D] hover:bg-[#ECF5EE] transition-colors cursor-pointer"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[#D8E7DC] bg-white px-4 py-3 space-y-1">
          {navLinks.map((item) => {
            const active = currentPage === item.page;
            return (
              <button
                key={item.page}
                type="button"
                onClick={() => handleSelect(item.page)}
                className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#ECF5EE] text-[#14532D] font-semibold'
                    : 'text-[#375242] hover:bg-[#F6FAF7]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          <div className="pt-2 border-t border-[#E4EFE7]">
            <button
              type="button"
              onClick={() => handleSelect('facilitator')}
              className="w-full px-4 py-2.5 text-sm font-semibold text-white bg-[#14532D] rounded-lg hover:bg-[#166534] transition-colors cursor-pointer"
            >
              {t.facilitatorCta}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
