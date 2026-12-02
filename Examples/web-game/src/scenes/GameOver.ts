import Phaser from "phaser";
import { COLORS, DEMO, FONT, H, W } from "../config";
import { sfx } from "../systems/sfx";
import { addStarfield } from "./Starfield";

/** Peak moment: count-up score, "new best" pop, quick restart. */
export class GameOver extends Phaser.Scene {
  private scrollStars?: (dt: number) => void;

  constructor() {
    super("GameOver");
  }

  create(data: { score: number; best: number; isBest: boolean; caught: number }) {
    this.scrollStars = addStarfield(this);
    this.add
      .text(W / 2, H / 2 - 110, "GAME OVER", { fontFamily: FONT, fontSize: "52px", fontStyle: "900", color: "#ff5d73" })
      .setOrigin(0.5);
    const score = this.add
      .text(W / 2, H / 2 - 30, "0", { fontFamily: FONT, fontSize: "72px", fontStyle: "800", color: COLORS.text })
      .setOrigin(0.5);
    this.tweens.addCounter({
      from: 0,
      to: data.score,
      duration: 700,
      ease: "Cubic.out",
      onUpdate: (tw) => score.setText(String(Math.round(tw.getValue() ?? 0))),
    });
    this.add
      .text(W / 2, H / 2 + 30, `${data.caught} stars caught · best ${data.best}`, { fontFamily: FONT, fontSize: "18px", color: COLORS.muted })
      .setOrigin(0.5);
    if (data.isBest && data.score > 0) {
      const badge = this.add
        .text(W / 2, H / 2 + 70, "NEW BEST!", { fontFamily: FONT, fontSize: "22px", fontStyle: "800", color: COLORS.gold })
        .setOrigin(0.5)
        .setScale(0);
      this.tweens.add({ targets: badge, scale: 1, delay: 700, duration: 260, ease: "Back.out" });
    }
    const again = this.add
      .text(W / 2, H - 80, "Press Space or tap to play again", { fontFamily: FONT, fontSize: "22px", fontStyle: "700", color: COLORS.accent })
      .setOrigin(0.5);
    this.tweens.add({ targets: again, alpha: 0.35, yoyo: true, repeat: -1, duration: 650 });

    const go = () => {
      sfx.click();
      this.scene.start("Game");
      this.scene.launch("Hud");
    };
    // Short delay so a held key from the last moment doesn't skip this screen.
    this.time.delayedCall(DEMO ? 99999 : 500, () => {
      this.input.keyboard?.once("keydown-SPACE", go);
      this.input.once("pointerdown", go);
    });
  }

  override update(_t: number, dt: number) {
    this.scrollStars?.(dt);
  }
}
