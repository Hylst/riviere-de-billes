# Rivière de Billes - Jeu de Billes à Aligner

## Concept & Vision
Un jeu d'arcade hypnotique où les joueurs doivent défendre contre un flux endless de billes colorées avançant le long d'une piste sinueuse vers un trou noir. Le jeu capture la boucle addictive du "bubble shooter" avec des réactions en chaîne satisfaisantes, des moments tendus, et la joie primitive de voir des chaînes colorées exploiter en séquence. L'esthétique évoque un temple ancien mystique rencontre l'arcade néon.

## Crédits
**Créé par Hylst - Geoffroy avec l'aide d'une IA**

## Fonctionnalités Implémentées

### 🎮 Gameplay Amélioré
- **5 Niveaux de difficulté progressive** avec vitesse, couleurs et densité croissantes
- **7 couleurs de billes** (rouge, bleu, vert, jaune, violet, orange, cyan)
- **Système de combo** avec multiplicateur de score (jusqu'à x10)
- **Barre de progression** par niveau avec objectif de score
- **Système de vies** (cœurs) - perdre une vie quand une bille atteint le trou noir
- **Viseur laser** avec ligne de visée et point de cible
- **Contrôles clavier** avec les flèches pour viser précisément
- **Record persistant** dans le localStorage
- **Écran de victoire** après complétion de tous les niveaux

### ⚡ Power-ups
- **Ralenti** (⏱️): Ralentit temporairement les billes
- **Bombe** (💣): Explose 8 billes aléatoires
- **Tir Multiple** (⚡): Tire 3 billes simultanément
- **Précision** (🎯): Viseur laser amélioré
- **Arc-en-ciel** (🌈): Bille qui s'adapte à la couleur cible

### 🎨 Graphismes Améliorés
- **Billes 3D photoréalistes** avec dégradés radiaux, reflets spéculaires et liserés
- **Effet de traînée lumineuse** derrière les billes tirées
- **Particules d'explosion** rotatives avec gravité et décoloration
- **Textes flottants** pour les scores, combos et messages
- **Étoiles scintillantes** en arrière-plan animé
- **Trou noir pulsant** avec effet de lueur dynamique
- **Screen shake** proportionnel aux combos et aux dangers
- **Interface en glassmorphism** avec panneaux arrondis et dégradés
- **Animations CSS** (fade, slide, pulse)

### 🎵 Audio Amélioré
- **Musique d'ambiance** générée par oscillateurs avec intensité adaptative
- **Effets sonores riches** pour:
  - Tir de bille (double ton)
  - Élimination (pop polyphonique)
  - Combos (arpèges musicaux)
  - Power-ups (effets spécifiques)
  - Niveau terminé (arpège victorieux)
  - Perte de vie (alerte)
  - Game over (son grave descendant)
  - Clics UI
- **Bouton mute** pour activer/désactiver le son
- **Raccourci M** pour couper le son rapidement

### 🎛️ Contrôles Améliorés
- **Souris**: Viser le canon
- **Clic gauche**: Tirer une bille
- **Clique droit**: Échanger la bille
- **Flèches directionnelles**: Viser avec précision
- **Barre d'espace**: Échanger la bille actuelle avec la suivante
- **Échap**: Pause/Reprendre
- **M**: Couper/activer le son
- **Bouton plein écran** dédié

### 📚 Onboarding Fun
- **Tutoriel en 5 étapes** avec images générées sur mesure
- **Narrative ludique**: le joueur est le "Gardien du Temple"
- **Astuces contextuelles** à chaque étape
- **Barre de progression** dans le tutoriel
- **Option "Passer le tutoriel"**
- **Images générées**:
  - Héros du temple mystique
  - Vise et tire
  - Fais des combinaisons
  - Attrape les bonus
  - Évite le trou noir

### 📱 Interface Utilisateur
- **Texte entièrement en français**
- **Panneaux de statistiques** (score, vies, combo, niveau)
- **Barre de progression** de niveau colorée
- **Affichage de combo** animé et pulsant
- **Notifications de power-ups** avec icônes et descriptions
- **Écrans**: Démarrage, Pause, Game Over, Niveau Terminé, Victoire, Onboarding
- **Crédits visibles** sur les écrans de démarrage et victoire

### 🏆 Système de Niveaux
| Niveau | Nom | Vitesses | Couleurs | Vies | Objectif |
|--------|-----|----------|----------|------|----------|
| 1 | Initiation | Lente | 4 | 5 | 500 pts |
| 2 | Apprentissage | Moyenne | 5 | 4 | 1000 pts |
| 3 | Défi | Rapide | 6 | 4 | 2000 pts |
| 4 | Expert | Très rapide | 7 | 3 | 3500 pts |
| 5 | Maître des Billes | Extrême | 7 | 3 | 5000 pts |

## Design Language

### Aesthetic Direction
Ancient stone temple interior with glowing magical orbs. Think "Myst" meets " arcade with bioluminescent creatures." Dark atmospheric background with vibrant, glowing marbles that leave light trails.

### Color Palette
- **Background**: #1a1a2e (deep cosmic blue-black)
- **Track**: #4a3f35 (aged stone brown) with #2d2620 (darker edges)
- **Marble Colors**:
  - Red: #ff4757 (glow: #ff6b7a)
  - Blue: #3742fa (glow: #5a65ff)
  - Green: #2ed573 (glow: #5aff9e)
  - Yellow: #ffa502 (glow: #ffbe4d)
  - Purple: #a55eea (glow: #c490ff)
- **UI Accent**: #eccc68 (gold)
- **Text**: #f1f2f6 (off-white)

### Typography
- **Primary**: 'Russo One', sans-serif (bold game title, score)
- **Secondary**: 'Orbitron', sans-serif (UI elements, combo text)

### Motion Philosophy
- Marbles flow smoothly along bezier track paths
- Shooter rotation follows mouse with slight easing
- Fired marbles travel fast with motion blur effect
- Elimination: marbles burst outward with particle spray, scale up briefly then vanish
- Chain reactions have escalating visual intensity
- Screen shake on combos

## Layout & Structure

### Game Screen
```
┌────────────────────────────────────────┐
│  SCORE: 12450      COMBO: x3           │
│                                        │
│         ╭───────╮                      │
│        ╱         ╲                     │
│       │    ◆ ◆    │  ← Shooter         │
│        ╲         ╱     (center)        │
│         ╰───────╯                      │
│              │                         │
│    ○ ○ ○ →   ↓   ← Marble chain       │
│              ↓                         │
│         ╭───────╮                      │
│        ╱         ╲                     │
│       ╰───────────╯                    │
│                                        │
│  [NEXT: ○]           [PAUSE]           │
└────────────────────────────────────────┘
```

### Track Design
A serpentine/coiled path that fills most of the screen, creating strategic shooting positions. The track has:
- Winding curves creating natural "traps" for grouped marbles
- Clear visual distinction between track and background
- Entry point (where marbles spawn) and endpoint (doom hole)

## Features & Interactions

### Core Gameplay
1. **Marble Chain**: 5-15 marbles flow along the track at constant speed
2. **Shooter Control**: Mouse aim + click to shoot
3. **Color Matching**: 3+ adjacent same-colored marbles eliminate
4. **Insertion Mechanic**: Fired marble inserts into chain at collision point
5. **Chain Reactions**: Eliminated marbles may connect others of same color
6. **Scoring**: Base 10 pts per marble × combo multiplier

### Controls
- **Mouse Move**: Aim shooter (follows cursor angle)
- **Left Click**: Fire marble
- **Spacebar**: Swap current marble with queued marble

### Game States
- **Start Screen**: Title, "Click to Play", high score display
- **Playing**: Active gameplay
- **Game Over**: Final score, "Play Again" button (when marbles reach end)

### Scoring System
- 3 marbles: 30 points
- 4 marbles: 50 points
- 5 marbles: 80 points
- Each additional: +30 points
- Combo multiplier: consecutive eliminations within 1 second multiply score (x2, x3, x4...)

### Edge Cases
- Marble lands between two different colors: inserts normally
- No match: chain continues
- Chain reaches endpoint: game over
- Empty chain: new segment spawns

## Component Inventory

### Marble
- 24px diameter circle with radial gradient for 3D effect
- Outer glow matching color (box-shadow)
- States: flowing, inserted, eliminating (scale + fade animation)

### Shooter
- Central circular base with rotating cannon
- Shows current marble color in cannon
- Next marble preview shown beside it
- Rotation follows mouse smoothly

### Track
- Rounded path segments forming complete circuit
- Stone texture appearance
- Subtle inner shadow for depth

### Score Display
- Top-left: current score with counting animation
- Top-right: combo multiplier (pulses when active)

### Start/Game Over Overlay
- Semi-transparent dark backdrop
- Centered content box
- Glowing title text
- Pulsing "click to start" prompt

## Technical Approach

### Architecture
- React + TypeScript for UI and state management
- HTML5 Canvas for game rendering (better performance for many moving objects)
- RequestAnimationFrame game loop
- Custom path system using bezier curves for track

### Key Data Structures
```typescript
interface Marble {
  id: number;
  color: MarbleColor;
  position: number; // 0-1 along track
  state: 'flowing' | 'inserted' | 'eliminating';
}

interface TrackPoint {
  x: number;
  y: number;
  angle: number;
}
```

### Collision Detection
- Marble-to-marble: distance-based along track position
- Shooter collision: point-in-circle for fired marble hitting chain

### Path Following
- Pre-calculate track as array of {x, y, angle} points
- Marbles reference position as index along this array
- Smooth interpolation between points