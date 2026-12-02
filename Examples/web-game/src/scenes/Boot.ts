import Phaser from "phaser";
import { COLORS } from "../config";

/** Draws every texture at start: no image files to download or license. */
export class Boot extends Phaser.Scene {
  constructor() {
    super("Boot");
  }

  create() {
    const g = this.add.graphics();

    // Ship: a swept dart with a cockpit and an engine glow.
    g.fillStyle(0xffa24d, 1);
    g.fillTriangle(24, 40, 40, 40, 32, 50); // engine flame
    g.fillStyle(COLORS.ship, 1);
    g.fillTriangle(32, 0, 64, 42, 0, 42);
    g.fillStyle(0xffffff, 0.95);
    g.fillEllipse(32, 22, 10, 14);
    g.generateTexture("ship", 64, 50);
    g.clear();

    // Star collectible.
    g.fillStyle(COLORS.star, 1);
    const pts: Phaser.Math.Vector2[] = [];
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 16 : 7;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      pts.push(new Phaser.Math.Vector2(16 + Math.cos(a) * r, 16 + Math.sin(a) * r));
    }
    g.fillPoints(pts, true);
    g.generateTexture("star", 32, 32);
    g.clear();

    // Meteor with craters.
    g.fillStyle(COLORS.meteor, 1);
    g.fillCircle(20, 20, 20);
    g.fillStyle(0xc2384d, 1);
    g.fillCircle(12, 14, 5);
    g.fillCircle(26, 26, 4);
    g.fillCircle(27, 11, 3);
    g.generateTexture("meteor", 40, 40);
    g.clear();

    // Particle and background dot.
    g.fillStyle(0xffffff, 1);
    g.fillCircle(4, 4, 4);
    g.generateTexture("spark", 8, 8);
    g.clear(); // clear() also resets the fill style, so set it again
    g.fillStyle(0xffffff, 1);
    g.fillCircle(2, 2, 2);
    g.generateTexture("dot", 4, 4);
    g.destroy();

    this.scene.start("Menu");
  }
}
