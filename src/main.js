import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { MenuScene } from './scenes/MenuScene';
import { RouteScene } from './scenes/RouteScene';
import { DebriefScene } from './scenes/DebriefScene';
import { GameScene } from './scenes/GameScene';
import { PauseScene } from './scenes/PauseScene';
import { GarageScene } from './scenes/GarageScene';
import { InstructionsScene } from './scenes/InstructionsScene';
import { CreditsScene } from './scenes/CreditsScene';
import { BestRunsScene } from './scenes/BestRunsScene';
import { TILE_SIZE, VIEWPORT_WIDTH, VIEWPORT_HEIGHT } from './constants';
import { getBrowserStorage } from './storage';
import { initLanguage, getLanguage } from './i18n';
import { gameSizeFor, watchScreen } from './screen';

// Fit the world to the window. Menus keep a safe 1280x960 centre stage.
const pageSize = () => {
  const app = document.getElementById('app');
  return { width: app.clientWidth, height: app.clientHeight };
};

const config = {
  type: Phaser.AUTO,
  // Fallback while the page is still measuring.
  width: VIEWPORT_WIDTH * TILE_SIZE,
  height: VIEWPORT_HEIGHT * TILE_SIZE,
  backgroundColor: '#0b0c14',
  parent: 'app',
  // Nearest-neighbour sampling + whole-pixel rendering keeps every sprite crisp
  pixelArt: true,
  scale: {
    // FIT keeps pointer coordinates stable even during orientation changes.
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  // Two thumbs at once: one swiping to steer while the other taps a touch
  // button. Phaser tracks a single touch unless asked for more.
  input: {
    activePointers: 3,
  },
  physics: {
    default: 'arcade',
    arcade: {
      debug: false,
    },
  },
  scene: [BootScene, MenuScene, RouteScene, GameScene, DebriefScene, PauseScene, GarageScene, InstructionsScene, CreditsScene, BestRunsScene],
};

// Every scene reads the language through t(), so it has to be settled first
initLanguage(getBrowserStorage(), navigator.language);
document.documentElement.lang = getLanguage();

// Canvas text is rasterised once. Resolve both local faces before the first
// scene, with a fallback if fonts are disabled in this browser.
window.addEventListener('load', async () => {
  if (document.fonts) {
    await Promise.allSettled([
      document.fonts.load('16px "Press Start 2P"'),
      document.fonts.load('bold 24px "Chakra Petch"'),
    ]);
  }
  const { width, height } = pageSize();
  Object.assign(config, gameSizeFor(width, height, true));
  const game = new Phaser.Game(config);
  watchScreen(game, pageSize);
  if (import.meta.env.DEV) window.game = game;
});
