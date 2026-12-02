import Phaser from "phaser";
import { COLORS, DEMO, FONT, H, W } from "../config";
import { loadSave } from "../systems/save";
import { setMuted, sfx, unlockAudio } from "../systems/sfx";
import { addStarfield } from "./Starfield";

/** "Press to start" screen: the gesture also unlocks Web Audio. */
export class Menu extends Phaser.Scene {
  private scrollStars?: (dt: number) => void;

  constructor() {
    super("Menu");
  }

  create() {
    this.scrollStars = addStarfield(this);
    const save = loadSave();
    setMuted(save.muted);

    const title = this.add
      .text(W / 2, H / 2 - 90, "COMET CATCHER", { fontFamily: FONT, fontSize: "64px", fontStyle: "900", color: COLORS.accent })
      .setOrigin(0.5)
      .setPadding(32, 24)
      .setShadow(0, 0, "#3ad7ff", 18, false, true);
    this.tweens.add({ targets: title, y: title.y - 6, yoyo: true, repeat: -1, duration: 1400, ease: "Sine.inOut" });

    this.add
      .text(W / 2, H / 2 - 30, "Catch the stars. Dodge the meteors. Chain catches for a multiplier.", {
        fontFamily: FONT,
        fontSize: "18px",
        color: COLORS.text,
      })
      .setOrigin(0.5);

    const start = this.add
      .text(W / 2, H / 2 + 40, "Press Space or tap to start", { fontFamily: FONT, fontSize: "24px", fontStyle: "700", color: COLORS.gold })
      .setOrigin(0.5);
    this.tweens.add({ targets: start, alpha: 0.35, yoyo: true, repeat: -1, duration: 650 });

    this.add
      .text(W / 2, H / 2 + 100, `Best ${save.best}`, { fontFamily: FONT, fontSize: "18px", color: COLORS.muted })
      .setOrigin(0.5);
    this.add
      .text(W / 2, H - 36, "← → or A D to move · drag on touch · M mute · S screen shake · P pause", {
        fontFamily: FONT,
        fontSize: "15px",
        color: COLORS.muted,
      })
      .setOrigin(0.5);

    const go = () => {
      unlockAudio();
      sfx.click();
      this.scene.start("Game");
      this.scene.launch("Hud");
    };
    this.input.keyboard?.once("keydown-SPACE", go);
    this.input.keyboard?.once("keydown-ENTER", go);
    this.input.once("pointerdown", go);
    if (DEMO && new URLSearchParams(location.search).has("autostart")) this.time.delayedCall(50, go);
  }

  override update(_t: number, dt: number) {
    this.scrollStars?.(dt);
  }
}
