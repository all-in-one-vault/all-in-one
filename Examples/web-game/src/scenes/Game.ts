import Phaser from "phaser";
import { COLORS, DEMO, FONT, H, W } from "../config";
import { comboMultiplier, spawnInterval, Trauma } from "../systems/juice";
import { loadSave, writeSave } from "../systems/save";
import { setMuted, sfx } from "../systems/sfx";
import { addStarfield } from "./Starfield";

type Body = Phaser.Physics.Arcade.Image;
/** Phaser 4 types `body` as nullable; every object here is created by physics.add, so it always has one. */
const bodyOf = (o: Phaser.Physics.Arcade.Image) => o.body as Phaser.Physics.Arcade.Body;

export class Game extends Phaser.Scene {
  private ship!: Phaser.Physics.Arcade.Image;
  private stars!: Phaser.Physics.Arcade.Group;
  private meteors!: Phaser.Physics.Arcade.Group;
  private sparks!: Phaser.GameObjects.Particles.ParticleEmitter;
  private debris!: Phaser.GameObjects.Particles.ParticleEmitter;
  private keys!: Record<"left" | "right" | "a" | "d" | "m" | "s" | "p" | "esc", Phaser.Input.Keyboard.Key>;
  private scrollStars!: (dt: number) => void;
  private trauma = new Trauma(1.5, 14, 2.5);
  private settings = loadSave();

  private score = 0;
  private combo = 0;
  private caught = 0;
  private lives = 3;
  private elapsed = 0;
  private nextSpawn = 0;
  private velocityX = 0;
  private lastDir = 0;
  private frozenUntil = 0; // hit-stop
  private invulnerableUntil = 0;
  private lastFlash = 0;
  private pointerX: number | null = null;
  private over = false;
  private paused = false;
  private pauseText!: Phaser.GameObjects.Text;

  constructor() {
    super("Game");
  }

  create() {
    Object.assign(this, { score: 0, combo: 0, caught: 0, lives: 3, elapsed: 0, nextSpawn: 600, velocityX: 0, over: false, paused: false });
    this.settings = loadSave();
    this.trauma = new Trauma(1.5, 14, 2.5);
    this.scrollStars = addStarfield(this);

    this.ship = this.physics.add.image(W / 2, H - 56, "ship").setDepth(5);
    bodyOf(this.ship).setSize(48, 30).setOffset(8, 12);

    // Pools (no per-spawn allocation once warmed up).
    this.stars = this.physics.add.group({ defaultKey: "star", maxSize: 40 });
    this.meteors = this.physics.add.group({ defaultKey: "meteor", maxSize: 30 });

    this.sparks = this.add.particles(0, 0, "spark", {
      speed: { min: 80, max: 260 },
      lifespan: { min: 300, max: 650 },
      scale: { start: 1, end: 0 },
      tint: [0xffd166, 0xfff3c4, 0x7cf7ff],
      blendMode: Phaser.BlendModes.ADD,
      emitting: false,
    });
    this.debris = this.add.particles(0, 0, "spark", {
      speed: { min: 120, max: 380 },
      lifespan: { min: 350, max: 800 },
      scale: { start: 1.6, end: 0 },
      tint: [0xff5d73, 0xffa24d, 0xffffff],
      emitting: false,
    });
    this.sparks.setDepth(6);
    this.debris.setDepth(6);

    this.physics.add.overlap(this.ship, this.stars, (_s, star) => this.catchStar(star as Body));
    this.physics.add.overlap(this.ship, this.meteors, (_s, m) => this.hitMeteor(m as Body));

    const kb = this.input.keyboard!;
    this.keys = kb.addKeys({ left: "LEFT", right: "RIGHT", a: "A", d: "D", m: "M", s: "S", p: "P", esc: "ESC" }) as typeof this.keys;
    this.input.on("pointerdown", (p: Phaser.Input.Pointer) => (this.pointerX = p.x));
    this.input.on("pointermove", (p: Phaser.Input.Pointer) => p.isDown && (this.pointerX = p.x));
    this.input.on("pointerup", () => (this.pointerX = null));

    this.pauseText = this.add
      .text(W / 2, H / 2, "Paused · press P", { fontFamily: FONT, fontSize: "32px", fontStyle: "800", color: COLORS.text })
      .setOrigin(0.5)
      .setDepth(20)
      .setVisible(false);

    this.time.delayedCall(0, () => {
      this.events.emit("lives", this.lives);
      this.events.emit("score", 0);
      this.events.emit("combo", 0, 1);
    });
  }

  override update(time: number, dt: number) {
    this.handleSettingsKeys();
    if (this.paused) return;

    // Hit-stop: freeze gameplay for a few frames, keep shake and particles alive.
    const frozen = time < this.frozenUntil;
    if (frozen !== this.physics.world.isPaused) frozen ? this.physics.pause() : this.physics.resume();

    this.trauma.update(dt);
    const o = this.trauma.offset(time, this.settings.shake);
    const cam = this.cameras.main;
    cam.setScroll(o.x, o.y);
    cam.setRotation(Phaser.Math.DegToRad(o.angle));
    if (frozen || this.over) return;

    this.elapsed += dt;
    this.scrollStars(dt);
    this.moveShip(dt);
    this.spawn(dt);
    this.cull();
    this.ship.setAlpha(time < this.invulnerableUntil ? (Math.floor(time / 80) % 2 ? 0.35 : 1) : 1);
  }

  private handleSettingsKeys() {
    const J = Phaser.Input.Keyboard.JustDown;
    if (J(this.keys.m)) {
      this.settings.muted = !this.settings.muted;
      setMuted(this.settings.muted);
      writeSave({ muted: this.settings.muted });
      this.events.emit("toast", this.settings.muted ? "Sound off" : "Sound on");
    }
    if (J(this.keys.s)) {
      this.settings.shake = !this.settings.shake;
      writeSave({ shake: this.settings.shake });
      this.events.emit("toast", this.settings.shake ? "Screen shake on" : "Screen shake off");
    }
    if ((J(this.keys.p) || J(this.keys.esc)) && !this.over) {
      this.paused = !this.paused;
      this.pauseText.setVisible(this.paused);
      this.paused ? this.physics.pause() : this.physics.resume();
    }
  }

  private moveShip(dt: number) {
    let dir = 0;
    if (this.keys.left.isDown || this.keys.a.isDown) dir -= 1;
    if (this.keys.right.isDown || this.keys.d.isDown) dir += 1;
    if (this.pointerX !== null) dir = Math.abs(this.pointerX - this.ship.x) < 8 ? 0 : Math.sign(this.pointerX - this.ship.x);
    if (DEMO) dir = this.autopilot();

    // Snappy acceleration (~0.1 s to top speed), faster braking than accelerating.
    const max = 560;
    const accel = dir === 0 || Math.sign(dir) !== Math.sign(this.velocityX) ? 9000 : 5600;
    const target = dir * max;
    const step = (accel * dt) / 1000;
    this.velocityX += Phaser.Math.Clamp(target - this.velocityX, -step, step);
    this.ship.x = Phaser.Math.Clamp(this.ship.x + (this.velocityX * dt) / 1000, 32, W - 32);
    this.ship.setAngle(this.velocityX / 40); // bank into the turn

    if (dir !== 0 && dir !== this.lastDir) this.squash(1.12, 0.9, 90);
    this.lastDir = dir;
  }

  /** Demo/attract mode: chase the lowest star, sidestep meteors close to the ship. */
  private autopilot(): number {
    const reckless = new URLSearchParams(location.search).has("reckless");
    const danger = !reckless && (this.meteors.getMatching("active", true) as Body[]).find(
      (m) => m.y > H - 220 && Math.abs(m.x - this.ship.x) < 60,
    );
    if (danger) return danger.x > this.ship.x ? -1 : 1;
    const targets = (this.stars.getMatching("active", true) as Body[]).filter((s) => s.y < H - 40);
    const star = targets.sort((a, b) => b.y - a.y)[0];
    if (!star || Math.abs(star.x - this.ship.x) < 10) return 0;
    return Math.sign(star.x - this.ship.x);
  }

  private spawn(dt: number) {
    this.nextSpawn -= dt;
    if (this.nextSpawn > 0) return;
    this.nextSpawn = spawnInterval(this.elapsed);
    const meteorChance = Math.min(0.45, 0.25 + this.elapsed / 240_000);
    const isMeteor = Math.random() < meteorChance;
    const group = isMeteor ? this.meteors : this.stars;
    const obj = group.get(Phaser.Math.Between(40, W - 40), -30) as Body | null;
    if (!obj) return;
    obj.setActive(true).setVisible(true).setScale(1).setAlpha(1);
    bodyOf(obj).enable = true;
    bodyOf(obj).reset(obj.x, -30);
    const speed = Phaser.Math.Between(170, 250) + this.elapsed / 900;
    obj.setVelocity(Phaser.Math.Between(-30, 30), speed);
    obj.setAngularVelocity(isMeteor ? Phaser.Math.Between(-120, 120) : 90);
    if (isMeteor) bodyOf(obj).setCircle(16, 4, 4);
  }

  private recycle(obj: Body) {
    bodyOf(obj).enable = false;
    obj.setActive(false).setVisible(false);
  }

  private cull() {
    for (const s of this.stars.getMatching("active", true) as Body[]) {
      if (s.y > H + 30) {
        this.recycle(s);
        if (this.combo >= 5) this.events.emit("toast", `Combo of ${this.combo} lost`);
        this.combo = 0;
        this.events.emit("combo", 0, 1);
      }
    }
    for (const m of this.meteors.getMatching("active", true) as Body[]) if (m.y > H + 40) this.recycle(m);
  }

  private catchStar(star: Body) {
    if (!star.active) return;
    this.recycle(star);
    this.combo += 1;
    this.caught += 1;
    const mult = comboMultiplier(this.combo);
    const gained = 10 * mult;
    this.score += gained;

    // Tier 1-2 juice: sound with pitch climb, small burst, number pop, squash. No shake.
    sfx.catch(this.combo);
    this.sparks.explode(this.combo % 5 === 0 ? 26 : 14, star.x, star.y);
    this.squash(1.2, 0.83, 110);
    this.popText(star.x, star.y, `+${gained}`, mult > 1 ? COLORS.gold : COLORS.text, mult > 1 ? 26 : 20);
    if (this.combo % 5 === 0) this.trauma.add(0.12);
    this.events.emit("score", this.score);
    this.events.emit("combo", this.combo, mult);
    (window as unknown as { __combo: number }).__combo = this.combo; // screenshot hook
  }

  private hitMeteor(meteor: Body) {
    if (!meteor.active || this.time.now < this.invulnerableUntil || this.over) return;
    this.recycle(meteor);
    this.lives -= 1;
    this.combo = 0;
    this.events.emit("lives", this.lives);
    this.events.emit("combo", 0, 1);

    // Tier 2-3 juice: hit-stop, trauma shake, debris, a single flash (max ~2 per second).
    sfx.hit();
    (window as unknown as { __lastHit: number }).__lastHit = this.time.now; // screenshot hook
    this.frozenUntil = this.time.now + 90;
    this.trauma.add(0.55);
    this.debris.explode(30, meteor.x, meteor.y);
    if (this.time.now - this.lastFlash > 500) {
      this.cameras.main.flash(90, 255, 93, 115);
      this.lastFlash = this.time.now;
    }
    this.invulnerableUntil = this.time.now + 1200;
    if (this.lives <= 0) this.gameOver();
  }

  private gameOver() {
    this.over = true;
    sfx.over();
    this.trauma.add(0.8);
    this.debris.explode(60, this.ship.x, this.ship.y);
    this.ship.setVisible(false);
    const save = loadSave();
    const isBest = this.score > save.best;
    if (isBest) writeSave({ best: this.score });
    (window as unknown as { __lastScore: number }).__lastScore = this.score;
    // Brief slow-mo moment, then the results screen.
    this.tweens.add({ targets: this.cameras.main, zoom: 1.06, duration: 700, ease: "Sine.out" });
    this.time.delayedCall(900, () => {
      this.scene.stop("Hud");
      this.scene.start("GameOver", { score: this.score, best: Math.max(save.best, this.score), isBest, caught: this.caught });
    });
  }

  private squash(sx: number, sy: number, ms: number) {
    this.tweens.killTweensOf(this.ship);
    this.ship.setScale(sx, sy);
    this.tweens.add({ targets: this.ship, scaleX: 1, scaleY: 1, duration: ms, ease: "Back.out" });
  }

  private popText(x: number, y: number, msg: string, color: string, size: number) {
    const t = this.add
      .text(x, y, msg, { fontFamily: FONT, fontSize: `${size}px`, fontStyle: "800", color })
      .setOrigin(0.5)
      .setDepth(8);
    this.tweens.add({ targets: t, y: y - 46, alpha: 0, duration: 650, ease: "Cubic.out", onComplete: () => t.destroy() });
  }
}
