import React, { useRef, useEffect, useState, useCallback } from 'react';
import { RiviereGame, GameCallbacks } from './game';
import { audioController } from './audio';
import { Onboarding } from './onboarding';
import { GameState, PowerUpType } from './types';
import { POWERUP_CONFIGS } from './constants';
import './App.css';

const App: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<RiviereGame | null>(null);
  const [dimensions, setDimensions] = useState(() => {
    if (typeof window === 'undefined') return { width: 1000, height: 750 };
    return {
      width: Math.min(window.innerWidth - 32, 1100),
      height: Math.min(window.innerHeight - 140, 800),
    };
  });
  const [isMuted, setIsMuted] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(true);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(5);
  const [level, setLevel] = useState(0);
  const [combo, setCombo] = useState(0);
  const [gameState, setGameState] = useState<GameState>('start');
  const [activePowerUp, setActivePowerUp] = useState<PowerUpType | null>(null);
  const [highScore, setHighScore] = useState(0);

  useEffect(() => {
    const saved = parseInt(localStorage.getItem('riviereHighScore') || '0', 10);
    setHighScore(saved);
  }, []);

  useEffect(() => {
    const updateDimensions = () => {
      const maxWidth = Math.min(window.innerWidth - 32, 1100);
      const maxHeight = Math.min(window.innerHeight - 140, 800);
      setDimensions({ width: maxWidth, height: maxHeight });
    };

    updateDimensions();
    window.addEventListener('resize', updateDimensions);
    return () => window.removeEventListener('resize', updateDimensions);
  }, []);

  const callbacks: GameCallbacks = {
    onScoreChange: useCallback((s) => setScore(s), []),
    onLivesChange: useCallback((l) => setLives(l), []),
    onLevelChange: useCallback((l) => setLevel(l), []),
    onComboChange: useCallback((c) => setCombo(c), []),
    onPowerUpCollected: useCallback((type) => {
      setActivePowerUp(type);
      setTimeout(() => setActivePowerUp(null), 2000);
    }, []),
    onStateChange: useCallback((s) => setGameState(s), []),
    onMutedState: useCallback((m: boolean) => setIsMuted(m), []),
  };

  useEffect(() => {
    if (canvasRef.current) {
      if (gameRef.current) {
        gameRef.current.destroy();
      }
      gameRef.current = new RiviereGame(canvasRef.current, callbacks);
      gameRef.current.start();
    }

    return () => {
      if (gameRef.current) {
        gameRef.current.destroy();
      }
    };
  }, [dimensions.width, dimensions.height]);

  const handleOnboardingComplete = () => {
    setShowOnboarding(false);
    gameRef.current?.startGame();
  };

  const handleOnboardingSkip = () => {
    setShowOnboarding(false);
    gameRef.current?.startGame();
  };

  const handleMuteToggle = () => {
    const newMuted = !isMuted;
    audioController.setMuted(newMuted);
    setIsMuted(newMuted);
  };

  const handleFullscreen = () => {
    gameRef.current?.toggleFullscreen();
  };

  const handleStart = () => {
    if (gameState === 'start' || gameState === 'paused') {
      gameRef.current?.startGame();
    }
  };

  const powerUpConfig = activePowerUp ? POWERUP_CONFIGS[activePowerUp] : null;

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#050510] via-[#0a0a20] to-[#050510] flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Animated background elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-600/10 rounded-full blur-3xl animate-pulse-slow" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-blue-600/10 rounded-full blur-3xl animate-pulse-slow" style={{ animationDelay: '1s' }} />
      </div>

      {/* Top UI bar */}
      <div className="relative z-10 flex items-center justify-between gap-4 mb-4 w-full max-w-[1100px]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-yellow-400 to-orange-500 flex items-center justify-center shadow-lg shadow-yellow-500/30">
            <span className="text-xl">🔮</span>
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-yellow-400 font-['Russo_One'] tracking-wide">
              RIVIÈRE <span className="text-white/80">DE BILLES</span>
            </h1>
            <p className="text-purple-300/60 text-xs font-['Orbitron']">
              Niveau {level + 1}/5 • Record: {highScore}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {gameState === 'paused' && (
            <button
              onClick={handleStart}
              className="px-4 py-2 bg-green-600/80 hover:bg-green-500/90 text-white rounded-lg border border-green-400/50 transition-all font-['Orbitron'] text-sm"
            >
              ▶ Reprendre
            </button>
          )}
          <button
            onClick={() => gameRef.current?.swapColors()}
            aria-label="Échanger les couleurs"
            title="Échanger les couleurs"
            className="px-3 py-2 bg-purple-900/60 hover:bg-purple-800/80 text-white rounded-lg border border-purple-600/50 transition-all font-['Orbitron'] text-sm flex items-center gap-2"
          >
            🔄 <span className="hidden sm:inline">Échanger</span>
          </button>
          <button
            onClick={handleMuteToggle}
            aria-label={isMuted ? 'Activer le son' : 'Couper le son'}
            className="px-3 py-2 bg-purple-900/60 hover:bg-purple-800/80 text-white rounded-lg border border-purple-600/50 transition-all font-['Orbitron'] text-sm flex items-center gap-2"
          >
            {isMuted ? '🔇' : '🔊'} <span className="hidden sm:inline">{isMuted ? 'Son coupé' : 'Son activé'}</span>
          </button>
          <button
            onClick={handleFullscreen}
            aria-label="Plein écran"
            className="px-3 py-2 bg-purple-900/60 hover:bg-purple-800/80 text-white rounded-lg border border-purple-600/50 transition-all font-['Orbitron'] text-sm flex items-center gap-2"
          >
            ⛶ <span className="hidden sm:inline">Plein écran</span>
          </button>
        </div>
      </div>

      {/* Power-up notification */}
      {powerUpConfig && (
        <div className="fixed top-24 left-1/2 -translate-x-1/2 z-40 animate-slideDown">
          <div className="px-6 py-3 bg-gradient-to-r from-purple-900/90 to-blue-900/90 border border-purple-400/50 rounded-full shadow-xl shadow-purple-500/20 flex items-center gap-3">
            <span className="text-3xl">{powerUpConfig.emoji}</span>
            <div>
              <p className="text-yellow-300 font-['Russo_One'] text-sm">{powerUpConfig.name}</p>
              <p className="text-white/70 text-xs font-['Orbitron']">{powerUpConfig.description}</p>
            </div>
          </div>
        </div>
      )}

      {/* Game canvas */}
      <canvas
        ref={canvasRef}
        width={dimensions.width}
        height={dimensions.height}
        className="relative z-10 rounded-2xl shadow-2xl cursor-crosshair border-2 border-purple-700/40"
        style={{ maxWidth: '100%' }}
        aria-label="Rivière de Billes, jeu de billes à aligner"
      />

      {/* Bottom info */}
      <div className="relative z-10 mt-4 flex flex-wrap items-center justify-center gap-6 text-purple-300/50 text-xs font-['Orbitron']">
        <span className="flex items-center gap-1">👆 / 🖱️ Viser + Tirer</span>
        <span className="flex items-center gap-1">⌨️ Flèches pour viser</span>
        <span className="flex items-center gap-1">🔄 Bouton, ESPACE ou clic droit pour échanger</span>
        <span className="flex items-center gap-1">⏸️ ÉCHAP pour pause</span>
      </div>

      <p className="relative z-10 mt-2 text-purple-400/40 text-xs font-['Orbitron']">
        Créé par Hylst - Geoffroy avec l'aide d'une IA · Graphismes générés par IA
      </p>

      {/* Onboarding */}
      {showOnboarding && (
        <Onboarding onComplete={handleOnboardingComplete} onSkip={handleOnboardingSkip} />
      )}
    </div>
  );
};

export default App;
