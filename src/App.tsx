import React, { useEffect, useRef, useState } from 'react';
import { Menu, Shield, Swords, Users, X } from 'lucide-react';
import { ActionButton } from './components/game-ui/primitives';
import { MainGameView } from './components/MainGameView';
import { CharacterCreation } from './components/CharacterCreation';
import { SaveControls } from './components/SaveControls';
import { ShopView } from './components/ShopView';
import { PartyView } from './components/PartyView';
import { GameProvider } from './game/gameState';
import { useGameStore } from './game/store/gameStore';
import type { AppSection } from './game/store/types';
import { formatNumber } from './utils/format';

const NARROW_VIEWPORT_QUERY = '(max-width: 1023px)';

const NAV_SECTIONS: ReadonlyArray<{
  id: AppSection;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dungeon', label: 'Dungeon', Icon: Swords },
  { id: 'shop', label: 'Upgrade Shop', Icon: Shield },
  { id: 'party', label: 'Party', Icon: Users },
];

const useMediaQuery = (query: string): boolean => {
  const [matches, setMatches] = useState(() => {
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      return window.matchMedia(query).matches;
    }
    return false;
  });

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return () => {};
    const mediaQuery = window.matchMedia(query);
    const handler = (event: MediaQueryListEvent) => setMatches(event.matches);
    mediaQuery.addEventListener('change', handler);
    return () => mediaQuery.removeEventListener('change', handler);
  }, [query]);

  return matches;
};

const AppHeader: React.FC = () => {
  const gold = useGameStore((state) => state.gold);
  const floor = useGameStore((state) => state.floor);
  const isNarrow = useMediaQuery(NARROW_VIEWPORT_QUERY);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const isMobileMenuOpen = isNarrow && menuOpen;

  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isMobileMenuOpen]);

  return (
    <header className="h-auto min-h-[76px] lg:min-h-[84px] flex items-center justify-between gap-4 px-4 sm:px-6 lg:px-10 py-3 bg-gradient-to-br from-slate-900/70 to-slate-800/50 border-b border-slate-700/50 shadow-lg z-10 relative">
      <div className="flex items-center gap-3 text-xl sm:text-2xl lg:text-3xl font-black tabular-nums tracking-tight text-amber-400 drop-shadow-[0_0_10px_rgba(251,191,36,0.3)] truncate">
        {formatNumber(gold)} Gold
      </div>
      <div className="flex items-center gap-4 shrink-0">
        <div className="flex flex-col items-end">
          <span className="text-[10px] text-slate-400 uppercase tracking-[0.2em] font-bold">Floor</span>
          <span className="text-lg lg:text-xl font-black tabular-nums leading-none text-slate-50">{floor}</span>
        </div>
        {isNarrow ? (
          <div className="relative" ref={menuRef}>
            <ActionButton
              variant="nav"
              size="icon"
              aria-label={isMobileMenuOpen ? 'Close save menu' : 'Open save menu'}
              aria-expanded={isMobileMenuOpen}
              onClick={() => setMenuOpen((prev) => !prev)}
            >
              {isMobileMenuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
            </ActionButton>
            {isMobileMenuOpen && (
              <div className="absolute right-0 top-full mt-2 z-50 bg-slate-900 border border-slate-700/50 rounded-xl shadow-xl p-3">
                <SaveControls />
              </div>
            )}
          </div>
        ) : (
          <SaveControls />
        )}
      </div>
    </header>
  );
};

const AppContent: React.FC = () => {
  const hasParty = useGameStore((state) => state.party.length > 0);
  const activeSection = useGameStore((state) => state.activeSection);
  const setActiveSection = useGameStore((state) => state.setActiveSection);

  if (!hasParty) {
    return (
      <div className="relative">
        <div className="absolute right-4 top-3 sm:top-4 z-10">
          <SaveControls />
        </div>
        <CharacterCreation />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen w-screen bg-slate-950 font-sans text-slate-50 overflow-hidden">
      <AppHeader />
      <nav
        aria-label="Primary sections"
        className="flex flex-wrap items-center gap-2 px-4 sm:px-6 lg:px-10 py-2.5 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-md"
      >
        {NAV_SECTIONS.map(({ id, label, Icon }) => (
          <ActionButton
            key={id}
            variant="nav"
            onClick={() => setActiveSection(id)}
            aria-pressed={activeSection === id}
          >
            <Icon className="size-4" />
            {label}
          </ActionButton>
        ))}
      </nav>
      <div className="flex flex-1 overflow-hidden">
        {activeSection === 'dungeon' && <MainGameView />}
        {activeSection === 'shop' && <ShopView />}
        {activeSection === 'party' && <PartyView />}
      </div>
    </div>
  );
};

function App() {
  return (
    <GameProvider>
      <AppContent />
    </GameProvider>
  );
}

export default App;
