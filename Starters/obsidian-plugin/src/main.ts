import { MarkdownView, Notice, Plugin, TFile, debounce } from "obsidian";
import { DEFAULT_SETTINGS, WordGoalSettingTab, type WordGoalSettings } from "./settings";
import { countWords, localDateKey, progressLabel, record, writtenToday } from "./words";

export default class WordGoalPlugin extends Plugin {
  override settings: WordGoalSettings = structuredClone(DEFAULT_SETTINGS);
  private statusEl: HTMLElement | null = null;

  override async onload(): Promise<void> {
    await this.loadSettings();

    this.statusEl = this.addStatusBarItem();
    this.statusEl.addClass("word-goal-status");
    this.registerDomEvent(this.statusEl, "click", () => this.showProgress());

    this.addRibbonIcon("target", "Word goal: show today's progress", () => this.showProgress());

    this.addCommand({
      id: "show-progress",
      name: "Show today's progress",
      callback: () => this.showProgress(),
    });

    this.addCommand({
      id: "count-current-note",
      name: "Count words in current note",
      checkCallback: (checking) => {
        const view = this.app.workspace.getActiveViewOfType(MarkdownView);
        if (!view) return false;
        if (!checking) new Notice(`${countWords(view.editor.getValue()).toLocaleString()} words`);
        return true;
      },
    });

    // Debounced: editor-change fires on every keystroke.
    const onEdit = debounce(
      (text: string, file: TFile) => {
        this.settings.tally = record(this.settings.tally, file.path, countWords(text), localDateKey());
        this.refreshStatus();
        void this.saveSettings();
      },
      750,
      true,
    );

    this.registerEvent(
      this.app.workspace.on("editor-change", (editor, info) => {
        if (info.file) onEdit(editor.getValue(), info.file);
      }),
    );

    // Keep counts right when files are renamed or deleted.
    this.registerEvent(
      this.app.vault.on("rename", (file, oldPath) => {
        const t = this.settings.tally;
        if (oldPath in t.latest) {
          t.latest[file.path] = t.latest[oldPath] ?? 0;
          t.baselines[file.path] = t.baselines[oldPath] ?? 0;
          delete t.latest[oldPath];
          delete t.baselines[oldPath];
          void this.saveSettings();
        }
      }),
    );

    this.addSettingTab(new WordGoalSettingTab(this.app, this));

    // A new day while Obsidian stays open: re-check every minute.
    this.registerInterval(window.setInterval(() => this.refreshStatus(), 60_000));
    this.app.workspace.onLayoutReady(() => this.refreshStatus());
  }

  override onunload(): void {
    // Everything added with register*/add* is cleaned up automatically.
  }

  private written(): number {
    if (this.settings.tally.date !== localDateKey()) return 0;
    return writtenToday(this.settings.tally);
  }

  refreshStatus(): void {
    if (!this.statusEl) return;
    this.statusEl.toggle(this.settings.showInStatusBar);
    const written = this.written();
    this.statusEl.setText(progressLabel(written, this.settings.dailyGoal));
    this.statusEl.toggleClass("is-done", written >= this.settings.dailyGoal);
  }

  private showProgress(): void {
    new Notice(`Today: ${progressLabel(this.written(), this.settings.dailyGoal)}`);
  }

  async loadSettings(): Promise<void> {
    const saved = (await this.loadData()) as Partial<WordGoalSettings> | null;
    this.settings = { ...structuredClone(DEFAULT_SETTINGS), ...saved };
  }

  async saveSettings(): Promise<void> {
    await this.saveData(this.settings);
    this.refreshStatus();
  }
}
