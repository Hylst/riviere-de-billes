import { MarbleColor, LevelConfig, PowerUpType } from './types';

const asset = (name: string) => `${import.meta.env.BASE_URL}images/${name}`;

export const COLORS: Record<MarbleColor, { main: string; glow: string; dark: string; light: string }> = {
  red: { main: '#ff4757', glow: '#ff6b7a', dark: '#c0392b', light: '#ff8fa3' },
  blue: { main: '#3742fa', glow: '#5a65ff', dark: '#2c3e50', light: '#74b9ff' },
  green: { main: '#2ed573', glow: '#5aff9e', dark: '#27ae60', light: '#7bed9f' },
  yellow: { main: '#ffa502', glow: '#ffbe4d', dark: '#f39c12', light: '#ffeaa7' },
  purple: { main: '#a55eea', glow: '#c490ff', dark: '#8e44ad', light: '#d6a2e8' },
  orange: { main: '#ff7f50', glow: '#ff9a7a', dark: '#e67e22', light: '#ffccaa' },
  cyan: { main: '#00d2d3', glow: '#48dbfb', dark: '#00a8aa', light: '#7efff5' },
};

export const COLOR_KEYS: MarbleColor[] = ['red', 'blue', 'green', 'yellow', 'purple', 'orange', 'cyan'];

export const MARBLE_RADIUS = 14;
export const FIRE_SPEED = 18;
export const INSERT_DISTANCE = MARBLE_RADIUS * 2.6;
export const AIM_SPEED_KEYBOARD = 0.06;

export const POWERUP_CONFIGS: Record<PowerUpType, { emoji: string; name: string; duration: number; color: string; description: string }> = {
  slowmotion: { emoji: '⏱️', name: 'Ralenti', duration: 5000, color: '#48dbfb', description: 'Ralentit les billes' },
  bomb: { emoji: '💣', name: 'Bombe', duration: 0, color: '#ff4757', description: 'Explose 8 billes aléatoires' },
  multishot: { emoji: '⚡', name: 'Tir Multiple', duration: 6000, color: '#ffa502', description: 'Tirez 3 billes à la fois' },
  precision: { emoji: '🎯', name: 'Précision', duration: 4000, color: '#2ed573', description: 'Viseur laser amélioré' },
  rainbow: { emoji: '🌈', name: 'Arc-en-ciel', duration: 0, color: '#a55eea', description: 'S\'adapte à n\'importe quelle couleur' },
};

export const LEVELS: LevelConfig[] = [
  {
    name: 'Niveau 1 - Initiation',
    trackSegments: 8,
    marbleSpeed: 0.00022,
    spawnRate: 0.0035,
    colors: 4,
    targetScore: 500,
    spawnChainLength: 6,
    maxMarbles: 20,
    lives: 5,
  },
  {
    name: 'Niveau 2 - Apprentissage',
    trackSegments: 10,
    marbleSpeed: 0.00027,
    spawnRate: 0.0045,
    colors: 5,
    targetScore: 1000,
    spawnChainLength: 7,
    maxMarbles: 22,
    lives: 4,
  },
  {
    name: 'Niveau 3 - Défi',
    trackSegments: 12,
    marbleSpeed: 0.00033,
    spawnRate: 0.0055,
    colors: 6,
    targetScore: 2000,
    spawnChainLength: 8,
    maxMarbles: 24,
    lives: 4,
  },
  {
    name: 'Niveau 4 - Expert',
    trackSegments: 14,
    marbleSpeed: 0.0004,
    spawnRate: 0.0065,
    colors: 7,
    targetScore: 3500,
    spawnChainLength: 9,
    maxMarbles: 26,
    lives: 3,
  },
  {
    name: 'Niveau 5 - Maître des Billes',
    trackSegments: 16,
    marbleSpeed: 0.00048,
    spawnRate: 0.008,
    colors: 7,
    targetScore: 5000,
    spawnChainLength: 10,
    maxMarbles: 28,
    lives: 3,
  },
];

export const TUTORIAL_STEPS = [
  {
    title: 'Bienvenue dans Rivière de Billes !',
    description: 'Vous êtes le gardien du temple. Empêchez les billes magiques d\'atteindre le trou noir en alignant 3 billes de la même couleur.',
    image: asset('onboarding-hero.webp'),
  },
  {
    title: 'Visez et tirez !',
    description: 'Bougez votre souris pour viser avec le canon. Cliquez pour lancer la bille. Utilisez ESPACE ou clic droit pour échanger avec la bille suivante.',
    image: asset('onboarding-aim.webp'),
  },
  {
    title: 'Faites des combinaisons',
    description: '3 billes de la même couleur côte à côte disparaissent. Plus vous en éliminez d\'affilée, plus votre combo et votre score montent !',
    image: asset('onboarding-match.webp'),
  },
  {
    title: 'Attrapez les bonus !',
    description: 'Des power-ups apparaissent sur la piste. Récupérez-les pour ralentir le temps, tirer plusieurs billes ou déclencher des explosions !',
    image: asset('onboarding-powerup.webp'),
  },
  {
    title: 'Ne laissez rien passer',
    description: 'Si une bille atteint le trou noir, vous perdez une vie. Survivez à 5 niveaux de plus en plus difficiles pour devenir le Maître des Billes !',
    image: asset('onboarding-blackhole.webp'),
  },
];
