import Phaser from "phaser";
import { H, W } from "../config";

/** Three parallax layers of dots; cheap (one image per dot, no per-frame allocation). */
export function addStarfield(scene: Phaser.Scene): (dt: number) => void {
  const layers = [
    { n: 70, speed: 12, alpha: 0.5, scale: 0.6 },
    { n: 35, speed: 30, alpha: 0.75, scale: 0.9 },
    { n: 15, speed: 60, alpha: 1, scale: 1.2 },
  ];
  const dots: { img: Phaser.GameObjects.Image; speed: number }[] = [];
  for (const l of layers) {
    for (let i = 0; i < l.n; i++) {
      const img = scene.add
        .image(Phaser.Math.Between(0, W), Phaser.Math.Between(0, H), "dot")
        .setAlpha(l.alpha)
        .setScale(l.scale)
        .setDepth(-10);
      dots.push({ img, speed: l.speed });
    }
  }
  return (dt: number) => {
    for (const d of dots) {
      d.img.y += (d.speed * dt) / 1000;
      if (d.img.y > H + 2) {
        d.img.y = -2;
        d.img.x = Phaser.Math.Between(0, W);
      }
    }
  };
}
