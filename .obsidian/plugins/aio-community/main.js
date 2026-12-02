// All-in-One Community
// - Graph view and New tab: a glowing "Join the Discord" badge in the corner.
// - Every note: a small "Suggest a fix" button that copies the note's name and opens the Discord,
//   so readers can report mistakes or ideas so fixes can reach everyone's copy.
// The invite link lives in this plugin's settings (Settings -> All-in-One Community) or in data.json.
const { Plugin, PluginSettingTab, Setting, Notice } = require("obsidian");

const PLACEHOLDER = "YOUR_DISCORD_INVITE_LINK";
const DEFAULTS = { discordInvite: PLACEHOLDER, showOnGraph: true, showOnNewTab: true, showFeedbackButton: true, feedbackChannel: "#vault-feedback" };

module.exports = class AioCommunity extends Plugin {
  async onload() {
    this.settings = Object.assign({}, DEFAULTS, await this.loadData());
    this.addSettingTab(new AioCommunitySettings(this.app, this));
    const refresh = () => window.setTimeout(() => this.decorateAll(), 60);
    this.app.workspace.onLayoutReady(refresh);
    this.registerEvent(this.app.workspace.on("layout-change", refresh));
    this.registerEvent(this.app.workspace.on("active-leaf-change", refresh));
    this.registerEvent(this.app.workspace.on("file-open", refresh));
    this.addCommand({ id: "open-discord", name: "Open the community Discord", callback: () => this.openDiscord() });
  }

  hasInvite() {
    const v = (this.settings.discordInvite || "").trim();
    return v && v !== PLACEHOLDER && /^https?:\/\//i.test(v);
  }

  inviteLabel() {
    if (!this.hasInvite()) return "Discord";
    return this.settings.discordInvite.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "");
  }

  openDiscord(copyText) {
    if (copyText && navigator.clipboard) navigator.clipboard.writeText(copyText).catch(() => {});
    if (!this.hasInvite()) {
      new Notice("The Discord invite link hasn't been set yet (Settings → All-in-One Community).");
      return;
    }
    window.open(this.settings.discordInvite, "_blank");
  }

  decorateAll() {
    for (const leaf of this.app.workspace.getLeavesOfType("graph")) this.badge(leaf, this.settings.showOnGraph, "aio-discord-graph");
    for (const leaf of this.app.workspace.getLeavesOfType("empty")) this.badge(leaf, this.settings.showOnNewTab, "aio-discord-newtab");
    for (const leaf of this.app.workspace.getLeavesOfType("markdown")) this.feedback(leaf);
  }

  badge(leaf, enabled, cls) {
    const host = leaf.view && leaf.view.containerEl && leaf.view.containerEl.querySelector(".view-content");
    if (!host) return;
    let el = host.querySelector(":scope > .aio-discord-badge");
    if (!enabled) { if (el) el.remove(); return; }
    if (!el) {
      el = host.createEl("a", { cls: `aio-discord-badge ${cls}`, attr: { "aria-label": "Join the community Discord", href: "#" } });
      el.createSpan({ cls: "aio-discord-dot" });
      const text = el.createSpan({ cls: "aio-discord-text" });
      text.createSpan({ cls: "aio-discord-kicker", text: "JOIN THE COMMUNITY" });
      text.createSpan({ cls: "aio-discord-label" });
      el.addEventListener("click", (e) => { e.preventDefault(); this.openDiscord(); });
    }
    el.querySelector(".aio-discord-label").setText(this.hasInvite() ? this.inviteLabel() : "Discord · link coming soon");
  }

  feedback(leaf) {
    const view = leaf.view;
    const host = view && view.containerEl && view.containerEl.querySelector(".view-content");
    if (!host) return;
    let el = host.querySelector(":scope > .aio-feedback");
    const file = view.file;
    const skip = !file || ["Home", "Start Here"].includes(file.basename);
    if (!this.settings.showFeedbackButton || skip) { if (el) el.remove(); return; }
    if (!el) {
      el = host.createEl("button", { cls: "aio-feedback", attr: { "aria-label": "Report a mistake or suggest a note on Discord" } });
      el.setText("💬 Suggest a fix");
      el.addEventListener("click", () => {
        const f = view.file;
        const name = f ? f.basename : "this note";
        this.openDiscord(`Note: ${name}\nWhat's wrong or missing: `);
        new Notice(`Copied "${name}". Paste it in ${this.settings.feedbackChannel} with your suggestion.`, 6000);
      });
    }
  }

  onunload() {
    document.querySelectorAll(".aio-discord-badge, .aio-feedback").forEach((n) => n.remove());
  }

  async saveSettings() {
    await this.saveData(this.settings);
    this.decorateAll();
  }
};

class AioCommunitySettings extends PluginSettingTab {
  constructor(app, plugin) { super(app, plugin); this.plugin = plugin; }
  display() {
    const { containerEl } = this;
    containerEl.empty();
    containerEl.createEl("h2", { text: "All-in-One Community" });
    new Setting(containerEl).setName("Discord invite link").setDesc("Full link, e.g. https://discord.gg/abc123")
      .addText((t) => t.setPlaceholder("https://discord.gg/…").setValue(this.plugin.settings.discordInvite === PLACEHOLDER ? "" : this.plugin.settings.discordInvite)
        .onChange(async (v) => { this.plugin.settings.discordInvite = v.trim() || PLACEHOLDER; await this.plugin.saveSettings(); }));
    new Setting(containerEl).setName("Feedback channel name").setDesc("Shown in the 'Suggest a fix' message")
      .addText((t) => t.setValue(this.plugin.settings.feedbackChannel).onChange(async (v) => { this.plugin.settings.feedbackChannel = v || "#vault-feedback"; await this.plugin.saveSettings(); }));
    for (const [key, name] of [["showOnGraph", "Show the Discord badge on the graph"], ["showOnNewTab", "Show the Discord badge on new tabs"], ["showFeedbackButton", "Show 'Suggest a fix' on notes"]]) {
      new Setting(containerEl).setName(name).addToggle((t) => t.setValue(this.plugin.settings[key]).onChange(async (v) => { this.plugin.settings[key] = v; await this.plugin.saveSettings(); }));
    }
  }
}
