import {
  Marble, Point, Particle, FloatingText, TrailParticle, PowerUp, Star, GameState, MarbleColor, PowerUpType
} from './types';
import { COLORS, COLOR_KEYS, LEVELS, POWERUP_CONFIGS, MARBLE_RADIUS, FIRE_SPEED, INSERT_DISTANCE, AIM_SPEED_KEYBOARD } from './constants';
import { audioController } from './audio';

export interface GameCallbacks {
  onScoreChange: (score: number) => void;
  onLivesChange: (lives: number) => void;
  onLevelChange: (level: number) => void;
  onComboChange: (combo: number) => void;
  onPowerUpCollected: (type: PowerUpType) => void;
  onStateChange: (state: GameState) => void;
  onMutedState?: (muted: boolean) => void;
}

export class RiviereGame {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  trackPoints: Point[] = [];
  marbles: Marble[] = [];
  particles: Particle[] = [];
  floatingTexts: FloatingText[] = [];
  trailParticles: TrailParticle[] = [];
  powerUps: PowerUp[] = [];
  backgroundStars: Star[] = [];

  shooterAngle: number = -Math.PI / 2;
  keyboardAimAngle: number = -Math.PI / 2;
  currentColor: MarbleColor = 'red';
  nextColor: MarbleColor = 'blue';
  firedMarble: { x: number; y: number; vx: number; vy: number; color: MarbleColor; id: number } | null = null;
  firedMarbles: { x: number; y: number; vx: number; vy: number; color: MarbleColor; id: number }[] = [];

  score: number = 0;
  combo: number = 0;
  lastEliminateTime: number = 0;
  gameState: GameState = 'start';
  mouseX: number = 0;
  mouseY: number = 0;
  shooterX: number = 0;
  shooterY: number = 0;
  marbleIdCounter: number = 0;
  powerUpIdCounter: number = 0;
  nextMarbleId: number = 0;
  animationId: number = 0;
  lastTime: number = 0;

  eliminateAnimations: { x: number; y: number; color: string; alpha: number; scale: number; startTime: number }[] = [];
  screenShake: number = 0;
  slowMotionFactor: number = 1;
  multishotActive: boolean = false;
  precisionActive: boolean = false;
  activePowerUps: Map<PowerUpType, number> = new Map();
  rainbowMarble: boolean = false;

  currentLevel: number = 0;
  levelScore: number = 0;
  targetScore: number = 500;
  availableColors: MarbleColor[] = [];
  marbleSpacing: number = 0.015;
  doomHolePulse: number = 0;
  lives: number = 5;
  highScore: number = 0;

  keys: Set<string> = new Set();
  mouseDown: boolean = false;
  callbacks: GameCallbacks;
  inputController: AbortController = new AbortController();

  constructor(canvas: HTMLCanvasElement, callbacks: GameCallbacks) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.callbacks = callbacks;
    this.shooterX = canvas.width / 2;
    this.shooterY = canvas.height / 2;
    this.highScore = parseInt(localStorage.getItem('riviereHighScore') || '0', 10);
    this.initBackgroundStars();
    this.setupInput();
    this.loadLevel(0);
  }

  initBackgroundStars() {
    for (let i = 0; i < 120; i++) {
      this.backgroundStars.push({
        x: Math.random() * this.canvas.width,
        y: Math.random() * this.canvas.height,
        size: Math.random() * 2.5 + 0.5,
        alpha: Math.random() * 0.5 + 0.3,
        twinkle: Math.random() * Math.PI * 2,
        speed: Math.random() * 0.02 + 0.01,
      });
    }
  }

  loadLevel(levelIndex: number) {
    const level = LEVELS[Math.min(levelIndex, LEVELS.length - 1)];
    this.currentLevel = levelIndex;
    this.targetScore = level.targetScore;
    this.levelScore = 0;
    this.availableColors = COLOR_KEYS.slice(0, level.colors);
    this.marbleSpacing = 0.016 - levelIndex * 0.0015;
    this.lives = level.lives;

    this.generateTrack(level.trackSegments);
    this.initGame();
    this.callbacks.onLevelChange(levelIndex);
    this.callbacks.onLivesChange(this.lives);
    this.callbacks.onScoreChange(this.score);
    this.callbacks.onComboChange(0);
  }

  generateTrack(segments: number) {
    const points: Point[] = [];
    const startX = this.canvas.width * 0.12;
    const endX = this.canvas.width * 0.88;

    let currentY = this.canvas.height * 0.12;
    const pointsPerSegment = 35;

    for (let seg = 0; seg < segments; seg++) {
      const isLastSegment = seg === segments - 1;
      const isEvenSegment = seg % 2 === 0;
      const targetX = isLastSegment ? this.canvas.width * 0.5 : (isEvenSegment ? endX : startX);
      const nextY = Math.min(currentY + this.canvas.height * 0.09, this.canvas.height * 0.88);

      for (let p = 0; p < pointsPerSegment; p++) {
        const t = p / pointsPerSegment;
        const easedT = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        const x = isEvenSegment
          ? startX + (targetX - startX) * easedT
          : endX + (targetX - endX) * easedT;
        const waveOffset = Math.sin(t * Math.PI * 2) * (12 + seg * 1.5);
        const y = currentY + (nextY - currentY) * t + waveOffset;
        points.push({ x, y });
      }
      currentY = nextY;
    }

    this.trackPoints = points;
  }

  setupInput() {
    const signal = this.inputController.signal;

    this.canvas.addEventListener('mousemove', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.mouseX = e.clientX - rect.left;
      this.mouseY = e.clientY - rect.top;
      if (this.gameState === 'playing') {
        this.shooterAngle = Math.atan2(this.mouseY - this.shooterY, this.mouseX - this.shooterX);
      }
    }, { signal });

    this.canvas.addEventListener('mousedown', (e) => {
      this.mouseDown = true;
      audioController.init();
      audioController.playClick();
      this.handleClick(e.button === 2);
    }, { signal });

    this.canvas.addEventListener('mouseup', () => {
      this.mouseDown = false;
    }, { signal });

    this.canvas.addEventListener('contextmenu', (e) => {
      e.preventDefault();
    }, { signal });

    document.addEventListener('keydown', (e) => {
      this.keys.add(e.code);

      if (e.code === 'Space' && this.gameState === 'playing') {
        e.preventDefault();
        this.swapColors();
      }
      if (e.code === 'KeyM') {
        const newMuted = !audioController.muted;
        audioController.setMuted(newMuted);
        this.callbacks.onMutedState?.(newMuted);
      }
      if (e.code === 'Escape' && this.gameState === 'playing') {
        this.setGameState('paused');
      } else if (e.code === 'Escape' && this.gameState === 'paused') {
        this.setGameState('playing');
        this.lastTime = performance.now();
        this.gameLoop();
      }
    }, { signal });

    document.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    }, { signal });
  }

  handleClick(isRightClick: boolean) {
    if (this.gameState === 'start' || this.gameState === 'onboarding') {
      this.startGame();
    } else if (this.gameState === 'gameover' || this.gameState === 'victory') {
      this.currentLevel = 0;
      this.score = 0;
      this.loadLevel(0);
      this.setGameState('start');
      this.render();
    } else if (this.gameState === 'levelcomplete') {
      if (this.currentLevel < LEVELS.length - 1) {
        this.loadLevel(this.currentLevel + 1);
        this.setGameState('playing');
        this.lastTime = performance.now();
        this.gameLoop();
      } else {
        this.setGameState('victory');
      }
    } else if (this.gameState === 'paused') {
      this.setGameState('playing');
      this.lastTime = performance.now();
      this.gameLoop();
    } else if (this.gameState === 'playing') {
      if (isRightClick) {
        this.swapColors();
      } else {
        this.fireMarble();
      }
    }
  }

  startGame() {
    audioController.init();
    audioController.startBGM();
    this.setGameState('playing');
    this.lastTime = performance.now();
    this.gameLoop();
  }

  setGameState(state: GameState) {
    this.gameState = state;
    this.callbacks.onStateChange(state);
    if (state === 'gameover' || state === 'victory') {
      audioController.stopBGM();
      if (this.score > this.highScore) {
        this.highScore = this.score;
        localStorage.setItem('riviereHighScore', this.highScore.toString());
      }
    }
  }

  initGame() {
    this.marbles = [];
    this.powerUps = [];
    this.combo = 0;
    this.firedMarble = null;
    this.firedMarbles = [];
    this.eliminateAnimations = [];
    this.particles = [];
    this.floatingTexts = [];
    this.trailParticles = [];
    this.screenShake = 0;
    this.slowMotionFactor = 1;
    this.multishotActive = false;
    this.precisionActive = false;
    this.rainbowMarble = false;
    this.activePowerUps.clear();

    const level = LEVELS[Math.min(this.currentLevel, LEVELS.length - 1)];
    const chainLength = level.spawnChainLength + Math.floor(Math.random() * 3);
    for (let i = 0; i < chainLength; i++) {
      this.marbles.push(this.createMarble(-i * this.marbleSpacing));
    }

    this.currentColor = this.pickColor();
    this.nextColor = this.pickColor();
  }

  createMarble(trackPos: number): Marble {
    return {
      id: this.marbleIdCounter++,
      color: this.pickColor(),
      trackPosition: trackPos,
      state: 'flowing',
      scale: 1,
    };
  }

  pickColor(): MarbleColor {
    return this.availableColors[Math.floor(Math.random() * this.availableColors.length)];
  }

  swapColors() {
    [this.currentColor, this.nextColor] = [this.nextColor, this.currentColor];
    audioController.playClick();
  }

  fireMarble() {
    if (this.firedMarble || this.firedMarbles.length > 0) return;

    audioController.playShoot();

    const fireFrom = (angle: number, color: MarbleColor) => ({
      x: this.shooterX + Math.cos(angle) * 35,
      y: this.shooterY + Math.sin(angle) * 35,
      vx: Math.cos(angle) * FIRE_SPEED,
      vy: Math.sin(angle) * FIRE_SPEED,
      color,
      id: this.nextMarbleId++,
    });

    if (this.multishotActive) {
      this.firedMarbles.push(fireFrom(this.shooterAngle, this.currentColor));
      this.firedMarbles.push(fireFrom(this.shooterAngle - 0.15, this.nextColor));
      this.firedMarbles.push(fireFrom(this.shooterAngle + 0.15, this.pickColor()));
      this.currentColor = this.pickColor();
      this.nextColor = this.pickColor();
    } else {
      this.firedMarble = fireFrom(this.shooterAngle, this.rainbowMarble ? 'red' : this.currentColor);
      this.currentColor = this.nextColor;
      this.nextColor = this.pickColor();
    }
  }

  getTrackPosition(position: number): Point {
    const normalizedPos = Math.max(0, Math.min(1, position));
    const index = Math.floor(normalizedPos * (this.trackPoints.length - 1));
    const nextIndex = Math.min(index + 1, this.trackPoints.length - 1);
    const t = (normalizedPos * (this.trackPoints.length - 1)) - index;
    const p1 = this.trackPoints[index];
    const p2 = this.trackPoints[nextIndex];
    return { x: p1.x + (p2.x - p1.x) * t, y: p1.y + (p2.y - p1.y) * t };
  }

  findInsertionIndex(trackPos: number): number {
    for (let i = 0; i < this.marbles.length; i++) {
      if (this.marbles[i].trackPosition > trackPos) return i;
    }
    return this.marbles.length;
  }

  checkMarbleCollision(projectile: { x: number; y: number; vx: number; vy: number; color: MarbleColor; id: number }, isRainbow: boolean): boolean {
    if (projectile.x < 0 || projectile.x > this.canvas.width ||
        projectile.y < 0 || projectile.y > this.canvas.height) {
      return true;
    }

    for (const marble of this.marbles) {
      if (marble.state !== 'flowing' && marble.state !== 'inserted') continue;
      const pos = this.getTrackPosition(marble.trackPosition);
      const dx = projectile.x - pos.x;
      const dy = projectile.y - pos.y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist < INSERT_DISTANCE) {
        const insertionIndex = this.findInsertionIndex(marble.trackPosition);
        const newTrackPos = marble.trackPosition - this.marbleSpacing;

        const newMarble: Marble = {
          id: this.nextMarbleId++,
          color: isRainbow ? marble.color : projectile.color,
          trackPosition: newTrackPos,
          state: 'inserted',
        };

        this.marbles.splice(insertionIndex, 0, newMarble);
        for (let i = insertionIndex + 1; i < this.marbles.length; i++) {
          this.marbles[i].trackPosition += this.marbleSpacing;
        }

        setTimeout(() => this.checkMatches(), 50);
        return true;
      }
    }
    return false;
  }

  checkCollisions() {
    if (this.firedMarble) {
      if (this.checkMarbleCollision(this.firedMarble, this.rainbowMarble)) {
        this.firedMarble = null;
        this.rainbowMarble = false;
      }
    }

    this.firedMarbles = this.firedMarbles.filter(p => !this.checkMarbleCollision(p, false));
  }

  checkMatches() {
    if (this.marbles.length === 0) return;

    const sortedMarbles = [...this.marbles]
      .filter(m => m.state === 'flowing' || m.state === 'inserted')
      .sort((a, b) => a.trackPosition - b.trackPosition);

    let matchLength = 1;
    let matchColor: MarbleColor | null = null;

    for (let i = 0; i < sortedMarbles.length; i++) {
      if (matchColor === sortedMarbles[i].color) {
        matchLength++;
      } else {
        if (matchLength >= 3 && matchColor) {
          this.eliminateMatches(sortedMarbles.slice(i - matchLength, i), matchColor);
        }
        matchColor = sortedMarbles[i].color;
        matchLength = 1;
      }
    }

    if (matchLength >= 3 && matchColor) {
      this.eliminateMatches(sortedMarbles.slice(sortedMarbles.length - matchLength), matchColor);
    }
  }

  eliminateMatches(matches: Marble[], color: MarbleColor) {
    const now = performance.now();
    const colorData = COLORS[color];

    if (now - this.lastEliminateTime < 1200) {
      this.combo = Math.min(this.combo + 1, 10);
    } else {
      this.combo = 1;
    }
    this.lastEliminateTime = now;

    const baseScore = matches.length === 3 ? 30 :
                      matches.length === 4 ? 55 :
                      matches.length === 5 ? 90 :
                      30 + (matches.length - 3) * 35;
    const points = baseScore * this.combo;
    this.score += points;
    this.levelScore += points;

    this.screenShake = Math.min(18, 6 + this.combo * 1.8);
    audioController.playPop(matches.length);
    if (this.combo >= 2) audioController.playCombo(this.combo);

    for (const marble of matches) {
      const pos = this.getTrackPosition(marble.trackPosition);
      this.createExplosion(pos.x, pos.y, colorData.main, colorData.light);
      this.eliminateAnimations.push({
        x: pos.x, y: pos.y, color: colorData.main, alpha: 1, scale: 1, startTime: now,
      });
      marble.state = 'eliminating';
      marble.eliminateTime = now;
    }

    const firstPos = this.getTrackPosition(matches[0].trackPosition);
    this.floatingTexts.push({
      x: firstPos.x, y: firstPos.y - 30,
      text: this.combo > 1 ? `x${this.combo} COMBO! +${points}` : `+${points}`,
      alpha: 1, vy: -2, scale: 1, color: this.combo > 1 ? '#ffcc00' : '#ffffff',
    });

    if (this.combo >= 4 && Math.random() < 0.4) {
      this.spawnPowerUp();
    }

    setTimeout(() => {
      this.marbles = this.marbles.filter(m => m.state !== 'eliminating');
      setTimeout(() => this.checkMatches(), 120);
    }, 280);
  }

  spawnPowerUp() {
    if (this.powerUps.length >= 2) return;
    const types = Object.keys(POWERUP_CONFIGS) as PowerUpType[];
    const type = types[Math.floor(Math.random() * types.length)];

    // Find a spot on the track not too close to end
    const active = this.marbles.filter(m => m.state === 'flowing' || m.state === 'inserted');
    if (active.length < 3) return;

    const marble = active[Math.floor(Math.random() * (active.length - 2))];
    const pos = this.getTrackPosition(marble.trackPosition);

    this.powerUps.push({
      id: this.powerUpIdCounter++,
      type,
      x: pos.x, y: pos.y,
      trackPosition: marble.trackPosition,
      active: false,
      duration: POWERUP_CONFIGS[type].duration,
    });
  }

  activatePowerUp(type: PowerUpType) {
    audioController.playPowerUp(type);
    this.callbacks.onPowerUpCollected(type);

    switch (type) {
      case 'slowmotion':
        this.slowMotionFactor = 0.4;
        this.activePowerUps.set(type, performance.now());
        break;
      case 'multishot':
        this.multishotActive = true;
        this.activePowerUps.set(type, performance.now());
        break;
      case 'precision':
        this.precisionActive = true;
        this.activePowerUps.set(type, performance.now());
        break;
      case 'rainbow':
        this.rainbowMarble = true;
        this.floatingTexts.push({
          x: this.shooterX, y: this.shooterY - 50,
          text: 'BILLE ARC-EN-CIEL!',
          alpha: 1, vy: -1, scale: 1, color: '#ff00ff',
        });
        break;
      case 'bomb':
        this.explodeRandomMarbles(8);
        break;
    }
  }

  explodeRandomMarbles(count: number) {
    const active = this.marbles.filter(m => m.state === 'flowing' || m.state === 'inserted');
    const toExplode = active.slice(0, Math.min(count, active.length));
    if (toExplode.length === 0) return;

    this.score += toExplode.length * 20;
    this.levelScore += toExplode.length * 20;
    this.screenShake = 12;

    for (const marble of toExplode) {
      const pos = this.getTrackPosition(marble.trackPosition);
      this.createExplosion(pos.x, pos.y, '#ff4757', '#ffa502');
      marble.state = 'eliminating';
      marble.eliminateTime = performance.now();
    }

    setTimeout(() => {
      this.marbles = this.marbles.filter(m => m.state !== 'eliminating');
    }, 250);
  }

  createExplosion(x: number, y: number, color1: string, color2: string) {
    for (let i = 0; i < 18; i++) {
      const angle = (Math.PI * 2 * i) / 18 + Math.random() * 0.5;
      const speed = 2 + Math.random() * 5;
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color: Math.random() > 0.5 ? color1 : color2,
        alpha: 1,
        size: 3 + Math.random() * 5,
        life: 1,
        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: (Math.random() - 0.5) * 0.3,
      });
    }
  }

  update(deltaTime: number) {
    if (this.gameState !== 'playing') return;

    const level = LEVELS[Math.min(this.currentLevel, LEVELS.length - 1)];
    const dt = deltaTime * this.slowMotionFactor;

    // Update active power-up timers
    const now = performance.now();
    this.activePowerUps.forEach((startTime, type) => {
      if (now - startTime > POWERUP_CONFIGS[type].duration) {
        this.activePowerUps.delete(type);
        if (type === 'slowmotion') this.slowMotionFactor = Math.min(1, this.slowMotionFactor + 0.02);
        if (type === 'multishot') this.multishotActive = false;
        if (type === 'precision') this.precisionActive = false;
      }
    });

    if (!this.activePowerUps.has('slowmotion')) {
      this.slowMotionFactor = Math.min(1, this.slowMotionFactor + 0.02);
    }

    // Audio intensity based on danger
    const dangerLevel = this.marbles.filter(m => m.trackPosition > 0.7 && (m.state === 'flowing' || m.state === 'inserted')).length / 5;
    audioController.updateIntensity(dangerLevel);
    audioController.update();

    // Screen shake
    if (this.screenShake > 0) {
      this.screenShake *= 0.9;
      if (this.screenShake < 0.1) this.screenShake = 0;
    }

    // Keyboard aim
    this.updateKeyboardAim();

    // Update doom hole pulse
    this.doomHolePulse = 0.5 + Math.sin(now / 180) * 0.3;

    // Update eliminate animations
    this.eliminateAnimations = this.eliminateAnimations.filter(anim => {
      const elapsed = now - anim.startTime;
      anim.alpha = 1 - elapsed / 300;
      anim.scale = 1 + elapsed / 120;
      return anim.alpha > 0;
    });

    // Update particles
    this.particles = this.particles.filter(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.12;
      p.alpha -= 0.018;
      p.life -= 0.018;
      if (p.rotation !== undefined) p.rotation += p.rotationSpeed || 0;
      return p.alpha > 0;
    });

    // Update floating texts
    this.floatingTexts = this.floatingTexts.filter(t => {
      t.y += t.vy;
      t.vy *= 0.96;
      t.alpha -= 0.012;
      t.scale += 0.015;
      return t.alpha > 0;
    });

    // Update trail particles
    this.trailParticles = this.trailParticles.filter(t => {
      t.alpha -= 0.025;
      return t.alpha > 0;
    });

    // Update power-ups
    this.powerUps = this.powerUps.filter(p => {
      const pos = this.getTrackPosition(p.trackPosition);
      p.x = pos.x;
      p.y = pos.y;

      // Move with the chain
      p.trackPosition += level.marbleSpeed * (dt / 16);

      // Check collection by fired marble
      if (this.firedMarble) {
        const dx = this.firedMarble.x - p.x;
        const dy = this.firedMarble.y - p.y;
        if (Math.sqrt(dx * dx + dy * dy) < INSERT_DISTANCE) {
          this.activatePowerUp(p.type);
          return false;
        }
      }
      for (const fm of this.firedMarbles) {
        const dx = fm.x - p.x;
        const dy = fm.y - p.y;
        if (Math.sqrt(dx * dx + dy * dy) < INSERT_DISTANCE) {
          this.activatePowerUp(p.type);
          return false;
        }
      }

      return p.trackPosition < 1.05;
    });

    // Update fired marble
    if (this.firedMarble) {
      this.addTrail(this.firedMarble.x, this.firedMarble.y, this.firedMarble.color);
      this.firedMarble.x += this.firedMarble.vx;
      this.firedMarble.y += this.firedMarble.vy;
    }

    // Update multishot fired marbles
    this.firedMarbles.forEach(p => {
      this.addTrail(p.x, p.y, p.color);
      p.x += p.vx;
      p.y += p.vy;
    });

    this.checkCollisions();

    // Move chain along track
    for (const marble of this.marbles) {
      if (marble.state === 'flowing' || marble.state === 'inserted') {
        marble.trackPosition += level.marbleSpeed * (dt / 16);
      }
    }

    this.maintainMarbleSpacing();

    // Check marbles reaching end
    const endReached = this.marbles.filter(m =>
      m.trackPosition >= 0.99 && (m.state === 'flowing' || m.state === 'inserted')
    );

    if (endReached.length > 0) {
      this.lives--;
      audioController.playLifeLost();
      this.callbacks.onLivesChange(this.lives);
      this.screenShake = 15;

      // Remove marbles that reached end
      endReached.forEach(m => {
        const pos = this.getTrackPosition(m.trackPosition);
        this.createExplosion(pos.x, pos.y, '#ff4757', '#ff0000');
        m.state = 'eliminating';
        m.eliminateTime = now;
      });

      this.floatingTexts.push({
        x: this.canvas.width / 2, y: this.canvas.height / 2,
        text: 'VIE PERDUE!',
        alpha: 1, vy: -1.5, scale: 1.5, color: '#ff3344',
      });

      setTimeout(() => {
        this.marbles = this.marbles.filter(m => m.state !== 'eliminating');
      }, 300);

      if (this.lives <= 0) {
        audioController.playGameOver();
        this.setGameState('gameover');
      }
    }

    // Check level complete
    if (this.levelScore >= this.targetScore && this.lives > 0) {
      audioController.playLevelComplete();
      this.setGameState('levelcomplete');
    }

    // Spawn new marbles
    const activeMarbles = this.marbles.filter(m => m.state === 'flowing' || m.state === 'inserted').length;
    if (activeMarbles < level.maxMarbles && Math.random() < level.spawnRate * this.slowMotionFactor) {
      const lastMarble = [...this.marbles]
        .filter(m => m.state === 'flowing' || m.state === 'inserted')
        .sort((a, b) => a.trackPosition - b.trackPosition)[0];

      const spawnPos = lastMarble ? lastMarble.trackPosition - this.marbleSpacing * 2.5 : -0.04;
      this.marbles.push(this.createMarble(spawnPos));
    }

    // Combo decay callback
    if (now - this.lastEliminateTime > 1500 && this.combo > 0) {
      this.combo = 0;
      this.callbacks.onComboChange(0);
    }

    this.callbacks.onScoreChange(this.score);
  }

  updateKeyboardAim() {
    if (this.keys.has('ArrowLeft')) this.keyboardAimAngle -= AIM_SPEED_KEYBOARD;
    if (this.keys.has('ArrowRight')) this.keyboardAimAngle += AIM_SPEED_KEYBOARD;
    if (this.keys.has('ArrowUp')) this.keyboardAimAngle -= AIM_SPEED_KEYBOARD * 0.5;
    if (this.keys.has('ArrowDown')) this.keyboardAimAngle += AIM_SPEED_KEYBOARD * 0.5;

    // If mouse is not recently used, use keyboard aim
    if (this.keys.has('ArrowLeft') || this.keys.has('ArrowRight') || this.keys.has('ArrowUp') || this.keys.has('ArrowDown')) {
      this.shooterAngle = this.keyboardAimAngle;
    }
  }

  addTrail(x: number, y: number, color: MarbleColor) {
    if (Math.random() > 0.2) {
      this.trailParticles.push({
        x, y,
        alpha: 0.7,
        color: COLORS[color].main,
        size: 4 + Math.random() * 3,
      });
    }
  }

  maintainMarbleSpacing() {
    const sortedMarbles = this.marbles
      .filter(m => m.state === 'flowing' || m.state === 'inserted')
      .sort((a, b) => a.trackPosition - b.trackPosition);

    for (let i = 1; i < sortedMarbles.length; i++) {
      const prev = sortedMarbles[i - 1];
      const curr = sortedMarbles[i];
      if (curr.trackPosition - prev.trackPosition < this.marbleSpacing) {
        curr.trackPosition = prev.trackPosition + this.marbleSpacing;
      }
    }
  }

  render() {
    const ctx = this.ctx;
    const shake = this.screenShake;

    ctx.save();
    if (shake > 0) {
      ctx.translate((Math.random() - 0.5) * shake * 2, (Math.random() - 0.5) * shake * 2);
    }

    ctx.fillStyle = '#070714';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    this.drawBackground();
    this.drawTrack();
    this.drawTrailParticles();
    this.drawPowerUps();
    this.drawMarbles();
    this.drawEliminateAnimations();
    this.drawParticles();
    this.drawAimLine();
    this.drawShooter();

    if (this.firedMarble) {
      this.drawMarble(this.firedMarble.x, this.firedMarble.y, this.firedMarble.color, 1);
    }
    this.firedMarbles.forEach(p => this.drawMarble(p.x, p.y, p.color, 1));

    this.drawFloatingTexts();
    this.drawUI();

    ctx.restore();

    if (this.gameState !== 'playing') {
      this.drawOverlay();
    }
  }

  drawBackground() {
    const ctx = this.ctx;

    const gradient = ctx.createRadialGradient(
      this.canvas.width / 2, this.canvas.height / 2, 0,
      this.canvas.width / 2, this.canvas.height / 2, this.canvas.width / 2
    );
    gradient.addColorStop(0, '#1a1a40');
    gradient.addColorStop(0.5, '#0f0f28');
    gradient.addColorStop(1, '#050510');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    for (const star of this.backgroundStars) {
      star.twinkle += star.speed;
      const alpha = star.alpha * (0.5 + 0.5 * Math.sin(star.twinkle));
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
      ctx.fill();
    }

    ctx.strokeStyle = 'rgba(120, 100, 200, 0.04)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 10; i++) {
      ctx.beginPath();
      ctx.arc(this.canvas.width / 2, this.canvas.height / 2, 70 + i * 55, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  drawTrack() {
    const ctx = this.ctx;

    ctx.strokeStyle = 'rgba(100, 80, 60, 0.3)';
    ctx.lineWidth = 48;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    this.strokePath();

    ctx.strokeStyle = '#5a4a3a';
    ctx.lineWidth = 40;
    this.strokePath();

    ctx.strokeStyle = '#3d3025';
    ctx.lineWidth = 30;
    this.strokePath();

    ctx.strokeStyle = 'rgba(100, 80, 50, 0.2)';
    ctx.lineWidth = 2;
    ctx.setLineDash([12, 18]);
    this.strokePath();
    ctx.setLineDash([]);

    const endPoint = this.trackPoints[this.trackPoints.length - 1];
    const glowSize = 25 + this.doomHolePulse * 12;
    const gradient = ctx.createRadialGradient(endPoint.x, endPoint.y, 0, endPoint.x, endPoint.y, glowSize);
    gradient.addColorStop(0, 'rgba(255, 40, 40, 0.9)');
    gradient.addColorStop(0.5, 'rgba(255, 40, 40, 0.3)');
    gradient.addColorStop(1, 'rgba(255, 40, 40, 0)');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(endPoint.x, endPoint.y, glowSize, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(endPoint.x, endPoint.y, 24, 0, Math.PI * 2);
    ctx.fillStyle = '#050510';
    ctx.fill();
    ctx.strokeStyle = '#ff3344';
    ctx.lineWidth = 3;
    ctx.stroke();

    const startPoint = this.trackPoints[0];
    ctx.beginPath();
    ctx.arc(startPoint.x, startPoint.y, 22, 0, Math.PI * 2);
    ctx.fillStyle = '#152515';
    ctx.fill();
    ctx.strokeStyle = '#2ed573';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  strokePath() {
    const ctx = this.ctx;
    ctx.beginPath();
    ctx.moveTo(this.trackPoints[0].x, this.trackPoints[0].y);
    for (let i = 1; i < this.trackPoints.length; i++) {
      ctx.lineTo(this.trackPoints[i].x, this.trackPoints[i].y);
    }
    ctx.stroke();
  }

  drawTrailParticles() {
    const ctx = this.ctx;
    for (const trail of this.trailParticles) {
      ctx.globalAlpha = trail.alpha;
      ctx.beginPath();
      ctx.arc(trail.x, trail.y, trail.size, 0, Math.PI * 2);
      ctx.fillStyle = trail.color;
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawPowerUps() {
    const ctx = this.ctx;
    const now = performance.now();

    for (const p of this.powerUps) {
      const bob = Math.sin(now / 200 + p.id) * 4;
      const config = POWERUP_CONFIGS[p.type];

      // Glow
      const gradient = ctx.createRadialGradient(p.x, p.y + bob, 0, p.x, p.y + bob, 28);
      gradient.addColorStop(0, `rgba(${this.hexToRgb(config.color)}, 0.6)`);
      gradient.addColorStop(1, `rgba(${this.hexToRgb(config.color)}, 0)`);
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(p.x, p.y + bob, 28, 0, Math.PI * 2);
      ctx.fill();

      // Orb
      ctx.beginPath();
      ctx.arc(p.x, p.y + bob, 16, 0, Math.PI * 2);
      ctx.fillStyle = config.color;
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Emoji icon
      ctx.font = '16px Arial';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(config.emoji, p.x, p.y + bob + 1);
    }
  }

  drawMarbles() {
    const sortedMarbles = [...this.marbles]
      .filter(m => m.state !== 'eliminating')
      .sort((a, b) => a.trackPosition - b.trackPosition);

    for (const marble of sortedMarbles) {
      if (marble.trackPosition < -0.03 || marble.trackPosition > 1.03) continue;
      const pos = this.getTrackPosition(marble.trackPosition);
      const scale = marble.state === 'inserted' ? 1.12 : (marble.scale || 1);
      this.drawMarble(pos.x, pos.y, marble.color, scale);
    }
  }

  drawMarble(x: number, y: number, color: MarbleColor, scale: number = 1) {
    const ctx = this.ctx;
    const radius = MARBLE_RADIUS * scale;
    const colorData = COLORS[color];

    ctx.beginPath();
    ctx.arc(x, y, radius + 7, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(${this.hexToRgb(colorData.glow)}, 0.22)`;
    ctx.fill();

    const gradient = ctx.createRadialGradient(
      x - radius * 0.35, y - radius * 0.35, 0,
      x, y, radius
    );
    gradient.addColorStop(0, colorData.light);
    gradient.addColorStop(0.25, colorData.main);
    gradient.addColorStop(0.75, colorData.main);
    gradient.addColorStop(1, colorData.dark);

    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = gradient;
    ctx.fill();

    // Rim light
    ctx.beginPath();
    ctx.arc(x, y, radius - 1, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(${this.hexToRgb(colorData.light)}, 0.4)`;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(x - radius * 0.35, y - radius * 0.35, radius * 0.28, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(x - radius * 0.2, y - radius * 0.2, radius * 0.12, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
    ctx.fill();
  }

  drawEliminateAnimations() {
    const ctx = this.ctx;
    for (const anim of this.eliminateAnimations) {
      ctx.globalAlpha = anim.alpha;
      const radius = MARBLE_RADIUS * anim.scale;
      ctx.beginPath();
      ctx.arc(anim.x, anim.y, radius, 0, Math.PI * 2);
      ctx.fillStyle = anim.color;
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  drawParticles() {
    const ctx = this.ctx;
    for (const p of this.particles) {
      ctx.globalAlpha = p.alpha;
      ctx.save();
      ctx.translate(p.x, p.y);
      if (p.rotation !== undefined) ctx.rotate(p.rotation);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size * p.life / 2, -p.size * p.life / 2, p.size * p.life, p.size * p.life);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  drawFloatingTexts() {
    const ctx = this.ctx;
    for (const t of this.floatingTexts) {
      ctx.globalAlpha = t.alpha;
      ctx.save();
      ctx.translate(t.x, t.y);
      ctx.scale(t.scale, t.scale);

      ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
      ctx.font = 'bold 20px Russo One, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(t.text, 2, 2);

      ctx.fillStyle = t.color;
      ctx.font = 'bold 20px Russo One, sans-serif';
      ctx.textAlign = 'center';
      ctx.shadowColor = t.color;
      ctx.shadowBlur = 10;
      ctx.fillText(t.text, 0, 0);
      ctx.shadowBlur = 0;

      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  drawAimLine() {
    const ctx = this.ctx;
    const startX = this.shooterX + Math.cos(this.shooterAngle) * 45;
    const startY = this.shooterY + Math.sin(this.shooterAngle) * 45;

    ctx.save();
    ctx.strokeStyle = this.precisionActive ? 'rgba(50, 255, 100, 0.8)' : 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = this.precisionActive ? 3 : 2;
    ctx.setLineDash(this.precisionActive ? [5, 5] : [8, 12]);

    ctx.beginPath();
    ctx.moveTo(startX, startY);
    const len = this.precisionActive ? 180 : 120;
    ctx.lineTo(startX + Math.cos(this.shooterAngle) * len, startY + Math.sin(this.shooterAngle) * len);
    ctx.stroke();

    // Target point
    ctx.fillStyle = this.precisionActive ? 'rgba(50, 255, 100, 0.9)' : 'rgba(255, 255, 255, 0.5)';
    ctx.beginPath();
    ctx.arc(startX + Math.cos(this.shooterAngle) * len, startY + Math.sin(this.shooterAngle) * len, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  drawShooter() {
    const ctx = this.ctx;

    ctx.beginPath();
    ctx.arc(this.shooterX, this.shooterY, 50, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(40, 40, 70, 0.8)';
    ctx.fill();
    ctx.strokeStyle = '#8a7aaa';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(this.shooterX, this.shooterY, 40, 0, Math.PI * 2);
    const platformGradient = ctx.createRadialGradient(
      this.shooterX, this.shooterY, 0,
      this.shooterX, this.shooterY, 40
    );
    platformGradient.addColorStop(0, '#4a4a7a');
    platformGradient.addColorStop(1, '#1a1a3a');
    ctx.fillStyle = platformGradient;
    ctx.fill();

    ctx.save();
    ctx.translate(this.shooterX, this.shooterY);
    ctx.rotate(this.shooterAngle);

    const cannonGradient = ctx.createLinearGradient(0, -12, 60, -12);
    cannonGradient.addColorStop(0, '#6a5a4a');
    cannonGradient.addColorStop(1, '#3a2a1a');

    ctx.fillStyle = cannonGradient;
    ctx.fillRect(0, -12, 60, 24);
    ctx.strokeStyle = '#aaa08a';
    ctx.lineWidth = 2;
    ctx.strokeRect(0, -12, 60, 24);

    ctx.fillStyle = '#4a3a2a';
    ctx.beginPath();
    ctx.arc(60, 0, 14, -Math.PI / 2, Math.PI / 2);
    ctx.fill();

    this.drawMarbleAt(32, 0, this.currentColor, this.rainbowMarble);

    ctx.restore();

    // Next marble preview
    ctx.fillStyle = '#c0c0e0';
    ctx.font = 'bold 12px Orbitron, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SUIVANT', this.shooterX + 75, this.shooterY - 25);

    ctx.beginPath();
    ctx.arc(this.shooterX + 75, this.shooterY + 12, 20, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(30, 30, 60, 0.8)';
    ctx.fill();
    ctx.strokeStyle = '#8a7aaa';
    ctx.lineWidth = 2;
    ctx.stroke();
    this.drawMarble(this.shooterX + 75, this.shooterY + 12, this.nextColor);
  }

  drawMarbleAt(x: number, y: number, color: MarbleColor, rainbow: boolean = false) {
    const ctx = this.ctx;
    const radius = MARBLE_RADIUS * 0.95;

    if (rainbow) {
      const gradient = ctx.createLinearGradient(x - radius, y - radius, x + radius, y + radius);
      gradient.addColorStop(0, '#ff4757');
      gradient.addColorStop(0.25, '#ffa502');
      gradient.addColorStop(0.5, '#2ed573');
      gradient.addColorStop(0.75, '#3742fa');
      gradient.addColorStop(1, '#a55eea');
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fillStyle = gradient;
      ctx.fill();
      return;
    }

    const colorData = COLORS[color];
    const gradient = ctx.createRadialGradient(
      x - radius * 0.35, y - radius * 0.35, 0,
      x, y, radius
    );
    gradient.addColorStop(0, colorData.light);
    gradient.addColorStop(0.3, colorData.main);
    gradient.addColorStop(1, colorData.dark);

    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = gradient;
    ctx.fill();
  }

  drawUI() {
    const ctx = this.ctx;
    const level = LEVELS[Math.min(this.currentLevel, LEVELS.length - 1)];

    // Score panel
    this.drawPanel(15, 10, 220, 85);
    ctx.fillStyle = '#eccc68';
    ctx.font = 'bold 13px Orbitron, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('SCORE', 28, 32);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px Russo One, sans-serif';
    ctx.fillText(this.score.toString(), 28, 68);
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.font = '11px Orbitron, sans-serif';
    ctx.fillText(`Record: ${this.highScore}`, 28, 85);

    // Level panel
    this.drawPanel(this.canvas.width - 235, 10, 220, 85);
    ctx.fillStyle = '#c0c0e0';
    ctx.font = 'bold 13px Orbitron, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(level.name.toUpperCase(), this.canvas.width - 222, 32);

    const progress = Math.min(this.levelScore / this.targetScore, 1);
    ctx.fillStyle = 'rgba(30, 30, 60, 0.8)';
    ctx.fillRect(this.canvas.width - 222, 42, 194, 14);

    const progressGradient = ctx.createLinearGradient(
      this.canvas.width - 222, 0, this.canvas.width - 28, 0
    );
    progressGradient.addColorStop(0, '#6a4aaa');
    progressGradient.addColorStop(1, '#aa6aea');
    ctx.fillStyle = progressGradient;
    ctx.fillRect(this.canvas.width - 222, 42, 194 * progress, 14);

    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    ctx.lineWidth = 1;
    ctx.strokeRect(this.canvas.width - 222, 42, 194, 14);

    ctx.fillStyle = '#ffffff';
    ctx.font = '11px Orbitron, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`${this.levelScore}/${this.targetScore}`, this.canvas.width - 28, 52);

    // Lives panel
    this.drawPanel(this.canvas.width / 2 - 70, 10, 140, 45);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff6b6b';
    ctx.font = 'bold 18px Russo One, sans-serif';
    let hearts = '';
    for (let i = 0; i < this.lives; i++) hearts += '❤️';
    ctx.fillText(hearts || '💀', this.canvas.width / 2, 38);

    // Combo
    if (this.combo > 1) {
      const pulse = 1 + Math.sin(Date.now() / 90) * 0.18;
      ctx.save();
      ctx.translate(this.canvas.width / 2, 85);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = '#ffaa00';
      ctx.font = `bold ${22 + this.combo * 2}px Russo One, sans-serif`;
      ctx.textAlign = 'center';
      ctx.shadowColor = '#ff6600';
      ctx.shadowBlur = 25;
      ctx.fillText(`x${this.combo} COMBO!`, 0, 0);
      ctx.shadowBlur = 0;
      ctx.restore();
    }

    // Active power-ups
    let px = 20;
    const py = this.canvas.height - 55;
    this.activePowerUps.forEach((startTime, type) => {
      const config = POWERUP_CONFIGS[type];
      const remaining = Math.max(0, config.duration - (Date.now() - startTime));
      const ratio = remaining / config.duration;

      ctx.fillStyle = 'rgba(30, 30, 60, 0.8)';
      ctx.beginPath();
      ctx.roundRect(px, py, 42, 42, 8);
      ctx.fill();
      ctx.strokeStyle = config.color;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.font = '20px Arial';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(config.emoji, px + 21, py + 18);

      // Cooldown arc
      ctx.beginPath();
      ctx.arc(px + 21, py + 21, 20, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
      ctx.strokeStyle = config.color;
      ctx.lineWidth = 3;
      ctx.stroke();

      px += 50;
    });

    // Controls hint
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.font = '11px Orbitron, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ESPACE/CLIC DROIT: échanger • ÉCHAP: pause • M: son', this.canvas.width / 2, this.canvas.height - 10);
  }

  drawPanel(x: number, y: number, w: number, h: number) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(25, 25, 55, 0.75)';
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 12);
    ctx.fill();
    ctx.strokeStyle = 'rgba(140, 130, 190, 0.4)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  drawOverlay() {
    if (this.gameState === 'start') this.drawStartScreen();
    else if (this.gameState === 'paused') this.drawPausedScreen();
    else if (this.gameState === 'gameover') this.drawGameOver();
    else if (this.gameState === 'levelcomplete') this.drawLevelComplete();
    else if (this.gameState === 'victory') this.drawVictory();
  }

  drawStartScreen() {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(5, 5, 15, 0.92)';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    const glowPulse = 0.25 + Math.sin(Date.now() / 500) * 0.15;
    const gradient = ctx.createRadialGradient(
      this.canvas.width / 2, this.canvas.height / 2 - 60, 0,
      this.canvas.width / 2, this.canvas.height / 2 - 60, 320
    );
    gradient.addColorStop(0, `rgba(120, 90, 220, ${glowPulse})`);
    gradient.addColorStop(1, 'rgba(120, 90, 220, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    ctx.shadowColor = '#ffcc00';
    ctx.shadowBlur = 35;
    ctx.fillStyle = '#ffcc00';
    ctx.font = 'bold 78px Russo One, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('RIVIÈRE', this.canvas.width / 2, this.canvas.height / 2 - 90);

    ctx.shadowColor = '#ffffff';
    ctx.shadowBlur = 25;
    ctx.fillStyle = '#ffffff';
    ctx.font = '24px Orbitron, sans-serif';
    ctx.fillText('DE BILLES', this.canvas.width / 2, this.canvas.height / 2 - 45);
    ctx.shadowBlur = 0;

    const colors: MarbleColor[] = ['red', 'blue', 'green', 'yellow', 'purple'];
    for (let i = 0; i < colors.length; i++) {
      const angle = (i / colors.length) * Math.PI * 2 + Date.now() / 1500;
      const x = this.canvas.width / 2 + Math.cos(angle) * 130;
      const y = this.canvas.height / 2 + Math.sin(angle) * 130;
      this.drawMarble(x, y, colors[i], 1.4);
    }

    const pulse = 0.7 + Math.sin(Date.now() / 280) * 0.3;
    ctx.fillStyle = `rgba(46, 213, 115, ${pulse})`;
    ctx.font = 'bold 24px Russo One, sans-serif';
    ctx.fillText('CLIQUEZ POUR JOUER', this.canvas.width / 2, this.canvas.height / 2 + 70);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.font = '14px Orbitron, sans-serif';
    ctx.fillText('Alignez 3 billes de la même couleur', this.canvas.width / 2, this.canvas.height / 2 + 115);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.font = '12px Orbitron, sans-serif';
    ctx.fillText('Créé par Hylst - Geoffroy avec l\'aide d\'une IA', this.canvas.width / 2, this.canvas.height - 35);
  }

  drawPausedScreen() {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(5, 5, 15, 0.85)';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 52px Russo One, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSE', this.canvas.width / 2, this.canvas.height / 2 - 30);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.font = '16px Orbitron, sans-serif';
    ctx.fillText('Appuyez sur ÉCHAP ou cliquez pour reprendre', this.canvas.width / 2, this.canvas.height / 2 + 35);
  }

  drawLevelComplete() {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(5, 5, 15, 0.9)';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    ctx.shadowColor = '#00ff88';
    ctx.shadowBlur = 35;
    ctx.fillStyle = '#00ff88';
    ctx.font = 'bold 52px Russo One, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('NIVEAU TERMINÉ!', this.canvas.width / 2, this.canvas.height / 2 - 70);
    ctx.shadowBlur = 0;

    ctx.fillStyle = '#eccc68';
    ctx.font = 'bold 32px Russo One, sans-serif';
    ctx.fillText(`Score: ${this.score}`, this.canvas.width / 2, this.canvas.height / 2);

    const pulse = 0.7 + Math.sin(Date.now() / 280) * 0.3;
    ctx.fillStyle = `rgba(46, 213, 115, ${pulse})`;
    ctx.font = 'bold 22px Russo One, sans-serif';
    ctx.fillText('CLIQUEZ POUR CONTINUER', this.canvas.width / 2, this.canvas.height / 2 + 75);
  }

  drawGameOver() {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(15, 5, 5, 0.93)';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    ctx.shadowColor = '#ff3344';
    ctx.shadowBlur = 35;
    ctx.fillStyle = '#ff3344';
    ctx.font = 'bold 62px Russo One, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('GAME OVER', this.canvas.width / 2, this.canvas.height / 2 - 80);
    ctx.shadowBlur = 0;

    ctx.fillStyle = '#eccc68';
    ctx.font = 'bold 34px Russo One, sans-serif';
    ctx.fillText(`SCORE FINAL: ${this.score}`, this.canvas.width / 2, this.canvas.height / 2 - 10);

    ctx.fillStyle = '#a0a0c0';
    ctx.font = '18px Orbitron, sans-serif';
    ctx.fillText(`Niveau atteint: ${this.currentLevel + 1}`, this.canvas.width / 2, this.canvas.height / 2 + 40);
    ctx.fillText(`Record: ${this.highScore}`, this.canvas.width / 2, this.canvas.height / 2 + 68);

    const pulse = 0.7 + Math.sin(Date.now() / 280) * 0.3;
    ctx.fillStyle = `rgba(255, 100, 100, ${pulse})`;
    ctx.font = 'bold 22px Russo One, sans-serif';
    ctx.fillText('CLIQUEZ POUR REJOUER', this.canvas.width / 2, this.canvas.height / 2 + 120);
  }

  drawVictory() {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(5, 5, 15, 0.95)';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    ctx.shadowColor = '#ffcc00';
    ctx.shadowBlur = 45;
    ctx.fillStyle = '#ffcc00';
    ctx.font = 'bold 62px Russo One, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('VICTOIRE!', this.canvas.width / 2, this.canvas.height / 2 - 90);
    ctx.shadowBlur = 0;

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 38px Russo One, sans-serif';
    ctx.fillText(`SCORE FINAL: ${this.score}`, this.canvas.width / 2, this.canvas.height / 2 - 20);

    ctx.fillStyle = '#00ff88';
    ctx.font = '22px Orbitron, sans-serif';
    ctx.fillText('Vous êtes le Maître Rivière!', this.canvas.width / 2, this.canvas.height / 2 + 30);

    const pulse = 0.7 + Math.sin(Date.now() / 280) * 0.3;
    ctx.fillStyle = `rgba(0, 255, 136, ${pulse})`;
    ctx.font = 'bold 22px Russo One, sans-serif';
    ctx.fillText('CLIQUEZ POUR REJOUER', this.canvas.width / 2, this.canvas.height / 2 + 85);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.font = '14px Orbitron, sans-serif';
    ctx.fillText('Créé par Hylst - Geoffroy avec l\'aide d\'une IA', this.canvas.width / 2, this.canvas.height - 40);
  }

  hexToRgb(hex: string): string {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    if (result) {
      return `${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}`;
    }
    return '255, 255, 255';
  }

  gameLoop = () => {
    const currentTime = performance.now();
    const deltaTime = currentTime - this.lastTime;
    this.lastTime = currentTime;

    this.update(deltaTime);
    this.render();

    if (this.gameState === 'playing') {
      this.animationId = requestAnimationFrame(this.gameLoop);
    }
  };

  start() {
    this.render();
  }

  destroy() {
    this.inputController.abort();
    cancelAnimationFrame(this.animationId);
    audioController.stopBGM();
  }

  toggleFullscreen() {
    if (!document.fullscreenElement) {
      this.canvas.requestFullscreen().catch(err => console.log('Fullscreen error:', err));
    } else {
      document.exitFullscreen();
    }
  }
}
