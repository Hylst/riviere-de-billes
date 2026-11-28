export type MarbleColor = 'red' | 'blue' | 'green' | 'yellow' | 'purple' | 'orange' | 'cyan';
export type GameState = 'start' | 'playing' | 'paused' | 'gameover' | 'levelcomplete' | 'victory' | 'onboarding';
export type PowerUpType = 'slowmotion' | 'bomb' | 'multishot' | 'precision' | 'rainbow';

export interface Marble {
  id: number;
  color: MarbleColor;
  trackPosition: number;
  state: 'flowing' | 'inserted' | 'eliminating';
  eliminateTime?: number;
  scale?: number;
}

export interface Point {
  x: number;
  y: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  alpha: number;
  size: number;
  life: number;
  rotation?: number;
  rotationSpeed?: number;
}

export interface FloatingText {
  x: number;
  y: number;
  text: string;
  alpha: number;
  vy: number;
  scale: number;
  color: string;
}

export interface TrailParticle {
  x: number;
  y: number;
  alpha: number;
  color: string;
  size: number;
}

export interface PowerUp {
  id: number;
  type: PowerUpType;
  x: number;
  y: number;
  trackPosition: number;
  active: boolean;
  duration: number;
}

export interface LevelConfig {
  name: string;
  trackSegments: number;
  marbleSpeed: number;
  spawnRate: number;
  colors: number;
  targetScore: number;
  spawnChainLength: number;
  maxMarbles: number;
  lives: number;
}

export interface Star {
  x: number;
  y: number;
  size: number;
  alpha: number;
  twinkle: number;
  speed: number;
}
