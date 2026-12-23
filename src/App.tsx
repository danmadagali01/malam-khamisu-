import React, { useState } from 'react';
import { WifiOff } from 'lucide-react';
import { ArchitectureView } from './components/ArchitectureView.tsx';
import { AudioManagerView } from './components/AudioManagerView.tsx';
import { NowPlayingView } from './components/NowPlayingView.tsx';
import { OfflineView } from './components/OfflineView.tsx';
import { PersistentPlayerBar } from './components/PersistentPlayerBar.tsx';
import { SurahsView } from './components/SurahsView.tsx';
import { type AppView, TopBar } from './components/TopBar.tsx';
import { AudioPlayerProvider } from './context/AudioPlayerContext.tsx';
import { useOnlineStatus } from './lib/pwa.ts';

const OfflineNotice: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;
  return (
    <div
      role="status"
      className="border-b border-amber-400/25 bg-amber-950/60 px-4 py-2 text-center text-xs text-amber-100"
    >
      <span className="inline-flex items-center gap-2">
        <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
        Offline mode — Playing from your saved offline audio library.
      </span>
    </div>
  );
};

const AppShell: React.FC = () => {
  const [activeView, setActiveView] = useState<AppView>('surahs');
  const [preselectedUploadSurah, setPreselectedUploadSurah] = useState<number | null>(null);

  const openManager = (preselectSurah?: number) => {
    setPreselectedUploadSurah(preselectSurah ?? null);
    setActiveView('manager');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigate = (view: AppView) => {
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#05130E] text-[#F5F1E6] islamic-lattice">
      <TopBar activeView={activeView} onNavigate={navigate} />
      <OfflineNotice />

      <main className="pb-24 sm:pb-28">
        {activeView === 'surahs' && (
          <SurahsView
            onOpenPlayer={() => navigate('player')}
            onOpenManager={openManager}
          />
        )}
        {activeView === 'player' && <NowPlayingView onOpenManager={openManager} />}
        {activeView === 'manager' && (
          <AudioManagerView
            preselectedSurah={preselectedUploadSurah}
            onClearPreselect={() => setPreselectedUploadSurah(null)}
          />
        )}
        {activeView === 'offline' && <OfflineView />}
        {activeView === 'architecture' && <ArchitectureView />}
      </main>

      <footer className="border-t border-[#D4AF37]/12 bg-[#04100B] pb-24 pt-6 sm:pb-28">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 text-xs text-[#A9B8B0] sm:flex-row sm:px-6 lg:px-8">
          <p>Malam Khamisu – Juz&apos;u Amma · Surahs 78–114</p>
          <p className="font-arabic text-sm text-[#D4AF37]/85" dir="rtl" lang="ar">
            الْقُرْآنُ الْكَرِيمُ — جُزْءُ عَمَّ
          </p>
        </div>
      </footer>

      <PersistentPlayerBar onOpenFullPlayer={() => navigate('player')} />
    </div>
  );
};

export default function App() {
  return (
    <AudioPlayerProvider>
      <AppShell />
    </AudioPlayerProvider>
  );
}
