import { Routes, Route } from 'react-router-dom';
import { useEffect } from 'react';
import LevelSelect from '@/pages/LevelSelect';
import GameBoard from '@/pages/GameBoard';
import { useGameStore } from '@/store/gameStore';

function App() {
  const loadProgress = useGameStore((s) => s.loadProgress);

  useEffect(() => {
    loadProgress();
  }, [loadProgress]);

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-midnight-950 via-midnight-900 to-slate-900 bg-noise">
      <div
        className="fixed inset-0 pointer-events-none opacity-40"
        style={{
          background:
            'radial-gradient(ellipse 80% 50% at 20% 0%, rgba(139, 92, 246, 0.12) 0%, transparent 60%), radial-gradient(ellipse 60% 40% at 80% 100%, rgba(245, 158, 11, 0.1) 0%, transparent 60%)',
        }}
      />
      <div className="relative z-10">
        <Routes>
          <Route path="/" element={<LevelSelect />} />
          <Route path="/game/:levelId" element={<GameBoard />} />
        </Routes>
      </div>
    </div>
  );
}

export default App;
