import { useEffect } from 'react';
import { AnimatePresence } from 'framer-motion';
import useGameStore from '@/store/gameStore';
import TitleScreen from '@/components/screens/TitleScreen';
import CharacterCreationScreen from '@/components/screens/CharacterCreationScreen';
import GameScreen from '@/components/screens/GameScreen';
import SummaryScreen from '@/components/screens/SummaryScreen';
import LivingBackdrop, { type AtmosphereWeather } from '@/components/visuals/LivingBackdrop';
import { musicEngine, resolveMusicMood } from '@/lib/music';
import './App.css';

function App() {
  const {
    currentView,
    gameStarted,
    gameEnded,
    isReliveMode,
    character,
    musicEnabled,
    pendingRoll,
    activeStatEvent,
    startGame,
    createCharacter,
    createRandomCharacter,
  } = useGameStore();

  useEffect(() => {
    musicEngine.bindAutoUnlock();
  }, []);

  useEffect(() => {
    const mood = resolveMusicMood({
      currentView,
      isReliveMode,
      age: character.age,
    });
    musicEngine.setContext(mood, character.location || character.birthplace || undefined);
    if (musicEnabled) {
      musicEngine.ensureStarted();
    }
  }, [currentView, isReliveMode, character.age, character.location, character.birthplace, musicEnabled]);

  const weather: AtmosphereWeather =
    activeStatEvent?.kind === 'crisis' ||
    (currentView === 'game' &&
      character.age >= 12 &&
      (character.health === 0 || character.happiness === 0 || (character.money === 0 && character.age >= 16)))
      ? 'crisis'
      : activeStatEvent?.kind === 'breakthrough' || pendingRoll?.outcome === 'critical'
        ? 'breakthrough'
        : isReliveMode
          ? 'relive'
          : 'clear';

  return (
    <div className="relative min-h-screen bg-zinc-950 text-white">
      <LivingBackdrop
        currentView={currentView}
        age={character.age}
        city={character.location || character.birthplace || 'Tokyo'}
        weather={weather}
      />
      <div className="relative z-10">
        <AnimatePresence mode="wait">
          {currentView === 'title' && (
            <TitleScreen key="title" onStart={startGame} />
          )}
          {currentView === 'create' && (
            <CharacterCreationScreen 
              key="create" 
              onCreate={createCharacter}
              onRandom={createRandomCharacter}
            />
          )}
          {currentView === 'game' && gameStarted && (
            <GameScreen key="game" />
          )}
          {currentView === 'summary' && gameEnded && (
            <SummaryScreen key="summary" />
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

export default App;
