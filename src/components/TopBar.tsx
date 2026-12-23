import React, { useState } from 'react';
import { Download, Menu, Upload, X } from 'lucide-react';
import { usePWAInstall } from '../lib/pwa.ts';

export type AppView = 'surahs' | 'player' | 'manager' | 'offline' | 'architecture';

interface TopBarProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
}

const NAV_ITEMS: { id: AppView; label: string }[] = [
  { id: 'surahs', label: 'Surahs' },
  { id: 'player', label: 'Now Playing' },
  { id: 'manager', label: 'Audio Manager' },
  { id: 'offline', label: 'Offline' },
  { id: 'architecture', label: 'Android API' },
];

export const TopBar: React.FC<TopBarProps> = ({ activeView, onNavigate }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNav = (id: AppView) => {
    onNavigate(id);
    setMobileMenuOpen(false);
  };

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-[#D4AF37]/15 bg-[#05130E]/92 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:h-16 sm:gap-8 sm:px-6 lg:px-8">
          {/* Zone 1: Single-line brand wordmark */}
          <button
            type="button"
            onClick={() => handleNav('surahs')}
            className="font-display whitespace-nowrap shrink-0 text-xl font-semibold tracking-wide text-[#F5F1E6] transition-colors hover:text-[#E8C96B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]/60 sm:text-2xl"
          >
            Malam Khamisu
          </button>

          {/* Zone 2: Concise single-line navigation links */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-6 md:flex lg:gap-8"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`relative whitespace-nowrap shrink-0 py-2 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]/60 ${
                    active ? 'text-[#E8C96B]' : 'text-[#A9B8B0] hover:text-[#F5F1E6]'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-[1px] h-[2px] bg-[#D4AF37]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single primary action (+ compact mobile menu trigger) */}
          <div className="flex shrink-0 items-center gap-2">
            {!isInstalled && isInstallable ? (
              <button
                type="button"
                onClick={() => void install()}
                className="inline-flex min-h-[38px] items-center gap-2 whitespace-nowrap shrink-0 rounded-lg bg-[#D4AF37] px-3.5 py-2 text-xs font-semibold text-[#05130E] transition-colors hover:bg-[#E8C96B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8C96B]"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Install App</span>
              </button>
            ) : !isInstalled && isIOS ? (
              <button
                type="button"
                onClick={() => setShowIOSGuide(true)}
                className="inline-flex min-h-[38px] items-center gap-2 whitespace-nowrap shrink-0 rounded-lg border border-[#D4AF37]/40 px-3 py-2 text-xs font-medium text-[#E8C96B] transition-colors hover:bg-[#D4AF37]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]/60"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Install</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleNav('manager')}
                className="hidden min-h-[38px] items-center gap-2 whitespace-nowrap shrink-0 rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#05130E] transition-colors hover:bg-[#E8C96B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8C96B] sm:inline-flex"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Upload Audio</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#F5F1E6] transition-colors hover:bg-[#0F2A20] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]/60 md:hidden"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile drawer menu */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="border-t border-[#D4AF37]/15 bg-[#071912] px-4 py-3 md:hidden"
          >
            <div className="flex flex-col gap-1">
              {NAV_ITEMS.map((item) => {
                const active = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNav(item.id)}
                    className={`flex min-h-[44px] items-center justify-between rounded-lg px-3 text-left text-sm font-medium transition-colors ${
                      active
                        ? 'bg-[#D4AF37]/12 text-[#E8C96B]'
                        : 'text-[#C8D3CD] hover:bg-[#0F2A20] hover:text-[#F5F1E6]'
                    }`}
                  >
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </nav>
        )}
      </header>

      {/* iOS Safari install guide modal */}
      {showIOSGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-install-title"
        >
          <div className="w-full max-w-sm rounded-2xl border border-[#D4AF37]/25 bg-[#0A1E16] p-6 shadow-2xl">
            <h3 id="ios-install-title" className="font-display text-2xl font-semibold text-[#F5F1E6]">
              Install on iPhone or iPad
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-[#A9B8B0]">
              Save Malam Khamisu – Juz&apos;u Amma to your home screen for quick launch and background audio listening.
            </p>
            <ol className="mt-4 space-y-2 text-sm text-[#E2D9C4]">
              <li>1. Tap the Share button in Safari&apos;s toolbar.</li>
              <li>2. Scroll down and tap Add to Home Screen.</li>
              <li>3. Confirm with Add in the top corner.</li>
            </ol>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-6 w-full min-h-[44px] rounded-lg bg-[#D4AF37] px-4 py-2.5 text-sm font-semibold text-[#05130E] transition-colors hover:bg-[#E8C96B]"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </>
  );
};
