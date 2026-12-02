import Phaser from "phaser";
import { COLORS, FONT, W } from "../config";

/** Separate scene so screen shake never moves the UI. */
export class Hud extends Phaser.Scene {
  constructor() {
    super("Hud");
  }

  create() {
    const score = this.add.text(24, 18, "0", { fontFamily: FONT, fontSize: "34px", fontStyle: "800", color: COLORS.text });
    const combo = this.add.text(26, 60, "", { fontFamily: FONT, fontSize: "16px", fontStyle: "700", color: COLORS.gold });
    const lives = this.add.text(W - 24, 22, "", { fontFamily: FONT, fontSize: "26px", color: "#ff5d73" }).setOrigin(1, 0);
    const toast = this.add.text(W / 2, 22, "", { fontFamily: FONT, fontSize: "16px", color: COLORS.muted }).setOrigin(0.5, 0);
    let shown = 0;

    const game = this.scene.get("Game");
    const onScore = (value: number) => {
      // Count up quickly and bump the counter (coin → counter juice, tier 1).
      this.tweens.addCounter({
        from: shown,
        to: value,
        duration: 250,
        ease: "Cubic.out",
        onUpdate: (tw) => score.setText(String(Math.round(tw.getValue() ?? value))),
      });
      shown = value;
      this.tweens.add({ targets: score, scale: { from: 1.18, to: 1 }, duration: 140, ease: "Back.out" });
    };
    const onCombo = (n: number, mult: number) => {
      combo.setText(n >= 2 ? `combo ${n}  ×${mult}` : "");
      if (n > 0 && n % 5 === 0) this.tweens.add({ targets: combo, scale: { from: 1.4, to: 1 }, duration: 220, ease: "Back.out" });
    };
    const onLives = (n: number) => lives.setText("♥".repeat(n) + "♡".repeat(Math.max(0, 3 - n)));
    const onToast = (msg: string) => {
      toast.setText(msg).setAlpha(1);
      this.tweens.add({ targets: toast, alpha: 0, delay: 1100, duration: 300 });
    };

    game.events.on("score", onScore);
    game.events.on("combo", onCombo);
    game.events.on("lives", onLives);
    game.events.on("toast", onToast);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      game.events.off("score", onScore);
      game.events.off("combo", onCombo);
      game.events.off("lives", onLives);
      game.events.off("toast", onToast);
    });
    onLives(3);
  }
}
