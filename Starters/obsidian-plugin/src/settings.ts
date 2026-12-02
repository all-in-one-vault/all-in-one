import { App, PluginSettingTab, type SettingDefinitionItem } from "obsidian";
import type WordGoalPlugin from "./main";
import { newDay, localDateKey, type DayTally } from "./words";

export interface WordGoalSettings {
  dailyGoal: number;
  showInStatusBar: boolean;
  tally: DayTally;
}

export const DEFAULT_SETTINGS: WordGoalSettings = {
  dailyGoal: 500,
  showInStatusBar: true,
  tally: newDay(localDateKey()),
};

/**
 * Declarative settings (Obsidian 1.13+): Obsidian renders the rows, indexes them for
 * settings search, and reads/writes `plugin.settings[key]` through get/setControlValue.
 */
export class WordGoalSettingTab extends PluginSettingTab {
  constructor(
    app: App,
    private readonly plugin: WordGoalPlugin,
  ) {
    super(app, plugin);
  }

  override getSettingDefinitions(): SettingDefinitionItem[] {
    return [
      {
        name: "Daily goal",
        desc: "Words to write each day, across all notes.",
        aliases: ["target", "word count"],
        control: {
          type: "number",
          key: "dailyGoal",
          defaultValue: DEFAULT_SETTINGS.dailyGoal,
          min: 1,
          max: 100_000,
          step: 50,
          validate: (v) => (Number.isInteger(v) && v > 0 ? undefined : "Enter a whole number above 0"),
        },
      },
      {
        name: "Show in status bar",
        desc: "Desktop only: mobile has no status bar.",
        control: { type: "toggle", key: "showInStatusBar", defaultValue: true },
      },
      {
        name: "Reset today",
        desc: "Start today's count from zero.",
        action: () => {
          this.plugin.settings.tally = newDay(localDateKey());
          void this.plugin.saveSettings();
        },
      },
    ];
  }

  override async setControlValue(key: string, value: unknown): Promise<void> {
    await super.setControlValue(key, value); // updates plugin.settings and persists
    this.plugin.refreshStatus();
  }
}
