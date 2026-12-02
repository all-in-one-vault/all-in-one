import streamDeck, {
  action,
  type DidReceiveSettingsEvent,
  type KeyAction,
  type KeyDownEvent,
  type KeyUpEvent,
  SingletonAction,
  type WillAppearEvent,
  type WillDisappearEvent,
} from "@elgato/streamdeck";
import { clampMinutes, formatTitle, idle, isLongPress, tick, toggle, type TimerState } from "../timer-logic";

type Settings = { minutes?: number };

type Instance = { state: TimerState; downAt: number; interval?: ReturnType<typeof setInterval> };

@action({ UUID: "com.example.focustimer.timer" })
export class FocusTimer extends SingletonAction<Settings> {
  /** One entry per visible key (the same action can sit on several keys and pages). */
  private readonly keys = new Map<string, Instance>();

  override async onWillAppear(ev: WillAppearEvent<Settings>): Promise<void> {
    if (!ev.action.isKey()) return;
    const inst: Instance = { state: idle(clampMinutes(ev.payload.settings.minutes ?? 25)), downAt: 0 };
    this.keys.set(ev.action.id, inst);
    await this.render(ev.action, inst);
  }

  override onWillDisappear(ev: WillDisappearEvent<Settings>): void {
    const inst = this.keys.get(ev.action.id);
    if (inst?.interval) clearInterval(inst.interval);
    this.keys.delete(ev.action.id); // page switched or key removed: stop timers, free memory
  }

  override onKeyDown(ev: KeyDownEvent<Settings>): void {
    const inst = this.keys.get(ev.action.id);
    if (inst) inst.downAt = Date.now();
  }

  override async onKeyUp(ev: KeyUpEvent<Settings>): Promise<void> {
    const inst = this.keys.get(ev.action.id);
    if (!inst) return;
    const now = Date.now();
    if (isLongPress(inst.downAt, now)) {
      inst.state = idle(clampMinutes(ev.payload.settings.minutes ?? 25));
      await ev.action.showOk();
    } else {
      inst.state = toggle(inst.state, now);
    }
    this.schedule(ev.action, inst);
    await this.render(ev.action, inst);
  }

  override async onDidReceiveSettings(ev: DidReceiveSettingsEvent<Settings>): Promise<void> {
    // SDK 3: fires when the property inspector changes settings.
    const inst = this.keys.get(ev.action.id);
    if (!inst || !ev.action.isKey() || inst.state.phase === "running") return;
    inst.state = idle(clampMinutes(ev.payload.settings.minutes ?? 25));
    await this.render(ev.action, inst);
  }

  private schedule(key: KeyAction<Settings>, inst: Instance): void {
    if (inst.interval) clearInterval(inst.interval);
    inst.interval = undefined;
    if (inst.state.phase !== "running") return;
    inst.interval = setInterval(() => {
      const next = tick(inst.state, Date.now());
      const finished = inst.state.phase === "running" && next.phase === "done";
      inst.state = next;
      if (finished) {
        clearInterval(inst.interval);
        inst.interval = undefined;
        streamDeck.logger.info(`timer finished on ${key.id}`);
        void key.showAlert();
      }
      void this.render(key, inst);
    }, 1000);
  }

  private async render(key: KeyAction<Settings>, inst: Instance): Promise<void> {
    await key.setTitle(formatTitle(inst.state, Date.now()));
  }
}
