import { useEffect } from 'react';
import { AnimatePresence } from 'framer-motion';
import useOneYearStore from '@/store/oneYearStore';
import YearTitleScreen from '@/components/screens/YearTitleScreen';
import YearCreateScreen from '@/components/screens/YearCreateScreen';
import YearGameScreen from '@/components/screens/YearGameScreen';
import YearSummaryScreen from '@/components/screens/YearSummaryScreen';
import LivingBackdrop, { type AtmosphereWeather } from '@/components/visuals/LivingBackdrop';
import { musicEngine, resolveMusicMood } from '@/lib/music';
import './App.css';

function App() {
  const { view, month, player, musicEnabled } = useOneYearStore();

  useEffect(() => {
    musicEngine.bindAutoUnlock();
  }, []);

  useEffect(() => {
    const mood = resolveMusicMood({
      currentView: view,
      isReliveMode: false,
      age: 24 + Math.round((month / 12) * 16),
    });
    musicEngine.setContext(mood, player.city);
    if (musicEnabled) {
      musicEngine.ensureStarted();
    }
  }, [view, month, player.city, musicEnabled]);

  const weather: AtmosphereWeather =
    view === 'game' && (player.cash < player.rent || player.energy < 25)
      ? 'crisis'
      : view === 'summary' || month === 12
        ? 'breakthrough'
        : 'clear';

  return (
    <div className="relative min-h-screen bg-zinc-950 text-white">
      {view !== 'game' && (
        <LivingBackdrop
          currentView={view}
          age={26}
          city={player.city}
          weather={weather}
        />
      )}
      <div className="relative z-10">
        <AnimatePresence mode="wait">
          {view === 'title' && <YearTitleScreen key="title" />}
          {view === 'create' && <YearCreateScreen key="create" />}
          {view === 'game' && <YearGameScreen key="game" />}
          {view === 'summary' && <YearSummaryScreen key="summary" />}
        </AnimatePresence>
      </div>
    </div>
  );
}

export default App;
