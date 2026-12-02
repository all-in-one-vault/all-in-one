import Phaser from "phaser";
import { COLORS, H, W } from "./config";
import { Boot } from "./scenes/Boot";
import { Game } from "./scenes/Game";
import { GameOver } from "./scenes/GameOver";
import { Hud } from "./scenes/Hud";
import { Menu } from "./scenes/Menu";
import { suspendAudio, unlockAudio } from "./systems/sfx";

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO, // WebGL, falls back to Canvas
  parent: "game",
  backgroundColor: COLORS.bg,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH, width: W, height: H },
  physics: { default: "arcade", arcade: { gravity: { x: 0, y: 0 }, debug: false } },
  input: { activePointers: 2 },
  fps: { target: 60, smoothStep: true },
  scene: [Boot, Menu, Game, Hud, GameOver],
};

const game = new Phaser.Game(config);

// Pause everything (and the audio) when the tab is hidden.
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    game.loop.sleep();
    suspendAudio();
  } else {
    game.loop.wake();
    unlockAudio();
  }
});

// For automated screenshots and debugging only.
(window as unknown as { __game: Phaser.Game }).__game = game;
